import { Group, Rect, FabricText, Circle } from "fabric";

// This is a bit like a pin, but it's more geared towards being an actual node itself sometimes
export class ConnectionPoint extends Circle {
  isConnectionPoint: boolean = true;
  nodeId: number | null = null; // The node number this connects to (0, 1, 2, etc.)
  connectionId: string = ""; // Unique ID for this connection point on the component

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
      stroke: "#2E7D32",
      strokeWidth: 2,
      selectable: false,
      evented: true, // Allow clicking for wire connections
      ...options,
    });
    this.isConnectionPoint = true;
    this.nodeId = nodeId;
    this.connectionId = crypto.randomUUID();
  }

  setNodeId(nodeId: number) {
    this.nodeId = nodeId;
  }

  getNodeId(): number | null {
    return this.nodeId;
  }
}

export abstract class ElectricalComponent extends Rect {
  displayName: string;
  category: string;
  connectionPoints: ConnectionPoint[];
  name: string;

  fromNode: number = -1; // Node number for 'from' connection
  toNode: number = -1; // Node number for 'to' connection (0 for ground)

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

  createVisualRepresentation(
    x: number = 100,
    y: number = 100,
    width: number = 80,
    height: number = 60,
    bodyColor: string = "#f0f0f0",
    borderColor: string = "#333333"
  ): Group {
    const connectionPointRadius = 6;

    // Create main rectangle body
    const body = new Rect({
      left: 0,
      top: 0,
      width,
      height,
      fill: bodyColor,
      stroke: borderColor,
      strokeWidth: 2,
      rx: 4,
      ry: 4,
      originX: "left",
      originY: "top",
    });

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

    // Position connection points - similar to digital pin positioning
    const connectionPointCount = this.connectionPoints.length;
    if (connectionPointCount > 0) {
      const spacing = height / (connectionPointCount + 1);
      this.connectionPoints.forEach((cp, index) => {
        const cpY = spacing * (index + 1);
        cp.set({
          left: width / 2, // All on the right side for now (can be left/right based on component type)
          top: cpY,
          radius: connectionPointRadius,
          originX: "center",
          originY: "center",
        });
      });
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
