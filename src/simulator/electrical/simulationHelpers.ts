import { Canvas, Group } from "fabric";
import { ConnectionPoint } from "./typeClasses";
import { ElectricalWire } from "./wireUtils";
import { getConnectionPointPosition } from "./wireUtils";

export interface ElectricalSimulationState {
  connectionPointMap: Map<string, ConnectionPoint>;
  wires: Set<ElectricalWire>;
}

export function getGroupConnectionPoints(group: Group): ConnectionPoint[] {
  const objects = (group as any).getObjects?.() ?? [];
  return objects.filter(
    (obj: any) => obj?.isConnectionPoint
  ) as ConnectionPoint[];
}

export function registerGroupConnectionPoints(
  group: Group,
  connectionPointMap: Map<string, ConnectionPoint>
) {
  getGroupConnectionPoints(group).forEach((cp) =>
    connectionPointMap.set(cp.connectionId, cp)
  );
}

export function unregisterGroupConnectionPoints(
  group: Group,
  connectionPointMap: Map<string, ConnectionPoint>
) {
  getGroupConnectionPoints(group).forEach((cp) =>
    connectionPointMap.delete(cp.connectionId)
  );
}

export function cleanupWire(
  wire: ElectricalWire,
  state: ElectricalSimulationState
) {
  state.wires.delete(wire);
}

export function removeConnectedWires(
  group: Group,
  canvas: Canvas,
  state: ElectricalSimulationState
) {
  const connectionPoints = getGroupConnectionPoints(group);
  if (!connectionPoints.length) return;

  const connectionPointIds = new Set(
    connectionPoints.map((cp) => cp.connectionId)
  );
  const wiresToRemove = Array.from(state.wires).filter((wire) => {
    const fromId = wire.getFromConnectionPointId();
    const toId = wire.getToConnectionPointId();
    return (
      (fromId && connectionPointIds.has(fromId)) ||
      (toId && connectionPointIds.has(toId))
    );
  });

  wiresToRemove.forEach((wire) => canvas.remove(wire));
}

export function updateWiresForGroup(
  group: Group,
  canvas: Canvas,
  wires: Set<ElectricalWire>
) {
  const connectionPoints = getGroupConnectionPoints(group);
  if (!connectionPoints.length) return;

  connectionPoints.forEach((cp) => {
    const point = getConnectionPointPosition(cp);
    wires.forEach((wire) => {
      const fromId = wire.getFromConnectionPointId();
      const toId = wire.getToConnectionPointId();
      if (fromId !== cp.connectionId && toId !== cp.connectionId) return;

      const endpoints = wire.getEndpoints();
      const start = fromId === cp.connectionId ? point : endpoints.start;
      const end = toId === cp.connectionId ? point : endpoints.end;
      wire.updateOrthogonalPath(start, end);
    });
  });

  canvas.requestRenderAll();
}
