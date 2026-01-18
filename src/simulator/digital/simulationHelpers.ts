import { Canvas, Group } from "fabric";
import { Pin, Wire, LEDIndicator, LogicValue } from "./typeClasses";
import { logicToColor } from "@/utils/uiUtils";
import { getPinWireStartingPoint } from "@/utils/fabricJSUtils";

export interface SimulationState {
  pinMap: Map<string, Pin>;
  wires: Set<Wire>;
  inputDrivers: Map<string, Wire>;
}

export function getGroupPins(group: Group): Pin[] {
  const objects = (group as any).getObjects?.() ?? [];
  return objects.filter((obj: any) => obj?.isPin) as Pin[];
}

export function registerGroupPins(group: Group, pinMap: Map<string, Pin>) {
  getGroupPins(group).forEach((pin) => pinMap.set(pin.pinId, pin));
}

export function unregisterGroupPins(group: Group, pinMap: Map<string, Pin>) {
  getGroupPins(group).forEach((pin) => pinMap.delete(pin.pinId));
}

export function cleanupWire(wire: Wire, state: SimulationState) {
  state.wires.delete(wire);
  const toPinId = wire.getToPinId();
  if (toPinId) {
    const currentDriver = state.inputDrivers.get(toPinId);
    if (currentDriver === wire) {
      state.inputDrivers.delete(toPinId);
    }
    const toPin = state.pinMap.get(toPinId);
    toPin?.setLogicValue("x");
  }
}

export function removeConnectedWires(
  group: Group,
  canvas: Canvas,
  state: SimulationState
) {
  const pins = getGroupPins(group);
  if (!pins.length) return;

  const pinIds = new Set(pins.map((p) => p.pinId));
  const wiresToRemove = Array.from(state.wires).filter((wire) => {
    const fromPinId = wire.getFromPinId();
    const toPinId = wire.getToPinId();
    return (
      (fromPinId && pinIds.has(fromPinId)) || (toPinId && pinIds.has(toPinId))
    );
  });

  wiresToRemove.forEach((wire) => canvas.remove(wire));
}

const MAX_ITERATIONS = 8;

export function runSimulation(canvas: Canvas, state: SimulationState) {
  const { pinMap, wires } = state;

  const components: { group: Group; component: any }[] = [];
  canvas.getObjects().forEach((obj) => {
    const component = (obj as any).digitalComponent;
    if (component) components.push({ group: obj as Group, component });
  });

  for (let i = 0; i < MAX_ITERATIONS; i++) {
    let changed = false;

    wires.forEach((wire) => {
      const fromPinId = wire.getFromPinId();
      const toPinId = wire.getToPinId();
      if (!fromPinId || !toPinId) return;

      const fromPin = pinMap.get(fromPinId);
      const toPin = pinMap.get(toPinId);
      if (!fromPin || !toPin) return;

      const value = fromPin.getLogicValue();
      if (toPin.getLogicValue() !== value) {
        toPin.setLogicValue(value);
        changed = true;
      }
    });

    components.forEach(({ component }) => {
      const prevState = component.getState().slice();
      const nextState = component.evaluate();
      if (
        prevState.length !== nextState.length ||
        prevState.some((v: LogicValue, idx: number) => v !== nextState[idx])
      ) {
        changed = true;
      }
    });

    if (!changed) break;
  }

  updateVisuals(canvas, state, components);
}

function updateVisuals(
  canvas: Canvas,
  state: SimulationState,
  components: { group: Group; component: any }[]
) {
  const { pinMap, wires } = state;

  wires.forEach((wire) => {
    const fromPinId = wire.getFromPinId();
    const fromPin = fromPinId ? pinMap.get(fromPinId) : null;
    const value = fromPin?.getLogicValue() ?? "x";
    wire.set({ stroke: logicToColor(value) });
  });

  pinMap.forEach((pin) => {
    pin.set({ stroke: logicToColor(pin.getLogicValue()) });
  });

  components.forEach(({ group, component }) => {
    if (!(component instanceof LEDIndicator)) return;
    const value = component.inputPins[0]?.getLogicValue() ?? "x";
    const body = (group as any).getObjects?.()?.[0];
    body?.set?.({ fill: logicToColor(value) });
  });

  canvas.requestRenderAll();
}

export function updateWiresForGroup(
  group: Group,
  canvas: Canvas,
  wires: Set<Wire>
) {
  const pins = getGroupPins(group);
  if (!pins.length) return;

  pins.forEach((pin) => {
    const point = getPinWireStartingPoint(pin);
    wires.forEach((wire) => {
      const fromPinId = wire.getFromPinId();
      const toPinId = wire.getToPinId();
      if (fromPinId !== pin.pinId && toPinId !== pin.pinId) return;

      const endpoints = wire.getEndpoints();
      const start = fromPinId === pin.pinId ? point : endpoints.start;
      const end = toPinId === pin.pinId ? point : endpoints.end;
      wire.updateOrthogonalPath(start, end);
    });
  });

  canvas.requestRenderAll();
}
