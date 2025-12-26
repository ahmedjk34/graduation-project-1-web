"use client";
import React, { useEffect, useRef, useState } from "react";
import { Canvas, Rect } from "fabric";
import { init } from "next/dist/compiled/webpack/webpack";
import { createRectangle, initializeFabricCanvas } from "@/utils/fabricJSUtils";
import { create } from "domain";

function Page() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [canvas, setCanvas] = useState<Canvas | null>(null);

  useEffect(() => {
    if (canvasRef.current && !canvas) {
      const fabricCanvas = initializeFabricCanvas(
        canvasRef.current,
        800,
        600,
        "#ffffff"
      );

      fabricCanvas.renderAll();
      setCanvas(fabricCanvas);

      return () => {
        fabricCanvas.dispose();
      };
    }
  }, []);

  const addRectangle = () => {
    if (canvas) {
      const rectangle = createRectangle(
        100,
        100,
        "red",
        60,
        70,
        "black",
        "JK-FF"
      );
      canvas.add(rectangle);
      canvas.renderAll();
      console.log("Rectangle added!");
    } else {
      console.log("Canvas not initialized");
    }
  };

  return (
    <div style={{ padding: "16px" }}>
      <div style={{ marginBottom: "16px" }}>
        <button
          onClick={addRectangle}
          style={{
            padding: "8px 16px",
            backgroundColor: "#3b82f6",
            color: "white",
            border: "none",
            borderRadius: "4px",
            cursor: "pointer",
          }}
        >
          Add Rectangle
        </button>
      </div>
      <canvas ref={canvasRef} style={{ border: "1px solid black" }} />
    </div>
  );
}

export default Page;
