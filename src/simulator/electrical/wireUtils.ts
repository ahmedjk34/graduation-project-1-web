import { Line } from "fabric";
import { ConnectionPoint } from "./typeClasses";

// Electrical wire connects nodes
export class ElectricalWire extends Line {
  isElectricalWire: boolean = true;
  fromNodeId: number | null = null;
  toNodeId: number | null = null;
  fromConnectionPointId: string = ""; // Connection point ID
  toConnectionPointId: string = "";

  constructor(points: [number, number, number, number], options?: any) {
    super(points, {
      stroke: "#8b949e",
      strokeWidth: 2,
      selectable: true,
      evented: true,
      ...options,
    });
    this.isElectricalWire = true;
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
}

export function createElectricalWire(x1: number, y1: number): ElectricalWire {
  return new ElectricalWire([x1, y1, x1, y1]);
}

// Helper to get connection point position (similar to getPinWireStartingPoint)
export function getConnectionPointPosition(connectionPoint: ConnectionPoint): {
  x: number;
  y: number;
} {
  const coords = connectionPoint.calcOCoords();
  // Connection points are circles, use center point
  return { x: coords.mt?.x || 0, y: coords.mt?.y || 0 };
}
