import { Polyline, classRegistry } from "fabric";
import { ConnectionPoint } from "./typeClasses";
import {
  buildOrthogonalPoints,
  WirePoint,
  WireRouteMode,
} from "@/simulator/shared/wireRouting";

// Electrical wire connects nodes
export class ElectricalWire extends Polyline {
  static type = "ElectricalWire";
  isElectricalWire: boolean = true;
  fromNodeId: number | null = null;
  toNodeId: number | null = null;
  fromConnectionPointId: string = ""; // Connection point ID
  toConnectionPointId: string = "";
  routeMode: WireRouteMode = "horizontal";

  constructor(points: WirePoint[], options?: any) {
    super(points, {
      stroke: "#000000",
      strokeWidth: 3,
      strokeLineCap: "round",
      strokeLineJoin: "round",
      fill: "transparent",
      objectCaching: false,
      selectable: true,
      evented: true,
      perPixelTargetFind: false,
      ...options,
    });
    this.isElectricalWire = true;
    this.type = ElectricalWire.type;
  }

  setPoints(points: WirePoint[]) {
    this.set({ points });
    this.setBoundingBox(true);
    this.setCoords();
  }

  setRouteMode(mode: WireRouteMode) {
    this.routeMode = mode;
  }

  updateOrthogonalPath(
    start: WirePoint,
    end: WirePoint,
    mode?: WireRouteMode
  ) {
    const resolvedMode = mode ?? this.routeMode;
    this.routeMode = resolvedMode;
    this.setPoints(
      buildOrthogonalPoints(start, end, resolvedMode === "horizontal")
    );
  }

  getEndpoints(): { start: WirePoint; end: WirePoint } {
    const points = this.points ?? [];
    const start = points[0] ?? { x: 0, y: 0 };
    const end = points[points.length - 1] ?? start;
    const offsetX = (this.left ?? 0) - (this.pathOffset?.x ?? 0);
    const offsetY = (this.top ?? 0) - (this.pathOffset?.y ?? 0);

    return {
      start: { x: start.x + offsetX, y: start.y + offsetY },
      end: { x: end.x + offsetX, y: end.y + offsetY },
    };
  }

  // Connect this wire between two connection points/nodes
  connect(
    fromConnectionPointId: string,
    toConnectionPointId: string,
    fromNodeId: number | null = null,
    toNodeId: number | null = null
  ) {
    this.fromConnectionPointId = fromConnectionPointId;
    this.toConnectionPointId = toConnectionPointId;
    this.fromNodeId = fromNodeId;
    this.toNodeId = toNodeId;
  }

  // Check if the wire is fully connected
  isConnected(): boolean {
    return this.fromConnectionPointId !== "" && this.toConnectionPointId !== "";
  }

  getFromConnectionPointId(): string {
    return this.fromConnectionPointId;
  }

  getToConnectionPointId(): string {
    return this.toConnectionPointId;
  }

  getFromNodeId(): number | null {
    return this.fromNodeId;
  }

  getToNodeId(): number | null {
    return this.toNodeId;
  }

  toObject(propertiesToInclude?: any[]): any {
    return {
      ...super.toObject([
        ...(propertiesToInclude || []),
        "fromConnectionPointId" as any,
        "toConnectionPointId" as any,
        "fromNodeId" as any,
        "toNodeId" as any,
        "routeMode" as any,
        "isElectricalWire" as any,
      ]),
      fromConnectionPointId: this.fromConnectionPointId,
      toConnectionPointId: this.toConnectionPointId,
      fromNodeId: this.fromNodeId,
      toNodeId: this.toNodeId,
      routeMode: this.routeMode,
      isElectricalWire: this.isElectricalWire,
    };
  }

