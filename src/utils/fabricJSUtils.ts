import { Canvas, Group, Line, Rect, Text, Textbox } from "fabric";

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
  text?: string
): Group | Rect {
  const rect = new Rect({
    left,
    top,
    fill,
    width,
    height,
    stroke: border,
  });

  const textBox = new Textbox(text ?? "", {
    left,
    top,
    width: width, // Match rectangle width to prevent spilling (WHICH DID NOT WORK LOL, !!TO-DO: FIX THIS!!)
    height: height, // Match rectangle height
    fontSize: height * 0.5, // Scale font size based on rectangle height
    textAlign: "center", // Center the text horizontally
    fill: "black",
    originX: "center", // Align the center of the textbox to the left/top coordinates
    originY: "center",
  });

  const group = new Group([rect, textBox], {
    left,
    top,
    originX: "center",
    originY: "center",
  });

  group.setControlsVisibility({
    mt: false,
    mb: false,
    ml: false,
    mr: false,
  });

  return text ? group : rect;
}

export function createWire(x1: number, y1: number) {
  //start with a point, then extend it as mouse moves
  const line = new Line([x1, y1, x1, y1], {
    stroke: "black",
    strokeWidth: 2,
  });
  return line;
}
