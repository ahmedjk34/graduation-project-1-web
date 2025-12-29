import { Path, Rect } from "fabric";

export type LogicValue = 1 | 0 | "x";
export type PinDirection = "input" | "output";

export class Pin extends Path {
  isPin: boolean = true;
  pinType: PinDirection;
  pinId: string = "";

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