  static fromObject(object: any): Promise<ElectricalWire> {
    const wire = new ElectricalWire(object.points ?? [], object);
    wire.fromConnectionPointId = object.fromConnectionPointId ?? "";
    wire.toConnectionPointId = object.toConnectionPointId ?? "";
    wire.fromNodeId =
      typeof object.fromNodeId === "number" ? object.fromNodeId : null;
    wire.toNodeId = typeof object.toNodeId === "number" ? object.toNodeId : null;
    wire.routeMode = object.routeMode ?? "horizontal";
    wire.isElectricalWire = true;
    return Promise.resolve(wire);
  }
}

export function createElectricalWire(x1: number, y1: number): ElectricalWire {
  return new ElectricalWire([
    { x: x1, y: y1 },
    { x: x1, y: y1 },
  ]);
}

// LM + RM
export function positionTwoConnectionPoints(
  connectionPoints: ConnectionPoint[],
  width: number,
  height: number,
  radius: number = 6
): void {
  if (connectionPoints.length !== 2) return;
  
  connectionPoints[0].set({
    left: 0,
    top: height / 2,
    radius,
    originX: "center",
    originY: "center",
  });
  connectionPoints[0].connectionIndex = 0;
  
  connectionPoints[1].set({
    left: width,
    top: height / 2,
    radius,
    originX: "center",
    originY: "center",
  });
  connectionPoints[1].connectionIndex = 1;
}


// Collector is index 0, Base is index 1, Emitter is index 2
//           C
//      B     
//           E
export function positionTransistorConnectionPoints(
  connectionPoints: ConnectionPoint[],
  width: number,
  height: number,
  radius: number = 6
): void {
  if (connectionPoints.length !== 3) return;
  
  connectionPoints[0].set({
    left: width / 2,
    top: 0,
    radius,
    originX: "center",
    originY: "center",
  });
  connectionPoints[0].connectionIndex = 0;
  
  connectionPoints[1].set({
    left: 0,
    top: height / 2,
    radius,
    originX: "center",
    originY: "center",
  });
  connectionPoints[1].connectionIndex = 1;
  
  connectionPoints[2].set({
    left: width / 2,
    top: height,
    radius,
    originX: "center",
    originY: "center",
  });
  connectionPoints[2].connectionIndex = 2;
}

// Helper to get connection point position (similar to getPinWireStartingPoint)
// Returns the position of the connection point for accurate wire connections
// Uses bounding box coordinates to get the edge point where wires should connect
export function getConnectionPointPosition(connectionPoint: ConnectionPoint): {
  x: number;
  y: number;
} {
  // Get bounding box coordinates (accounting for group transforms)
  const coords = connectionPoint.calcOCoords() as any;
  
  // Calculate center of connection point circle
  const centerX = ((coords.tl?.x ?? 0) + (coords.br?.x ?? 0)) / 2;
  const centerY = ((coords.tl?.y ?? 0) + (coords.br?.y ?? 0)) / 2;
  
  // Get edge midpoints from bounding box
  const ml = { x: coords.ml?.x ?? centerX, y: coords.ml?.y ?? centerY };
  const mr = { x: coords.mr?.x ?? centerX, y: coords.mr?.y ?? centerY };
  const mt = { x: coords.mt?.x ?? centerX, y: coords.mt?.y ?? centerY };
  const mb = { x: coords.mb?.x ?? centerX, y: coords.mb?.y ?? centerY };
  
  // Find which edge midpoint is closest to the connection point center
  // This determines where the wire should connect
  const distances = [
    { point: ml, dist: Math.abs(centerX - ml.x) + Math.abs(centerY - ml.y) },
    { point: mr, dist: Math.abs(centerX - mr.x) + Math.abs(centerY - mr.y) },
    { point: mt, dist: Math.abs(centerX - mt.x) + Math.abs(centerY - mt.y) },
    { point: mb, dist: Math.abs(centerX - mb.x) + Math.abs(centerY - mb.y) },
  ];
  
  const closest = distances.reduce((min, curr) => 
    curr.dist < min.dist ? curr : min
  );
  
  return closest.point;
}

classRegistry.setClass(ElectricalWire);
