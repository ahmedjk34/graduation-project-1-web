import { Group, Rect, FabricText, Circle, classRegistry } from "fabric";
import {
  positionTwoConnectionPoints,
  positionTransistorConnectionPoints,
} from "./wireUtils";
import { loadSVGBodyOrFallback } from "@/simulator/shared/svgLoader";
import { ELECTRICAL_COMPONENT_SVG_PATHS, COMPONENT_SIZE } from "./constants";

// This is a bit like a pin, but it's more geared towards being an actual node itself sometimes
export class ConnectionPoint extends Circle {
  static type = "ConnectionPoint";
  isConnectionPoint: boolean = true;
  nodeId: number | null = null; // The node number this connects to (0, 1, 2, etc.)
  connectionId: string = ""; // Unique ID for this connection point on the component
  connectionIndex: number = 0;

  constructor(
    x: number,
    y: number,
    nodeId: number | null = null,
    options?: any
  ) {
    super({
      left: x,
      top: y,
      radius: 6,
      fill: "#4CAF50",
      stroke: "#000000",
      strokeWidth: 3,
      selectable: false,
      evented: true, // Allow clicking for wire connections
      ...options,
    });
    this.isConnectionPoint = true;
    this.nodeId = nodeId;
    this.connectionId = crypto.randomUUID();
    this.type = ConnectionPoint.type;
  }

  setNodeId(nodeId: number) {
    this.nodeId = nodeId;
  }

  getNodeId(): number | null {
    return this.nodeId;
  }

  toObject(propertiesToInclude?: any[]): any {
    return {
      ...super.toObject([
        ...(propertiesToInclude || []),
        "connectionId" as any,
        "nodeId" as any,
        "connectionIndex" as any,
        "isConnectionPoint" as any,
      ]),
      connectionId: this.connectionId,
      nodeId: this.nodeId,
      connectionIndex: this.connectionIndex,
      isConnectionPoint: this.isConnectionPoint,
    };
  }

  static fromObject(object: any): Promise<ConnectionPoint> {
    const point = new ConnectionPoint(
      object.left ?? 0,
      object.top ?? 0,
      object.nodeId ?? null,
      object
    );
    point.connectionId = object.connectionId ?? point.connectionId;
    point.nodeId = object.nodeId ?? point.nodeId;
    point.connectionIndex =
      typeof object.connectionIndex === "number"
        ? object.connectionIndex
        : point.connectionIndex;
    point.isConnectionPoint = true;
    return Promise.resolve(point);
  }
}

export abstract class ElectricalComponent extends Rect {
  displayName: string;
  category: string;
  connectionPoints: ConnectionPoint[];
  name: string;

  fromNode: number = -1; // Node number for 'from' connection
  toNode: number = -1; // Node number for 'to' connection (0 for ground)

  // Static registry to map component classes to their keys
  private static componentKeyRegistry = new Map<any, string>();

  static registerComponentKey(componentClass: any, key: string): void {
    ElectricalComponent.componentKeyRegistry.set(componentClass, key);
  }

  constructor(
    displayName: string,
    category: string,
    connectionPoints: ConnectionPoint[],
    name: string,
    rectOptions?: any
  ) {
    super(rectOptions);
    this.displayName = displayName;
    this.category = category;
    this.connectionPoints = connectionPoints;
    this.name = name;
  }

  // This will be used to get all the data we need to simulate [kind of evaluate equivalent in dig]
  // Like, we use this to 'get current status' of the component aka evaluate the component
  // Yes it does not directly change a state, but it's used to get data needed for state change and then we push to py backend
  abstract extractData(): any;

  // Serialization methods
  getComponentKey(): string {
    const key = ElectricalComponent.componentKeyRegistry.get(this.constructor as typeof ElectricalComponent);
    if (!key) {
      throw new Error(`Component key not registered for ${this.constructor.name}`);
    }
    return key;
  }

  abstract serializeState(): Record<string, any>;
  abstract deserializeState(state: Record<string, any>, connectionPoints: ConnectionPoint[]): void;

  // This function was actually implemented after I did some spaghetti 10 if statements LMAO.
  // Sometimes really gotta think. sometimes
  getNodes(): number[] {
    const nodes: number[] = [];
    this.connectionPoints.forEach((cp) => {
      if (cp.nodeId !== null && cp.nodeId !== undefined) {
        nodes.push(cp.nodeId);
      }
    });
    return nodes;
  }

