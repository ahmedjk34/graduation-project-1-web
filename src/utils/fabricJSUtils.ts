import { ComponentGenericInfo } from "@/simulator/constants";
import { Pin } from "@/simulator/typeClasses";
import { Canvas, Group, Line, Rect, Text, Textbox } from "fabric";
import { Component } from "react";

export function initializeFabricCanvas(
  htmlCanvasElement: HTMLCanvasElement,
  width: number,
  height: number,
  backgroundColor: string = "#ffffff"
): Canvas {
  const fabricCanvas = new Canvas(htmlCanvasElement, {
    width,
    height,
    backgroundColor,
  });
  return fabricCanvas;
}

export function deleteActiveObjectsFromCanvas(
  event: KeyboardEvent,
  canvas: Canvas | null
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

export function createRectangle(
  left: number,
  top: number,
  fill: string = "red",
  width: number = 60,
  height: number = 70,
  border: string = "black",
  inputPinsCount: number = 0,
  outputPinsCount: number = 0,
  text: string
): Group | Rect {
  console.log(inputPinsCount, outputPinsCount);
  console.log("Creating rectangle for component:", text);
  const rect = new Rect({
    left: 0,
    top: 0,
    fill,
    width,
    height,
    stroke: border,
  });

  const objects: any[] = [rect];

  const textBox = new Textbox(text, {
    left: 0,
    top: 0,
    width: width,
    height: height,
    fontSize: height * 0.5,
    textAlign: "center",
    fill: "black",
    originX: "center",
    originY: "center",
  });
  objects.push(textBox);

  const pinLength = 45; // Length of pin lines extending from rectangle
  const pinStrokeWidth = 2.5;

  // Create input pins on the left side
  if (inputPinsCount > 0) {
    const inputPins: Pin[] = [];
    const spacing = height / (inputPinsCount + 1); // Evenly space pins with padding

    for (let i = 0; i < inputPinsCount; i++) {
      const yOffset = spacing * (i + 1) - height / 2; // Center relative to rectangle
      const pin = new Pin([-pinLength, yOffset, 0, yOffset], "input", {
        stroke: "black",
        strokeWidth: pinStrokeWidth,
      });
      inputPins.push(pin);
    }

    // Group input pins
    const inputGroup = new Group(inputPins, {
      left: -width / 2,
      top: 0,
      originX: "center",
      originY: "center",
      subTargetCheck: true, // Allow interaction with pins inside group
    });
    objects.push(inputGroup);
  }

  // Create output pins on the right side
  if (outputPinsCount > 0) {
    const outputPins: Pin[] = [];
    const spacing = height / (outputPinsCount + 1); // Evenly space pins with padding

    for (let i = 0; i < outputPinsCount; i++) {
      const yOffset = spacing * (i + 1) - height / 2; // Center relative to rectangle
      const pin = new Pin([0, yOffset, pinLength, yOffset], "output", {
        stroke: "black",
        strokeWidth: pinStrokeWidth,
      });
      outputPins.push(pin);
    }

    // Group output pins
    const outputGroup = new Group(outputPins, {
      left: width / 2,
      top: 0,
      originX: "center",
      originY: "center",
      subTargetCheck: true, // Allow interaction with pins inside group
    });
    objects.push(outputGroup);
  }

  // Create main group with all objects
  const group = new Group(objects, {
    left,
    top,
    originX: "center",
    originY: "center",
    subTargetCheck: true, // Allow interaction with pins inside group
  });

  group.setControlsVisibility({
    mt: false,
    mb: false,
    ml: false,
    mr: false,
  });

  return group;
}

export function createComponent(component: ComponentGenericInfo) {
  return createRectangle(
    100,
    100,
    "red",
    60,
    70,
    "black",
    component.inputs,
    component.outputs,
    component.displayName
  );
}
export function createWire(x1: number, y1: number) {
  //start with a point, then extend it as mouse moves
  const line = new Line([x1, y1, x1, y1], {
    stroke: "black",
    strokeWidth: 2,
  });
  return line;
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
