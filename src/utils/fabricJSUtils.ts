import { ComponentGenericInfo } from "@/simulator/digital/constants";
import {
  Pin,
  Wire,
  DigitalComponent,
  AndGate,
  OrGate,
  NotGate,
  ToggleSwitch,
  PushButton,
  Clock,
  LEDIndicator,
  VCC,
  GND,
  NAndGate,
  NORGate,
  Buffer,
  XORGate,
  XNORGate,
  DFlipFlop,
  TFlipFlop,
  JKFlipFlop,
  UpDownBCDCounter,
} from "@/simulator/digital/typeClasses";
import { WirePoint } from "@/simulator/shared/wireRouting";
import { Canvas, Group, FabricObject } from "fabric";
import * as fabric from "fabric";

const COMPONENT_SIZE = {
  width: 100,
  height: 100,
};

export function initializeFabricCanvas(
  htmlCanvasElement: HTMLCanvasElement,
  width: number,
  height: number,
  backgroundColor: string = "#ffffff",
): Canvas {
  const fabricCanvas = new Canvas(htmlCanvasElement, {
    width,
    height,
    backgroundColor,
    perPixelTargetFind: false,
    preserveObjectStacking: true,
    selection: true,
    targetFindTolerance: 8, //this took SO LONG TO FIND, makes it easier to select thin objects like wires
  });
  return fabricCanvas;
}

export function deleteActiveObjectsFromCanvas(
  event: KeyboardEvent,
  canvas: Canvas | null,
) {
  if (!canvas) return;
  if (event.key === "Delete" || event.key === "Backspace") {
    const activeObjects = canvas.getActiveObjects();
    if (activeObjects.length) {
      activeObjects.forEach((obj) => {
        canvas.remove(obj);
      });
      canvas.discardActiveObject();
      canvas.requestRenderAll();
    }
  }
}

export function rotateActiveObjects(
  event: KeyboardEvent,
  canvas: Canvas | null,
  options?: {
    angle?: number;
    onRotate?: (object: FabricObject) => void;
  },
): boolean {
  if (!canvas) return false;
  if (event.key.toLowerCase() !== "r") return false;
  const activeObjects = canvas.getActiveObjects();
  if (!activeObjects.length) return false;

  event.preventDefault();
  const angleDelta = options?.angle ?? 90;

  activeObjects.forEach((obj) => {
    const nextAngle = ((obj.angle ?? 0) + angleDelta) % 360;
    obj.rotate(nextAngle);
    obj.setCoords();
    options?.onRotate?.(obj);
  });

  canvas.requestRenderAll();
  return true;
}

// These functions might change, but I will try to match them to the idea in mind.
// E,g, tutorial on youtube intilizes the rectingle with only a color
// But, we probably want it with a border and some text [e.g. for a flip flop]
// So yeah, I will work with the tutorial on youtube because the docs are a little messy, but use them for stuff like this

// Helper to create pins for a component
function createPins(count: number, type: "input" | "output"): Pin[] {
  const pins: Pin[] = [];
  for (let i = 0; i < count; i++) {
    // Initial position doesn't matter as createVisualRepresentation will reposition them
    pins.push(
      new Pin([0, 0, 10, 0], type, {
        stroke: "#333333",
        strokeWidth: 2,
        selectable: false,
      }),
    );
  }
  return pins;
}