  async createVisualRepresentation(
    x: number = 100,
    y: number = 100,
    width: number = COMPONENT_SIZE.width,
    height: number = COMPONENT_SIZE.height,
    bodyColor: string = "#f0f0f0",
    borderColor: string = "#333333",
    componentKey?: string // Optional: for SVG loading
  ): Promise<Group> {
    const connectionPointRadius = 6;

    // Load SVG body or fallback to Rect
    const body = await loadSVGBodyOrFallback(
      componentKey,
      ELECTRICAL_COMPONENT_SVG_PATHS,
      width,
      height,
      bodyColor,
      borderColor
    );

    // Create display name text
    const label = new FabricText(this.displayName, {
      fontSize: 12,
      fill: "#333333",
      left: width / 2,
      top: height / 2,
      originX: "center",
      originY: "center",
      textAlign: "center",
    });

    // Position connection points based on component type
    const connectionPointCount = this.connectionPoints.length;
    if (connectionPointCount > 0) {
      // Check if this is a transistor => special 3-point positioning
      const isTransistor = this.constructor.name.includes("BJT") || this.constructor.name.includes("MOSFET") || this.constructor.name.includes("FET");
      
      if (isTransistor && connectionPointCount === 3) {
        positionTransistorConnectionPoints(
          this.connectionPoints,
          width,
          height,
          connectionPointRadius
        );
      } else if (connectionPointCount === 2) {
        // Default: 2-connection components (LM + RM)
        positionTwoConnectionPoints(
          this.connectionPoints,
          width,
          height,
          connectionPointRadius
        );
      } else if (connectionPointCount === 1) {
        // Single connection point (e.g., Ground) - top middle
        this.connectionPoints[0].set({
          left: width / 2,
          top: 0,
          radius: connectionPointRadius,
          originX: "center",
          originY: "center",
        });
        this.connectionPoints[0].connectionIndex = 0;
      } else {
        // Fallback: stacked connection points
        const spacing = height / (connectionPointCount + 1);
        this.connectionPoints.forEach((cp, index) => {
          const cpY = spacing * (index + 1);
          cp.set({
            left: width / 2,
            top: cpY,
            radius: connectionPointRadius,
            originX: "center",
            originY: "center",
          });
          cp.connectionIndex = index;
        });
      }
    }

    // Create group with all elements
    const allElements = [body, label, ...this.connectionPoints];

    const group = new Group(allElements, {
      left: x,
      top: y,
      selectable: true,
      hasControls: true,
      hasBorders: true,
      subTargetCheck: true,
    });

    // Store reference to the component in the group
    (group as any).electricalComponent = this;

    return group;
  }
}

// Power Sources
export class VoltageSource extends ElectricalComponent {
  voltage: number;

  constructor(
    displayName: string,
    category: string,
    name: string,
    voltage: number = 10,
    rectOptions?: any
  ) {
    const connectionPoints = [
      new ConnectionPoint(0, 0), // Positive terminal
      new ConnectionPoint(0, 0), // Negative terminal (ground)
    ];

    super(displayName, category, connectionPoints, name, {
      width: 80,
      height: 60,
      ...rectOptions,
    });

    this.voltage = voltage;
  }

  serializeState(): Record<string, any> {
    return {
      name: this.name,
      fromNode: this.fromNode,
      toNode: this.toNode,
      voltage: this.voltage,
    };
  }

  deserializeState(state: Record<string, any>, connectionPoints: ConnectionPoint[]): void {
    if (typeof state.name === "string") {
      this.name = state.name;
    }
    if (typeof state.fromNode === "number") {
      this.fromNode = state.fromNode;
    }
    if (typeof state.toNode === "number") {
      this.toNode = state.toNode;
    }
    if (typeof state.voltage === "number") {
      this.voltage = state.voltage;
    }
  }

  extractData() {
    const fromNode = this.connectionPoints[0]?.nodeId ?? this.fromNode ?? 1;
    const toNode = this.connectionPoints[1]?.nodeId ?? this.toNode ?? 0;
    return {
      name: this.name,
      from: fromNode,
      to: toNode,
      voltage: this.voltage,
    };
  }
}

export class ACVoltageSource extends ElectricalComponent {
  amplitude: number;
  frequency: number;

  constructor(
    displayName: string,
    category: string,
    name: string,
    amplitude: number = 5,
    frequency: number = 1000,
    rectOptions?: any
  ) {
    const connectionPoints = [
      new ConnectionPoint(0, 0), // Positive terminal
      new ConnectionPoint(0, 0), // Negative terminal
    ];

    super(displayName, category, connectionPoints, name, {
      width: 80,
      height: 60,
      ...rectOptions,
    });

    this.amplitude = amplitude;
    this.frequency = frequency;
  }

