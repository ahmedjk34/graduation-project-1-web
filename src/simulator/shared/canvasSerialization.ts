import { Canvas, Group } from "fabric";
import {
  DigitalComponent,
  Pin,
} from "@/simulator/digital/typeClasses";
import {
  ConnectionPoint,
  ElectricalComponent,
} from "@/simulator/electrical/typeClasses";
import { COMPONENTS_MAP } from "@/simulator/digital/constants";
import { ELECTRICAL_COMPONENTS, ElectricalComponentInfo } from "@/simulator/electrical/constants";
import { createDigitalComponentInstance } from "@/utils/fabricJSUtils";
import { createElectricalComponentInstance, initializeComponentCounter } from "@/simulator/electrical/componentFactory";

export type SimulatorType = "digital" | "electrical";

export type PersistedCanvasData = {
  schemaVersion: 1;
  simulatorType: SimulatorType;
  canvas: Record<string, any>;
};

const EXTRA_OBJECT_PROPS = [
  "componentKey",
  "componentType",
  "componentState",
  "componentDisplayName",
  "pinRefId",
  "isPinHitbox",
  "pinIndex",
  "pinType",
  "pinId",
  "logicValue",
  "isPin",
  "fromPinId",
  "toPinId",
  "routeMode",
  "isWire",
  "connectionId",
  "nodeId",
  "connectionIndex",
  "isConnectionPoint",
  "fromConnectionPointId",
  "toConnectionPointId",
  "fromNodeId",
  "toNodeId",
  "isElectricalWire",
];

type NormalizedCanvasData = {
  canvas: Record<string, any>;
  simulatorType: SimulatorType;
};

function normalizeCanvasData(
  raw: unknown,
  fallbackType: SimulatorType,
): NormalizedCanvasData | null {
  if (!raw) return null;
  let parsed = raw as any;
  if (typeof raw === "string") {
    try {
      parsed = JSON.parse(raw);
    } catch {
      return null;
    }
  }

  if (parsed && typeof parsed === "object" && parsed.canvas) {
    const simulatorType =
      parsed.simulatorType === "digital" || parsed.simulatorType === "electrical"
        ? parsed.simulatorType
        : fallbackType;
    return { canvas: parsed.canvas, simulatorType };
  }

  if (parsed && typeof parsed === "object" && Array.isArray(parsed.objects)) {
    return { canvas: parsed, simulatorType: fallbackType };
  }

  return null;
}

function findDigitalComponentInfo(key: string) {
  for (const [category, list] of Object.entries(COMPONENTS_MAP)) {
    const match = list.find((component) => component.key === key);
    if (match) {
      return { ...match, category };
    }
  }
  return null;
}

function findElectricalComponentInfo(key: string): ElectricalComponentInfo | null {
  for (const list of Object.values(ELECTRICAL_COMPONENTS)) {
    const match = list.find((component) => component.key === key);
    if (match) return match;
  }
  return null;
}


function attachComponentState(canvas: Canvas, simulatorType: SimulatorType) {
  canvas.getObjects().forEach((obj) => {
    if (!(obj instanceof Group)) return;
    const group = obj as Group;

    if (simulatorType === "digital") {
      const component = (group as any).digitalComponent as
        | DigitalComponent
        | undefined;
      if (!component) return;

      const componentKey =
        (group as any).componentKey ?? component.getComponentKey();
      if (componentKey) {
        (group as any).componentKey = componentKey;
        (group as any).componentType = "digital";
      }

      (group as any).componentState = component.serializeState();
      return;
    }

    const component = (group as any).electricalComponent as
      | ElectricalComponent
      | undefined;
    if (!component) return;

    const componentKey =
      (group as any).componentKey ?? component.getComponentKey();
    if (componentKey) {
      (group as any).componentKey = componentKey;
      (group as any).componentType = "electrical";
    }

    (group as any).componentState = component.serializeState();
  });
}

function getGroupPins(group: Group): Pin[] {
  const objects = (group as any).getObjects?.() ?? [];
  return objects.filter((obj: any) => obj?.isPin) as Pin[];
}

function getGroupConnectionPoints(group: Group): ConnectionPoint[] {
  const objects = (group as any).getObjects?.() ?? [];
  return objects.filter((obj: any) => obj?.isConnectionPoint) as ConnectionPoint[];
}

