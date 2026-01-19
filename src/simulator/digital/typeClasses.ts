import { Group, Rect, FabricText, Line, FabricObject, Polyline, classRegistry } from "fabric";
import * as fabric from "fabric";
import { COMPONENT_SVG_PATHS } from "./constants";
import {
  buildOrthogonalPoints,
  WirePoint,
  WireRouteMode,
} from "@/simulator/shared/wireRouting";

export type LogicValue = 1 | 0 | "x";
export type PinDirection = "input" | "output";

export class Wire extends Polyline {
  static type = "Wire";
  isWire: boolean = true;
  fromPinId: string = "";
  toPinId: string = "";
  routeMode: WireRouteMode = "horizontal";

  constructor(points: WirePoint[], options?: any) {
    super(points, {
      stroke: "#8b949e", // Default gray (unknown state)
      strokeWidth: 2,
      strokeLineCap: "round",
      strokeLineJoin: "round",
      fill: "transparent",
      objectCaching: false,
      selectable: true,
      evented: true,
      perPixelTargetFind: false,
      ...options,
    });
    this.type = Wire.type;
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

  // Connect this wire between two pins
  connect(fromPinId: string, toPinId: string) {
    this.fromPinId = fromPinId;
    this.toPinId = toPinId;
  }

  // Check if the wire is fully connected
  isConnected(): boolean {
    return this.fromPinId !== "" && this.toPinId !== "";
  }

  // Get the source pin ID
  getFromPinId(): string {
    return this.fromPinId;
  }

  // Get the destination pin ID
  getToPinId(): string {
    return this.toPinId;
  }

  toObject(propertiesToInclude?: any[]): any {
    return {
      ...super.toObject([
        ...(propertiesToInclude || []),
        "fromPinId" as any,
        "toPinId" as any,
        "routeMode" as any,
        "isWire" as any,
      ]),
      fromPinId: this.fromPinId,
      toPinId: this.toPinId,
      routeMode: this.routeMode,
      isWire: this.isWire,
    };
  }

  static fromObject(object: any): Promise<Wire> {
    const wire = new Wire(object.points ?? [], object);
    wire.fromPinId = object.fromPinId ?? "";
    wire.toPinId = object.toPinId ?? "";
    wire.routeMode = object.routeMode ?? "horizontal";
    wire.isWire = true;
    return Promise.resolve(wire);
  }
}

export class Pin extends Line {
  static type = "Pin";
  isPin: boolean = true;
  pinType: PinDirection;
  pinId: string = "";
  logicValue: LogicValue = "x";
  pinIndex: number = 0;
  //Okay - had to dig deep into object oriented programming to figure this one out
  // This static property allows us to set a global callback that triggers whenever any pin's logic value changes.
  // This is useful for propagating changes through the circuit without tightly coupling components.
  static onAnyPinChange?: (
    pin: Pin,
    previousValue: LogicValue,
    nextValue: LogicValue
  ) => void;

  constructor(
    points: [number, number, number, number],
    pinType: PinDirection,
    options?: any
  ) {
    super(points, options);
    this.pinType = pinType;
    this.isPin = true;
    this.pinId = crypto.randomUUID();
    this.type = Pin.type;
  }

  setLogicValue(value: LogicValue) {
    if (this.logicValue === value) return;
    const previousValue = this.logicValue;
    this.logicValue = value;
    // Trigger the global callback if set [CONDITIONAL CHAINING]
    // This is a function we can use to simulate stuff in the actual canvas, on pin changes!
    Pin.onAnyPinChange?.(this, previousValue, value);
  }

  getLogicValue(): LogicValue {
    return this.logicValue;
  }

  toObject(propertiesToInclude?: any[]): any {
    return {
      ...super.toObject([
        ...(propertiesToInclude || []),
        "pinId" as any,
        "pinType" as any,
        "logicValue" as any,
        "pinIndex" as any,
        "isPin" as any,
      ]),
      pinId: this.pinId,
      pinType: this.pinType,
      logicValue: this.logicValue,
      pinIndex: this.pinIndex,
      isPin: this.isPin,
    };
  }