  serializeState(): Record<string, any> {
    return {
      name: this.name,
      fromNode: this.fromNode,
      toNode: this.toNode,
      amplitude: this.amplitude,
      frequency: this.frequency,
    };
  }

  deserializeState(state: Record<string, any>, connectionPoints: ConnectionPoint[]): void {
    if (typeof state.name === "string") {
      this.name = state.name;
    }
    if (typeof state.fromNode === "number") {
      this.fromNode = state.fromNode;
    }
    if (typeof state.toNode === "number") {
      this.toNode = state.toNode;
    }
    if (typeof state.amplitude === "number") {
      this.amplitude = state.amplitude;
    }
    if (typeof state.frequency === "number") {
      this.frequency = state.frequency;
    }
  }

  extractData() {
    const fromNode = this.connectionPoints[0]?.nodeId ?? this.fromNode ?? 1;
    const toNode = this.connectionPoints[1]?.nodeId ?? this.toNode ?? 0;
    return {
      name: this.name,
      from: fromNode,
      to: toNode,
      amplitude: this.amplitude,
      frequency: this.frequency,
    };
  }
}

export class Ground extends ElectricalComponent {
  constructor(
    displayName: string,
    category: string,
    name: string,
    rectOptions?: any
  ) {
    const connectionPoints = [new ConnectionPoint(0, 0)]; // Single connection (always node 0)

    super(displayName, category, connectionPoints, name, {
      width: 80,
      height: 60,
      ...rectOptions,
    });

    // Ground is always node 0
    this.toNode = 0;
    this.connectionPoints[0].setNodeId(0);
  }

  serializeState(): Record<string, any> {
    return {
      name: this.name,
      fromNode: this.fromNode,
      toNode: this.toNode,
    };
  }

  deserializeState(state: Record<string, any>, connectionPoints: ConnectionPoint[]): void {
    if (typeof state.name === "string") {
      this.name = state.name;
    }
    if (typeof state.fromNode === "number") {
      this.fromNode = state.fromNode;
    }
    if (typeof state.toNode === "number") {
      this.toNode = state.toNode;
    }
    // Always ensure ground is node 0
    if (connectionPoints[0]) {
      connectionPoints[0].setNodeId(0);
    }
    this.toNode = 0;
  }

  extractData() {
    // Ground doesn't need to be included in extraction, it's handled via node 0
    return null;
  }
}

// Passive Components
export class Resistor extends ElectricalComponent {
  resistance: number; // in ohms

  constructor(
    displayName: string,
    category: string,
    name: string,
    resistance: number = 1000,
    rectOptions?: any
  ) {
    const connectionPoints = [
      new ConnectionPoint(0, 0), // From
      new ConnectionPoint(0, 0), // To
    ];

    super(displayName, category, connectionPoints, name, {
      width: 80,
      height: 60,
      ...rectOptions,
    });

    this.resistance = resistance;
  }

  serializeState(): Record<string, any> {
    return {
      name: this.name,
      fromNode: this.fromNode,
      toNode: this.toNode,
      resistance: this.resistance,
    };
  }

  deserializeState(state: Record<string, any>, connectionPoints: ConnectionPoint[]): void {
    if (typeof state.name === "string") {
      this.name = state.name;
    }
    if (typeof state.fromNode === "number") {
      this.fromNode = state.fromNode;
    }
    if (typeof state.toNode === "number") {
      this.toNode = state.toNode;
    }
    if (typeof state.resistance === "number") {
      this.resistance = state.resistance;
    }
  }

  extractData() {
    const fromNode = this.connectionPoints[0]?.nodeId ?? this.fromNode ?? 1;
    const toNode = this.connectionPoints[1]?.nodeId ?? this.toNode ?? 2;
    return {
      name: this.name,
      from: fromNode,
      to: toNode,
      resistance: this.resistance,
    };
  }
}

export class Capacitor extends ElectricalComponent {
  capacitance: number; // in Farads

  constructor(
    displayName: string,
    category: string,
    name: string,
    capacitance: number = 0.000000001,
    rectOptions?: any
  ) {
    const connectionPoints = [
      new ConnectionPoint(0, 0), // From
      new ConnectionPoint(0, 0), // To
    ];

    super(displayName, category, connectionPoints, name, {
      width: 80,
      height: 60,
      ...rectOptions,
    });

    this.capacitance = capacitance;
  }

  serializeState(): Record<string, any> {
    return {
      name: this.name,
      fromNode: this.fromNode,
      toNode: this.toNode,
      capacitance: this.capacitance,
    };
  }

