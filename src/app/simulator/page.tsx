"use client";
import React, { useEffect, useRef, useState } from "react";
import { Canvas } from "fabric";
import {
  createRectangle,
  deleteActiveObjectsFromCanvas,
  initializeFabricCanvas,
} from "@/utils/fabricJSUtils";
import styles from "@/styles/simulation-page.module.css";

function Page() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [canvas, setCanvas] = useState<Canvas | null>(null);

  //Initlize the canvas
  useEffect(() => {
    if (canvasRef.current && containerRef.current && !canvas) {
      const { clientWidth, clientHeight } = containerRef.current;
      // Ensure dimensions are valid
      const width = clientWidth || 800;
      const height = clientHeight || 600;

      const fabricCanvas = initializeFabricCanvas(
        canvasRef.current,
        width,
        height,
        "hsl(210, 25%, 15%)"
      );

      fabricCanvas.renderAll();

      setCanvas(fabricCanvas);

      const resizeObserver = new ResizeObserver(() => {
        if (containerRef.current && fabricCanvas) {
          fabricCanvas.setDimensions({
            width: containerRef.current.clientWidth,
            height: containerRef.current.clientHeight,
          });
          fabricCanvas.renderAll();
        }
      });

      resizeObserver.observe(containerRef.current);

      return () => {
        resizeObserver.disconnect();
        fabricCanvas.dispose();
        setCanvas(null);
      };
    }
  }, []);

  //Event listener for delete key to remove selected objects
  useEffect(() => {
    window.addEventListener("keydown", (e) => {
      deleteActiveObjectsFromCanvas(e, canvas);
    });

    return () => {
      window.removeEventListener("keydown", (e) => {
        deleteActiveObjectsFromCanvas(e, canvas);
      });
    };
  }, [canvas]);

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
    <div ref={containerRef} className={styles.canvasWrapper}>
      <canvas ref={canvasRef} />
      <button
        onClick={addRectangle}
        style={{
          position: "absolute",
          bottom: "20px",
          right: "20px",
          padding: "8px 16px",
          backgroundColor: "#3b82f6",
          color: "white",
          border: "none",
          borderRadius: "4px",
          cursor: "pointer",
          zIndex: 10,
        }}
      >
        Add Test Rect
      </button>
    </div>
  );
}

export default Page;
