import React from "react";
import { Canvas } from "fabric";
import { initializeFabricCanvas } from "@/utils/fabricJSUtils";

export function setupCanvas(
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  containerRef: React.RefObject<HTMLDivElement | null>
): {
  canvas: Canvas | null;
  cleanup: () => void;
} {
  const backgroundColor = "hsl(210, 25%, 15%)";
  const defaultWidth = 800;
  const defaultHeight = 600;

  if (!canvasRef.current || !containerRef.current) {
    return { canvas: null, cleanup: () => {} };
  }

  const { clientWidth, clientHeight } = containerRef.current;
  const width = clientWidth || defaultWidth;
  const height = clientHeight || defaultHeight;

  const fabricCanvas = initializeFabricCanvas(
    canvasRef.current,
    width,
    height,
    backgroundColor
  );

  fabricCanvas.renderAll();
  fabricCanvas.calcOffset();

  const resizeObserver = new ResizeObserver(() => {
    if (containerRef.current && fabricCanvas) {
      fabricCanvas.setDimensions({
        width: containerRef.current.clientWidth,
        height: containerRef.current.clientHeight,
      });
      fabricCanvas.renderAll();
      fabricCanvas.calcOffset();
    }
  });

  resizeObserver.observe(containerRef.current);

  // Combine the cleanups into one function to easily call it in pages
  function cleanup() {
    resizeObserver.disconnect();
    fabricCanvas.dispose();
  }

  return { canvas: fabricCanvas, cleanup };
}
