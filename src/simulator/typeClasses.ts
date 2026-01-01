import { Group, Path, Rect, FabricText, Line } from "fabric";

export type LogicValue = 1 | 0 | "x";
export type PinDirection = "input" | "output";

export class Wire extends Line {
  isWire: boolean = true;
  fromPinId: string = "";
  toPinId: string = "";

  constructor(points: [number, number, number, number], options?: any) {
    super(points, {
      stroke: "#8b949e", // Default gray (unknown state)
      strokeWidth: 2,
      selectable: true,
      evented: true,
      ...options,
    });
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
}

export class Pin extends Line {
  isPin: boolean = true;
  pinType: PinDirection;
  pinId: string = "";
  logicValue: LogicValue = "x";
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
}

// Component classes
export abstract class DigitalComponent extends Rect {
  displayName: string;
  inputPins: Pin[];
  outputPins: Pin[];
  category: string;
  state: LogicValue[] = [];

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

  createVisualRepresentation(
    x: number = 100,
    y: number = 100,
    width: number = 80,
    height: number = 60,
    bodyColor: string = "#f0f0f0",
    borderColor: string = "#333333"
  ): Group {
    const pinLength = 15;

    // Create main rectangle body - centered at origin for the group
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
          selectable: false,
          evented: true, // IMPORTANT: Allow events so we can click on pins
        });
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
          selectable: false,
          evented: true, // IMPORTANT: Allow events so we can click on pins
        });
      });
    }

    // Create the group with all elements - use actual Pin objects, not separate lines
    const allElements = [body, label, ...this.inputPins, ...this.outputPins];

    const group = new Group(allElements, {
      left: x,
      top: y,
      selectable: true,
      hasControls: true,
      hasBorders: true,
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

// Inputs
// tbh this is a little complex to image idek, we prob need high impedence? or we just use dont care?
// Let's put 'x' for now, !TO-DO: Future me, deal with this shit
export class ToggleSwitch extends DigitalComponent {
  toggleStatus: "on" | "off" = "off";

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