function sortByIndexOrPosition<T extends { [key: string]: any }>(
  items: T[],
  indexKey: string,
): T[] {
  return [...items].sort((a, b) => {
    const indexA = a[indexKey];
    const indexB = b[indexKey];
    if (typeof indexA === "number" && typeof indexB === "number") {
      return indexA - indexB;
    }
    return (a.top ?? 0) - (b.top ?? 0);
  });
}

function linkPinHitboxes(group: Group, pins: Pin[]) {
  const pinMap = new Map(pins.map((pin) => [pin.pinId, pin]));
  const objects = (group as any).getObjects?.() ?? [];
  objects.forEach((obj: any) => {
    if (!obj?.isPinHitbox) return;
    const refId = obj.pinRefId as string | undefined;
    const pin = refId ? pinMap.get(refId) : null;
    if (pin) {
      obj.pinRef = pin;
    }
  });
}


export function exportCanvasData(
  canvas: Canvas,
  simulatorType: SimulatorType,
): PersistedCanvasData {
  attachComponentState(canvas, simulatorType);
  return {
    schemaVersion: 1,
    simulatorType,
    canvas: canvas.toObject(EXTRA_OBJECT_PROPS),
  };
}

export async function importCanvasData(
  canvas: Canvas,
  rawData: unknown,
  fallbackType: SimulatorType,
  options?: { signal?: AbortSignal },
): Promise<SimulatorType | null> {
  const normalized = normalizeCanvasData(rawData, fallbackType);
  if (!normalized) return null;

  await canvas.loadFromJSON(normalized.canvas, undefined, options);

  if (normalized.simulatorType === "digital") {
    hydrateDigitalCanvas(canvas);
  } else {
    hydrateElectricalCanvas(canvas);
  }

  canvas.requestRenderAll();
  return normalized.simulatorType;
}

export function hydrateDigitalCanvas(canvas: Canvas) {
  canvas.getObjects().forEach((obj) => {
    if (!(obj instanceof Group)) return;
    const group = obj as Group;
    const componentKey = (group as any).componentKey as string | undefined;
    const componentType = (group as any).componentType as string | undefined;

    if (!componentKey || (componentType && componentType !== "digital")) {
      return;
    }

    const pins = getGroupPins(group);
    if (!pins.length) return;

    const inputPins = sortByIndexOrPosition(
      pins.filter((pin) => pin.pinType === "input"),
      "pinIndex",
    );
    const outputPins = sortByIndexOrPosition(
      pins.filter((pin) => pin.pinType === "output"),
      "pinIndex",
    );

    const info = findDigitalComponentInfo(componentKey);
    const displayName =
      (group as any).componentDisplayName ?? info?.displayName ?? componentKey;
    const component = createDigitalComponentInstance(
      componentKey,
      displayName,
      inputPins,
      outputPins,
    );
    const componentState = (group as any).componentState;
    if (componentState) {
      component.deserializeState(componentState);
    }
    (group as any).digitalComponent = component;
    linkPinHitboxes(group, pins);
  });
}

export function hydrateElectricalCanvas(canvas: Canvas) {
  canvas.getObjects().forEach((obj) => {
    if (!(obj instanceof Group)) return;
    const group = obj as Group;
    const componentKey = (group as any).componentKey as string | undefined;
    const componentType = (group as any).componentType as string | undefined;

    if (!componentKey || (componentType && componentType !== "electrical")) {
      return;
    }

    const connectionPoints = sortByIndexOrPosition(
      getGroupConnectionPoints(group),
      "connectionIndex",
    );

    const info =
      findElectricalComponentInfo(componentKey) ??
      ({
        key: componentKey,
        displayName: componentKey,
        category: "Unknown",
      } as ElectricalComponentInfo);

    const componentState = (group as any).componentState as
      | Record<string, any>
      | undefined;

    const component = createElectricalComponentInstance(info, {
      name: componentState?.name,
      voltage: componentState?.voltage,
      amplitude: componentState?.amplitude,
      frequency: componentState?.frequency,
      resistance: componentState?.resistance,
      capacitance: componentState?.capacitance,
      model: componentState?.model,
    });

    component.connectionPoints = connectionPoints;
    if (componentState) {
      component.deserializeState(componentState, connectionPoints);
    }
    (group as any).electricalComponent = component;
  });

  // Initialize component counter based on existing components to prevent duplicates
  initializeComponentCounter(canvas);
}
