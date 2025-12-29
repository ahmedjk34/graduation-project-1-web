import { Path, Rect } from "fabric";

export type LogicValue = 1 | 0 | "x";
export type PinDirection = "input" | "output";

export class Pin extends Path {
  isPin: boolean = true;
  pinType: PinDirection;
  pinId: string = "";
  logicValue: LogicValue = "x";

  constructor(
    points: [number, number, number, number],
    pinType: PinDirection,
    options?: any
  ) {
    const pathData = `M ${points[0]} ${points[1]} L ${points[2]} ${points[3]}`;
    super(pathData, options);
    this.pinType = pinType;
    this.isPin = true;
    this.pinId = crypto.randomUUID();
  }

  setLogicValue(value: LogicValue) {
    this.logicValue = value;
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
    return this.state;
  }
}

export class OrGate extends DigitalComponent {
  evaluate(): LogicValue[] {
    const result = this.inputPins.some((pin) => pin.getLogicValue() === 1)
      ? 1
      : 0;
    this.state = [result];
    return this.state;
  }
}

export class NotGate extends DigitalComponent {
  evaluate(): LogicValue[] {
    const inputVal = this.inputPins[0].getLogicValue();
    const result = inputVal === 1 ? 0 : 1;
    this.state = [result];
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
