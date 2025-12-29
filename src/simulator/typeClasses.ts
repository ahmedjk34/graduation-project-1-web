import { randomUUID } from "crypto";
import { Line } from "fabric";

export type LogicValue = 1 | 0 | "x";
export type PinDirection = "input" | "output";

export class Pin extends Line {
  isPin: boolean = true;
  pinType: PinDirection;
  pinId: string = "";

  constructor(
    points: [number, number, number, number],
    pinType: PinDirection,
    options?: any
  ) {
    super(points, options);
    this.pinType = pinType;
    this.isPin = true;
    this.pinId = randomUUID();
  }
}

// Component classes
abstract class DigitalComponent {
  displayName: string;
  type: string;
  inputPins: Pin[];
  outputPins: Pin[];
  category: string;

  constructor(
    displayName: string,
    type: string,
    inputPins: Pin[],
    outputPins: Pin[],
    category: string
  ) {
    this.displayName = displayName;
    this.type = type;
    this.inputPins = inputPins;
    this.outputPins = outputPins;
    this.category = category;
  }
}