export async function createComponent(
  component: ComponentGenericInfo,
): Promise<Group> {
  const { key, displayName, inputs, outputs } = component;

  // Create input and output pins
  const inputPins = createPins(inputs, "input");
  const outputPins = createPins(outputs, "output");

  let digitalComponent: DigitalComponent;

  // Switch based on the key to create the correct component type
  switch (key) {
    // Combinational Logic
    case "NOTGate":
      digitalComponent = new NotGate(
        displayName,
        inputPins,
        outputPins,
        "Combinational Logic",
      );
      break;
    case "ANDGate2Input":
      digitalComponent = new AndGate(
        displayName,
        inputPins,
        outputPins,
        "Combinational Logic",
      );
      break;
    case "ORGate2Input":
      digitalComponent = new OrGate(
        displayName,
        inputPins,
        outputPins,
        "Combinational Logic",
      );
      break;
    case "NANDGate2Input":
      digitalComponent = new NAndGate(
        displayName,
        inputPins,
        outputPins,
        "Combinational Logic",
      );
      break;
    case "NORGate2Input":
      digitalComponent = new NORGate(
        displayName,
        inputPins,
        outputPins,
        "Combinational Logic",
      );
      break;
    case "XORGate2Input":
      digitalComponent = new XORGate(
        displayName,
        inputPins,
        outputPins,
        "Combinational Logic",
      );
      break;
    case "XNORGate2Input":
      digitalComponent = new XNORGate(
        displayName,
        inputPins,
        outputPins,
        "Combinational Logic",
      );
      break;
    case "Buffer":
      digitalComponent = new Buffer(
        displayName,
        inputPins,
        outputPins,
        "Combinational Logic",
      );
      break;

    // Sources
    case "ToggleSwitch":
      digitalComponent = new ToggleSwitch(
        displayName,
        inputPins,
        outputPins,
        "Sources",
      );
      break;
    case "PushButton":
      digitalComponent = new PushButton(
        displayName,
        inputPins,
        outputPins,
        "Sources",
      );
      break;
    case "Clock":
      digitalComponent = new Clock(
        displayName,
        inputPins,
        outputPins,
        "Sources",
      );
      break;
    case "VCC":
      digitalComponent = new VCC(displayName, inputPins, outputPins, "Sources");
      break;
    case "GND":
      digitalComponent = new GND(displayName, inputPins, outputPins, "Sources");
      break;

    // Outputs & Probes
    case "LEDIndicator":
      digitalComponent = new LEDIndicator(
        displayName,
        inputPins,
        outputPins,
        "Outputs & Probes",
      );
      break;

    // Sequential Logic
    case "DFlipFlop":
      digitalComponent = new DFlipFlop(
        displayName,
        inputPins,
        outputPins,
        "Sequential Logic",
      );
      break;
    case "TFlipFlop":
      digitalComponent = new TFlipFlop(
        displayName,
        inputPins,
        outputPins,
        "Sequential Logic",
      );
      break;
    case "JKFlipFlop":
      digitalComponent = new JKFlipFlop(
        displayName,
        inputPins,
        outputPins,
        "Sequential Logic",
      );
      break;
    case "UpDownBCDCounter":
      digitalComponent = new UpDownBCDCounter(
        displayName,
        inputPins,
        outputPins,
        "Sequential Logic",
      );
      break;

    default:
      // Fallback: create a generic AND gate for unknown components
      digitalComponent = new AndGate(
        displayName,
        inputPins,
        outputPins,
        "Unknown",
      );
      break;
  }

  // Create and return the visual representation
  return digitalComponent.createVisualRepresentation(
    COMPONENT_SIZE.width,
    COMPONENT_SIZE.height,
    COMPONENT_SIZE.width,
    COMPONENT_SIZE.height,
    "#f0f0f0",
    "#333333",
    key,
  );
}

export function createWire(x1: number, y1: number): Wire {
  // Start with a point, then extend it as mouse moves
  return new Wire([
    { x: x1, y: y1 },
    { x: x1, y: y1 },
  ]);
}

//helpers:

//Okay this was kind of annoying
//I wanted a way to 'snap' the wire to the correct end of the pin
// So for input pins, the wire should connect to the left side (or the closest point to the left)
// And for output pins, the wire should connect to the right side (or the closest point to the right)
// So, I had to get the absolute cords of the pins line endpoints, then decide which one to use based on the pin type and position

// After A LOT of fiddling around, I created this algorithm.
// 1. Get absolute endpoints of pin
// 2A. If pin is inside a group:
//     choose the endpoint farther from the group's center
// 2B. Else:
//     if input pin → choose leftmost endpoint
//     if output pin → choose rightmost endpoint
// 3 Return chosen point

export function getPinWireStartingPoint(pin: Pin) {
  const { a, b } = getPinLineEndpoints(pin);
  const group = pin.group as Group | undefined;
  if (group?.getCenterPoint) {
    const center = group.getCenterPoint();
    const distA = (a.x - center.x) ** 2 + (a.y - center.y) ** 2;
    const distB = (b.x - center.x) ** 2 + (b.y - center.y) ** 2;
    return distA >= distB ? a : b;
  }

  if (pin.pinType === "input") {
    return a.x <= b.x ? a : b;
  }
  return a.x >= b.x ? a : b;
}

// When fabric js stores line endpoints, they would be relative to itself, not the actual canvas (aka usually start at 0,0 and finish at x,y)
// SO this is a helper to get the actual canvas coordinates of the line endpoints
// My old oCords approach would get the bounding box coords, which is not accurate for lines that are not horizontal/vertical
// SO had to find something that would give me accurate results
function getPinLineEndpoints(pin: Pin): { a: WirePoint; b: WirePoint } {
  const linePoints = pin.calcLinePoints();
  const matrix = pin.calcTransformMatrix();

  // This method will calculate the actual absolute position
  const pointA = fabric.util.transformPoint(
    new fabric.Point(linePoints.x1, linePoints.y1),
    matrix,
  );
  const pointB = fabric.util.transformPoint(
    new fabric.Point(linePoints.x2, linePoints.y2),
    matrix,
  );

  return {
    a: { x: pointA.x, y: pointA.y },
    b: { x: pointB.x, y: pointB.y },
  };
}
