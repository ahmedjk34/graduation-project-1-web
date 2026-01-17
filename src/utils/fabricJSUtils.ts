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
import { Canvas, Group } from "fabric";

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

export function getPinWireStartingPoint(pin: Pin) {
  //kept fiddling around until i found an object on line called oCoords, was going to pass it directly, but turns out it has it's own function!
  //for an input line, they are on the left, we want ml x,y cords [middle left]
  //for an output line, they are on the right, we want mr x,y cords [middle right]
  //if you click on an object, you'd see how ml and mr are shown, and they are what we want
  //minus or plus 10 pixels, bcz the the borders of the resize box are a little outside the actual object
  const coords = pin.calcOCoords();
  if (pin.pinType === "input") {
    return { x: coords.ml.x + 10, y: coords.ml.y };
  } else {
    return { x: coords.mr.x - 10, y: coords.mr.y };
  }
}
