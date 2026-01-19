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

// Helper to get connection point position (similar to getPinWireStartingPoint)
// Returns the center of the connection point circle for accurate wire connections
export function getConnectionPointPosition(connectionPoint: ConnectionPoint): {
  x: number;
  y: number;
} {
  // Connection points are circles with originX/originY set to "center"
  // Get the actual center coordinates accounting for group transforms
  const coords = connectionPoint.calcOCoords();
  
  // Calculate the center from the bounding box coordinates
  // Since origin is center, the center is at the midpoint of the bounding box
  const centerX = ((coords.tl?.x ?? 0) + (coords.br?.x ?? 0)) / 2;
  const centerY = ((coords.tl?.y ?? 0) + (coords.br?.y ?? 0)) / 2;
  
  return {
    x: centerX,
    y: centerY,
  };
}

classRegistry.setClass(ElectricalWire);