  static fromObject(object: any): Promise<Pin> {
    const points: [number, number, number, number] = [
      object.x1 ?? 0,
      object.y1 ?? 0,
      object.x2 ?? 0,
      object.y2 ?? 0,
    ];
    const pinType = (object.pinType as PinDirection) ?? "input";
    const pin = new Pin(points, pinType, object);
    pin.pinId = object.pinId ?? pin.pinId;
    pin.logicValue = (object.logicValue as LogicValue) ?? pin.logicValue;
    pin.pinIndex =
      typeof object.pinIndex === "number" ? object.pinIndex : pin.pinIndex;
    pin.isPin = true;
    return Promise.resolve(pin);
  }
}

function createPinHitbox(pin: Pin, strokeWidth: number): Line {
  const x1 = pin.x1 ?? 0;
  const y1 = pin.y1 ?? 0;
  const x2 = pin.x2 ?? 0;
  const y2 = pin.y2 ?? 0;

  const hitbox = new Line([x1, y1, x2, y2], {
    stroke: "rgba(0,0,0,0.01)",
    strokeWidth,
    selectable: false,
    evented: true,
    hoverCursor: "crosshair",
    perPixelTargetFind: false,
    strokeLineCap: "round",
    strokeUniform: true,
  });

  (hitbox as any).isPinHitbox = true;
  (hitbox as any).pinRef = pin;
  (hitbox as any).pinRefId = pin.pinId;
  return hitbox;
}

// Helper to load SVG body or fallback to Rect
async function loadSVGBodyOrFallback(
  componentKey: string | undefined,
  width: number,
  height: number,
  bodyColor: string,
  borderColor: string
): Promise<FabricObject> {
  // If no componentKey or no SVG path mapping, use Rect fallback
  if (!componentKey || !COMPONENT_SVG_PATHS[componentKey]) {
    return new Rect({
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
  }

  // Try to load SVG using Fabric.js v7 Promise-based API
  const svgPath = COMPONENT_SVG_PATHS[componentKey];
  console.log(`Attempting to load SVG: ${svgPath}`);
  
  // Step 1: Fetch SVG as string (we control headers/auth/retry)
  return fetch(svgPath)
    .then((response) => {
      if (!response.ok) {
        throw new Error(`Failed to fetch SVG: ${response.statusText}`);
      }
      return response.text();
    })
    .then(async (svgString) => {
      // Step 2: Use loadSVGFromString with Promise API (v7 style)
      // Returns Promise<SVGParsingOutput> with { objects, options, elements, allElements }
      const parsing = await fabric.loadSVGFromString(svgString, undefined, {
        crossOrigin: "anonymous",
      });

      const { objects, options: svgOpts } = parsing;

      console.log(`SVG parsed successfully: ${objects.length} objects`, { 
        options: svgOpts,
        objectsValid: objects.every((o: any) => o && typeof (o as any)._set === 'function')
      });

      // Validate and filter objects - remove nulls and verify Fabric instances
      if (!Array.isArray(objects) || objects.length === 0) {
        throw new Error("SVG parsed but no objects returned");
      }

      // Filter out nulls and verify all objects are valid Fabric instances
      const validObjects = objects.filter((obj) => {
        if (!obj) return false;
        if (typeof (obj as any)._set !== 'function') {
          console.error(`Invalid Fabric object:`, obj);
          return false;
        }
        return true;
      }) as FabricObject[];

      if (validObjects.length === 0) {
        throw new Error("SVG parsed but no valid Fabric objects found");
      }

      console.log(`Filtered to ${validObjects.length} valid objects from ${objects.length} total`);

      // Step 3: Group into single object using fabric.util.groupSVGElements
      let svgGroup: FabricObject;
      if (validObjects.length === 1) {
        svgGroup = validObjects[0] as FabricObject;
      } else {
        // Use fabric.util.groupSVGElements (official way per v7 docs)
        if (fabric.util && typeof fabric.util.groupSVGElements === 'function') {
          svgGroup = fabric.util.groupSVGElements(validObjects, svgOpts) as FabricObject;
        } else {
          // Fallback: create Group manually (shouldn't happen in v7)
          svgGroup = new Group(validObjects, {
            left: 0,
            top: 0,
            originX: "left",
            originY: "top",
          });
        }
      }

      if (!svgGroup) {
        throw new Error("Failed to create SVG group");
      }

      console.log("SVG group created:", svgGroup, { 
        width: svgGroup.width, 
        height: svgGroup.height,
        viewBoxWidth: svgOpts?.viewBoxWidth,
        viewBoxHeight: svgOpts?.viewBoxHeight
      });

      // Step 4: Normalize position and size
      svgGroup.set({
        left: 0,
        top: 0,
        originX: "left",
        originY: "top",
        selectable: false,
        evented: false, // Don't intercept clicks - pins handle that
      });

      // Step 5: Scale to target dimensions 
      // Use viewBox dimensions from options if available, otherwise use group dimensions
      const svgWidth = svgOpts?.viewBoxWidth ?? svgGroup.width ?? width;
      const svgHeight = svgOpts?.viewBoxHeight ?? svgGroup.height ?? height;

      console.log(`SVG dimensions: ${svgWidth}x${svgHeight}, target: ${width}x${height}`);

      if (svgWidth && svgHeight && (svgWidth !== width || svgHeight !== height)) {
        const scaleX = width / svgWidth;
        const scaleY = height / svgHeight;
        svgGroup.scaleX = scaleX;
        svgGroup.scaleY = scaleY;
      }

      // Step 6: Update coordinates for proper rendering
      if (typeof svgGroup.setCoords === 'function') {
        svgGroup.setCoords();
      }

      return svgGroup;
    })
    .catch((error) => {
      // On error, fallback to Rect
      console.warn(`Failed to load SVG for ${componentKey}, using Rect fallback:`, error);
      return new Rect({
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
    });
}

// Component classes
export abstract class DigitalComponent extends Rect {
  displayName: string;
  inputPins: Pin[];
  outputPins: Pin[];
  category: string;
  state: LogicValue[] = [];

  // Static registry to map component classes to their keys
  private static componentKeyRegistry = new Map<any, string>();

  static registerComponentKey(componentClass: any, key: string): void {
    DigitalComponent.componentKeyRegistry.set(componentClass, key);
  }

  constructor(
    displayName: string,
    inputPins: Pin[],
    outputPins: Pin[],
    category: string,
    rectOptions?: any // REQUIRED: options for Rect
  ) {
    super(rectOptions); // We pass them to superclass constructor
    this.displayName = displayName;
    this.inputPins = inputPins;
    this.outputPins = outputPins;
    this.category = category;
  }

  async createVisualRepresentation(
    x: number = 100,
    y: number = 100,
    width: number = 100,
    height: number = 100,
    bodyColor: string = "#f0f0f0",
    borderColor: string = "#333333",
    componentKey?: string // Optional: for SVG loading
  ): Promise<Group> {
    const pinLength = 15;
    const pinHitboxStrokeWidth = 12;
    const pinHitboxes: Line[] = [];

    // Load SVG body or fallback to Rect
    const body = await loadSVGBodyOrFallback(componentKey, width, height, bodyColor, borderColor);

    // Create display name text - centered within the body
    const label = new FabricText(this.displayName, {
      fontSize: 12,
      fill: "#333333",
      left: width / 2,
      top: height / 2,
      originX: "center",
      originY: "center",
    });

    // Calculate pin spacing and create pin lines
    const inputCount = this.inputPins.length;
    const outputCount = this.outputPins.length;

    // Create input pin visual lines on the left side
    if (inputCount > 0) {
      const inputSpacing = height / (inputCount + 1);
      this.inputPins.forEach((pin, index) => {
        const pinY = inputSpacing * (index + 1);
        // Update pin coordinates to be positioned correctly relative to the group
        pin.set({
          x1: -pinLength,
          y1: pinY,
          x2: 0,
          y2: pinY,
          stroke: "#333333",
          strokeWidth: 2,
          strokeLineCap: "round",
          strokeUniform: true,
          selectable: false,
          evented: true, // IMPORTANT: Allow events so we can click on pins
          hoverCursor: "crosshair",
          perPixelTargetFind: false,
        });
        pinHitboxes.push(createPinHitbox(pin, pinHitboxStrokeWidth));
      });
    }

    // Create output pin visual lines on the right side
    if (outputCount > 0) {
      const outputSpacing = height / (outputCount + 1);
      this.outputPins.forEach((pin, index) => {
        const pinY = outputSpacing * (index + 1);
        // Update pin coordinates to be positioned correctly relative to the group
        pin.set({
          x1: width,
          y1: pinY,
          x2: width + pinLength,
          y2: pinY,
          stroke: "#333333",
          strokeWidth: 2,
          strokeLineCap: "round",
          strokeUniform: true,
          selectable: false,
          evented: true, // IMPORTANT: Allow events so we can click on pins
          hoverCursor: "crosshair",
          perPixelTargetFind: false,
        });
        pinHitboxes.push(createPinHitbox(pin, pinHitboxStrokeWidth));
      });
    }

    // Create the group with all elements - use actual Pin objects, not separate lines
    const allElements = [
      body,
      label,
      ...pinHitboxes,
      ...this.inputPins,
      ...this.outputPins,
    ];

    const group = new Group(allElements, {
      left: x,
      top: y,
      selectable: true,
      hasControls: true,
      hasBorders: true,
      cornerSize: 12,
      cornerStyle: "circle",
      padding: 6,
      transparentCorners: false,
      subTargetCheck: true,
    });

    // Store reference to the component in the group for later access
    (group as any).digitalComponent = this;

    return group;
  }

  // This method will always run, and it will change the state of the component, and return it
  abstract evaluate(): LogicValue[];

  // This method will return the current state of the component without changing it.
  getState(): LogicValue[] {
    return this.state;
  }

  // Serialization methods
  getComponentKey(): string {
    const key = DigitalComponent.componentKeyRegistry.get(this.constructor as typeof DigitalComponent);
    if (!key) {
      throw new Error(`Component key not registered for ${this.constructor.name}`);
    }
    return key;
  }

  serializeState(): Record<string, any> {
    return { state: this.state };
  }

  deserializeState(state: Record<string, any>): void {
    if (Array.isArray(state.state)) {
      this.state = [...state.state];
    }
  }
}

//Basic Gates
export class AndGate extends DigitalComponent {
  evaluate(): LogicValue[] {
    const result = this.inputPins.every((pin) => pin.getLogicValue() === 1)
      ? 1
      : 0;
    this.state = [result];
    this.outputPins[0]?.setLogicValue(result);
    return this.state;
  }
}

export class OrGate extends DigitalComponent {
  evaluate(): LogicValue[] {
    const result = this.inputPins.some((pin) => pin.getLogicValue() === 1)
      ? 1
      : 0;
    this.state = [result];
    this.outputPins[0]?.setLogicValue(result);
    return this.state;
  }
}

export class NotGate extends DigitalComponent {
  evaluate(): LogicValue[] {
    const inputVal = this.inputPins[0].getLogicValue();
    const result = inputVal === 1 ? 0 : 1;
    this.state = [result];
    this.outputPins[0]?.setLogicValue(result);
    return this.state;
  }
}


export class Buffer extends DigitalComponent {
  evaluate(): LogicValue[] {
    const inputVal = this.inputPins[0].getLogicValue();
    const result = inputVal;
    this.state = [result];
    this.outputPins[0]?.setLogicValue(result);
    return this.state;
  }
}

export class NAndGate extends DigitalComponent {
  evaluate(): LogicValue[] {
    const result = this.inputPins.some((pin) => pin.getLogicValue() === 0)
      ? 1
      : 0;
    this.state = [result];
    this.outputPins[0]?.setLogicValue(result);
    return this.state;
  }
}

export class NORGate extends DigitalComponent {
  evaluate(): LogicValue[] {
    const result = this.inputPins.every((pin) => pin.getLogicValue() === 0)
      ? 1
      : 0;
    this.state = [result];
    this.outputPins[0]?.setLogicValue(result);
    return this.state;
  }
}

export class XORGate extends DigitalComponent {
  evaluate(): LogicValue[] {
    // lowkey had to scratch my head to remember how to count an occurrence of an element in an array
    // I really gotta go back to solving some leetcode problems.
     const onesCount = this.inputPins.filter((pin) => pin.getLogicValue() === 1).length;
     const result = onesCount % 2 === 0 ? 0 : 1;
     this.state = [result];
     this.outputPins[0]?.setLogicValue(result);
     return this.state;
  }
}

export class XNORGate extends DigitalComponent {
  evaluate(): LogicValue[] {
    const onesCount = this.inputPins.filter((pin) => pin.getLogicValue() === 1).length;
    const result = onesCount % 2 === 0 ? 1 : 0;
    this.state = [result];
    this.outputPins[0]?.setLogicValue(result);
    return this.state;
  }
}



// Outputs & Probes
export class LEDIndicator extends DigitalComponent {
  evaluate(): LogicValue[] {
    const inputVal = this.inputPins[0].getLogicValue();
    this.state = [inputVal];
    return this.state;
  }
}

// Constants & Power
export class VCC extends DigitalComponent {
  constructor(
    displayName: string,
    inputPins: Pin[],
    outputPins: Pin[],
    category: string,
    rectOptions?: any
  ) {
    super(displayName, inputPins, outputPins, category, rectOptions);
    // Ensure output pin is always set to 1
    this.outputPins[0].setLogicValue(1);
    this.state = [1];
  }

  evaluate(): LogicValue[] {
    return this.state;
  }
}

export class GND extends DigitalComponent {
  constructor(
    displayName: string,
    inputPins: Pin[],
    outputPins: Pin[],
    category: string,
    rectOptions?: any
  ) {
    super(displayName, inputPins, outputPins, category, rectOptions);
    // Ensure output pin is always set to 0
    this.outputPins[0].setLogicValue(0);
    this.state = [0];
  }

  evaluate(): LogicValue[] {
    return this.state;
  }
}





// Inputs
// tbh this is a little complex to image idek, we prob need high impedence? or we just use dont care?
// Let's put 'x' for now, !TO-DO: Future me, deal with this shit
export class ToggleSwitch extends DigitalComponent {
  toggleStatus: "on" | "off" = "off";

  serializeState(): Record<string, any> {
    return {
      ...super.serializeState(),
      toggleStatus: this.toggleStatus,
    };
  }

  deserializeState(state: Record<string, any>): void {
    super.deserializeState(state);
    if (state.toggleStatus) {
      this.toggleStatus = state.toggleStatus;
    }
  }

  toggleValue(): void {
    this.toggleStatus = this.toggleStatus === "off" ? "on" : "off";
    this.evaluate();
  }

  evaluate(): LogicValue[] {
    const result =
      this.toggleStatus === "on" ? this.inputPins[0].getLogicValue() : "x"; // TO-DO: see above comment
    this.state = [result];
    this.outputPins[0].setLogicValue(result);
    return this.state;
  }
}

export class PushButton extends DigitalComponent {
  isPressed: boolean = false;

  serializeState(): Record<string, any> {
    return {
      ...super.serializeState(),
      isPressed: this.isPressed,
    };
  }

  deserializeState(state: Record<string, any>): void {
    super.deserializeState(state);
    if (typeof state.isPressed === "boolean") {
      this.isPressed = state.isPressed;
    }
  }

  pressButton(): void {
    this.isPressed = true;
    this.evaluate();
  }

  releaseButton(): void {
    this.isPressed = false;
    this.evaluate();
  }

  evaluate(): LogicValue[] {
    const result = this.isPressed ? this.inputPins[0].getLogicValue() : "x"; // Same as toggle switch shit TO-DO TODO TODOOOO
    this.state = [result];
    this.outputPins[0].setLogicValue(result);
    return this.state;
  }
}

// Clock, WE PASS IN HERTZ AND WE FANCY MATH
// Is the clock a digital component? ask chatgpt
export class Clock extends DigitalComponent {
  clockStatus: 0 | 1 = 0; // Current state of the clock (high or low)
  clockSpeed: number = 1000000; // 1MHz in Hz
  private intervalId: number | NodeJS.Timeout | null = null;
  isRunning: boolean = false;

  constructor(
    displayName: string,
    inputPins: Pin[],
    outputPins: Pin[],
    category: string,
    clockSpeed: number = 1000000, // Default 1MHz
    rectOptions?: any
  ) {
    super(displayName, inputPins, outputPins, category, rectOptions);
    this.clockSpeed = clockSpeed;
  }

  serializeState(): Record<string, any> {
    return {
      ...super.serializeState(),
      clockSpeed: this.clockSpeed,
      clockStatus: this.clockStatus,
      isRunning: this.isRunning,
    };
  }

  deserializeState(state: Record<string, any>): void {
    super.deserializeState(state);
    if (typeof state.clockSpeed === "number") {
      this.clockSpeed = state.clockSpeed;
    }
    if (state.clockStatus === 0 || state.clockStatus === 1) {
      this.clockStatus = state.clockStatus;
    }
    if (state.isRunning) {
      this.start();
    }
  }

  evaluate(): LogicValue[] {
    // Clock just outputs its current status
    this.state = [this.clockStatus];
    this.outputPins[0].setLogicValue(this.clockStatus);
    return this.state;
  }

  // Toggle the clock state (0 -> 1 or 1 -> 0)
  private tick(): void {
    this.clockStatus = this.clockStatus === 0 ? 1 : 0;
    this.evaluate();
  }

  // Start the clock oscillating
  start(): void {
    if (this.isRunning) return;

    this.isRunning = true;
    const periodMs = 1000 / this.clockSpeed; // Convert Hz to milliseconds
    const halfPeriodMs = periodMs / 2; // Time for half a cycle

    // Thanks to my very advanced testing tactics, I have determined an issue where the old code only caused it to run in a browser env, not node js env, which who gives a fuck about node js env for a clock but still
    this.intervalId =
      typeof window !== "undefined" && window.setInterval
        ? window.setInterval(() => {
            this.tick();
          }, halfPeriodMs)
        : setInterval(() => {
            this.tick();
          }, halfPeriodMs);
  }

  // Stop the clock
  stop(): void {
    if (this.intervalId !== null) {
      if (typeof window !== "undefined" && window.clearInterval) {
        window.clearInterval(this.intervalId);
      } else {
        clearInterval(this.intervalId);
      }
      this.intervalId = null;
    }
    this.isRunning = false;
  }

  // Change clock speed (in Hz)
  setClockSpeed(hertz: number): void {
    const wasRunning = this.isRunning;
    if (wasRunning) {
      this.stop();
    }
    this.clockSpeed = hertz;
    if (wasRunning) {
      this.start();
    }
  }

  // Reset clock to 0
  reset(): void {
    this.clockStatus = 0;
    this.evaluate();
  }

  // Clean up when component is destroyed
  destroy(): void {
    this.stop();
  }
}


// Sequential Logic
export class DFlipFlop extends DigitalComponent {
  private q: LogicValue = 0;
  private prevClk: LogicValue = 0;

  serializeState(): Record<string, any> {
    return {
      ...super.serializeState(),
      q: this.q,
      prevClk: this.prevClk,
    };
  }

  deserializeState(state: Record<string, any>): void {
    super.deserializeState(state);
    if (state.q !== undefined) {
      this.q = state.q;
    }
    if (state.prevClk !== undefined) {
      this.prevClk = state.prevClk;
    }
  }

  evaluate(): LogicValue[] {
    const d = this.inputPins[0]?.getLogicValue() ?? "x";
    const clk = this.inputPins[1]?.getLogicValue() ?? "x";

    if (clk !== "x") {
      const isRising = this.prevClk === 0 && clk === 1;

      if (isRising) {
        // We sample D on rising edge [will be a consistent choice throughout the simulator]
        this.q = d === "x" ? "x" : d;
      }
    }

    this.prevClk = clk;

    const qBar: LogicValue = this.q === "x" ? "x" : (this.q === 1 ? 0 : 1);
   
    this.state = [this.q, qBar];
    this.outputPins[0]?.setLogicValue(this.q);
    this.outputPins[1]?.setLogicValue(qBar);
    return this.state;
  }
}


export class TFlipFlop extends DigitalComponent {
  private q: LogicValue = 0;
  private prevClk: LogicValue = 0;

  serializeState(): Record<string, any> {
    return {
      ...super.serializeState(),
      q: this.q,
      prevClk: this.prevClk,
    };
  }

  deserializeState(state: Record<string, any>): void {
    super.deserializeState(state);
    if (state.q !== undefined) {
      this.q = state.q;
    }
    if (state.prevClk !== undefined) {
      this.prevClk = state.prevClk;
    }
  }

  evaluate(): LogicValue[] {
    const t = this.inputPins[0]?.getLogicValue() ?? "x";
    const clk = this.inputPins[1]?.getLogicValue() ?? "x";

    if (clk !== "x") {
      const isRising = this.prevClk === 0 && clk === 1;

      if (isRising) {
        if (t === "x" || this.q === "x") {
          this.q = "x";
        } else if (t === 1) {
          this.q = this.q === 1 ? 0 : 1;
        } // t === 0 => hold
      }
    }

    this.prevClk = clk;

    const qBar: LogicValue = this.q === "x" ? "x" : (this.q === 1 ? 0 : 1);
    
    this.state = [this.q, qBar];
    this.outputPins[0]?.setLogicValue(this.q);
    this.outputPins[1]?.setLogicValue(qBar);
    return this.state;
  }
}


export class JKFlipFlop extends DigitalComponent {
  private q: LogicValue = 0;
  private prevClk: LogicValue = 0;

  serializeState(): Record<string, any> {
    return {
      ...super.serializeState(),
      q: this.q,
      prevClk: this.prevClk,
    };
  }

  deserializeState(state: Record<string, any>): void {
    super.deserializeState(state);
    if (state.q !== undefined) {
      this.q = state.q;
    }
    if (state.prevClk !== undefined) {
      this.prevClk = state.prevClk;
    }
  }

  evaluate(): LogicValue[] {
    const j = this.inputPins[0]?.getLogicValue() ?? "x";
    const k = this.inputPins[1]?.getLogicValue() ?? "x";
    const clk = this.inputPins[2]?.getLogicValue() ?? "x";

    if (clk !== "x") {
      const isRising = this.prevClk === 0 && clk === 1;

      if (isRising) {
        // Unknown handling
        if (j === "x" || k === "x" || this.q === "x") {
          this.q = "x";
        } else {
          // I could never memorize this truth table for some reason
          // So yes, I googled it. I'm not ashamed.
          if (j === 0 && k === 0) {
            // hold
          } else if (j === 0 && k === 1) {
            this.q = 0;
          } else if (j === 1 && k === 0) {
            this.q = 1;
          } else {
            // j === 1 && k === 1 => toggle
            this.q = this.q === 1 ? 0 : 1;
          }
        }
      }
    }

    this.prevClk = clk;

    const qBar: LogicValue = this.q === "x" ? "x" : (this.q === 1 ? 0 : 1);
   
    this.state = [this.q, qBar];
    this.outputPins[0]?.setLogicValue(this.q);
    this.outputPins[1]?.setLogicValue(qBar);
    return this.state;
  }
}


//UP/DOWN`
export class UpDownBCDCounter extends DigitalComponent {
  private value: number = 0; // stored digit 0..9
  private prevClk: LogicValue = 0;

  serializeState(): Record<string, any> {
    return {
      ...super.serializeState(),
      value: this.value,
      prevClk: this.prevClk,
    };
  }

  deserializeState(state: Record<string, any>): void {
    super.deserializeState(state);
    if (typeof state.value === "number") {
      this.value = state.value;
    }
    if (state.prevClk !== undefined) {
      this.prevClk = state.prevClk;
    }
  }

  evaluate(): LogicValue[] {
    const dir = this.inputPins[0]?.getLogicValue() ?? "x"; // 1=up,0=down
    const reset = this.inputPins[1]?.getLogicValue() ?? 1; // simulate a floating pin here, not 'x'
    const clk = this.inputPins[2]?.getLogicValue() ?? "x";

    // Active-low reset (async)
    if (reset === 0) {
      this.value = 0;
      this.prevClk = clk;
      return this.commitOutputs();
    }

    if (clk !== "x") {
      const isRising = this.prevClk === 0 && clk === 1;

      if (isRising) {
        if (dir === "x") {
          // Unknown direction => outputs unknown
          this.state = ["x", "x", "x", "x"];
          this.outputPins.forEach((p) => p?.setLogicValue("x"));
          this.prevClk = clk;
          return this.state;
        }

        if (dir === 1) {
          this.value = (this.value + 1) % 10;
        } else {
          this.value = (this.value + 9) % 10; // using mod for a cleaner logic
        }
      }
    }

    this.prevClk = clk;
    return this.commitOutputs();
  }

  private commitOutputs(): LogicValue[] {
    const b0: LogicValue = (this.value & 1) ? 1 : 0;
    const b1: LogicValue = (this.value & 2) ? 1 : 0;
    const b2: LogicValue = (this.value & 4) ? 1 : 0;
    const b3: LogicValue = (this.value & 8) ? 1 : 0;

    this.state = [b0, b1, b2, b3];

    this.outputPins[0]?.setLogicValue(b0);
    this.outputPins[1]?.setLogicValue(b1);
    this.outputPins[2]?.setLogicValue(b2);
    this.outputPins[3]?.setLogicValue(b3);

    return this.state;
  }
}

classRegistry.setClass(Wire);
classRegistry.setClass(Pin);

// Register all component classes with their keys
// This runs on app initialization
(function(){
  DigitalComponent.registerComponentKey(AndGate, "ANDGate2Input");
  DigitalComponent.registerComponentKey(OrGate, "ORGate2Input");
  DigitalComponent.registerComponentKey(NotGate, "NOTGate");
  DigitalComponent.registerComponentKey(Buffer, "Buffer");
  DigitalComponent.registerComponentKey(NAndGate, "NANDGate2Input");
  DigitalComponent.registerComponentKey(NORGate, "NORGate2Input");
  DigitalComponent.registerComponentKey(XORGate, "XORGate2Input");
  DigitalComponent.registerComponentKey(XNORGate, "XNORGate2Input");
  DigitalComponent.registerComponentKey(LEDIndicator, "LEDIndicator");
  DigitalComponent.registerComponentKey(VCC, "VCC");
  DigitalComponent.registerComponentKey(GND, "GND");
  DigitalComponent.registerComponentKey(ToggleSwitch, "ToggleSwitch");
  DigitalComponent.registerComponentKey(PushButton, "PushButton");
  DigitalComponent.registerComponentKey(Clock, "Clock");
  DigitalComponent.registerComponentKey(DFlipFlop, "DFlipFlop");
  DigitalComponent.registerComponentKey(TFlipFlop, "TFlipFlop");
  DigitalComponent.registerComponentKey(JKFlipFlop, "JKFlipFlop");
  DigitalComponent.registerComponentKey(UpDownBCDCounter, "UpDownBCDCounter");  
})();
