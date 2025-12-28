import { Line } from "fabric";

export class Pin extends Line {
  isPin: boolean = true;
  pinType: "input" | "output";

  constructor(
    points: [number, number, number, number],
    pinType: "input" | "output",
    options?: any
  ) {
    super(points, options);
    this.pinType = pinType;
    this.isPin = true;
  }
}