  deserializeState(state: Record<string, any>, connectionPoints: ConnectionPoint[]): void {
    if (typeof state.name === "string") {
      this.name = state.name;
    }
    if (typeof state.fromNode === "number") {
      this.fromNode = state.fromNode;
    }
    if (typeof state.toNode === "number") {
      this.toNode = state.toNode;
    }
    if (typeof state.capacitance === "number") {
      this.capacitance = state.capacitance;
    }
  }

  extractData() {
    const fromNode = this.connectionPoints[0]?.nodeId ?? this.fromNode ?? 1;
    const toNode = this.connectionPoints[1]?.nodeId ?? this.toNode ?? 2;
    return {
      name: this.name,
      from: fromNode,
      to: toNode,
      capacitance: this.capacitance,
    };
  }
}

// Semiconductors
export class Diode extends ElectricalComponent {
  model: string;

  constructor(
    displayName: string,
    category: string,
    name: string,
    model: string = "1N4148",
    rectOptions?: any
  ) {
    const connectionPoints = [
      new ConnectionPoint(0, 0), // Anode
      new ConnectionPoint(0, 0), // Cathode
    ];

    super(displayName, category, connectionPoints, name, {
      width: 80,
      height: 60,
      ...rectOptions,
    });

    this.model = model;
  }

  serializeState(): Record<string, any> {
    return {
      name: this.name,
      fromNode: this.fromNode,
      toNode: this.toNode,
      model: this.model,
    };
  }

  deserializeState(state: Record<string, any>, connectionPoints: ConnectionPoint[]): void {
    if (typeof state.name === "string") {
      this.name = state.name;
    }
    if (typeof state.fromNode === "number") {
      this.fromNode = state.fromNode;
    }
    if (typeof state.toNode === "number") {
      this.toNode = state.toNode;
    }
    if (typeof state.model === "string") {
      this.model = state.model;
    }
  }

  extractData() {
    const fromNode = this.connectionPoints[0]?.nodeId ?? this.fromNode ?? 1;
    const toNode = this.connectionPoints[1]?.nodeId ?? this.toNode ?? 2;
    return {
      name: this.name,
      from: fromNode,
      to: toNode,
      model: this.model,
    };
  }
}

export class BJT_NPN extends ElectricalComponent {
  model: string;
  transistorType: string = "NPN";

  constructor(
    displayName: string,
    category: string,
    name: string,
    model: string = "2N2222",
    rectOptions?: any
  ) {
    const connectionPoints = [
      new ConnectionPoint(0, 0), // Collector (top)
      new ConnectionPoint(0, 0), // Base (middle)
      new ConnectionPoint(0, 0), // Emitter (bottom)
    ];

    super(displayName, category, connectionPoints, name, {
      width: 80,
      height: 60,
      ...rectOptions,
    });

    this.model = model;
  }

  serializeState(): Record<string, any> {
    return {
      name: this.name,
      fromNode: this.fromNode,
      toNode: this.toNode,
      model: this.model,
    };
  }

  deserializeState(state: Record<string, any>, connectionPoints: ConnectionPoint[]): void {
    if (typeof state.name === "string") {
      this.name = state.name;
    }
    if (typeof state.fromNode === "number") {
      this.fromNode = state.fromNode;
    }
    if (typeof state.toNode === "number") {
      this.toNode = state.toNode;
    }
    if (typeof state.model === "string") {
      this.model = state.model;
    }
  }

  extractData() {
    const collector = this.connectionPoints[0]?.nodeId ?? 1;
    const base = this.connectionPoints[1]?.nodeId ?? 2;
    const emitter = this.connectionPoints[2]?.nodeId ?? 0;
    return {
      name: this.name,
      type: this.transistorType,
      collector,
      base,
      emitter,
      model: this.model,
    };
  }
}

classRegistry.setClass(ConnectionPoint);

// Register all component classes with their keys
// This runs on app initialization
(function(){
  ElectricalComponent.registerComponentKey(VoltageSource, "VoltageSource");
  ElectricalComponent.registerComponentKey(ACVoltageSource, "ACVoltageSource");
  ElectricalComponent.registerComponentKey(Ground, "Ground");
  ElectricalComponent.registerComponentKey(Resistor, "Resistor");
  ElectricalComponent.registerComponentKey(Capacitor, "Capacitor");
  ElectricalComponent.registerComponentKey(Diode, "Diode");
  ElectricalComponent.registerComponentKey(BJT_NPN, "BJT_NPN");  
})();
