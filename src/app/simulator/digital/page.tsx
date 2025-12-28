"use client";
import React, { useEffect, useRef, useState } from "react";
import { Canvas, Line } from "fabric";
import {
  createWire,
  deleteActiveObjectsFromCanvas,
  getPinWireStartingPoint,
  initializeFabricCanvas,
} from "@/utils/fabricJSUtils";
import styles from "@/styles/simulation-page.module.css";
import DigitalSideBar from "@/components/simulation/DigitalSideBar";
import { FaBars, FaTimes } from "react-icons/fa";

function Page() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [canvas, setCanvas] = useState<Canvas | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isDrawingWire, setIsDrawingWire] = useState(false);
  const [currentWire, setCurrentWire] = useState<Line | null>(null);

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  // Initialize the canvas
  useEffect(() => {
    if (canvasRef.current && containerRef.current && !canvas) {
      const { clientWidth, clientHeight } = containerRef.current;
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

  // Event listener for delete key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      deleteActiveObjectsFromCanvas(e, canvas);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [canvas]);

  useEffect(() => {
    if (!canvas) return;

    const handleMouseDown = (options: any) => {
      if (options.target) {
        const subTarget = options.subTargets?.[0]; // The actual object within the group
        if (!subTarget?.isPin) return;

        console.log("Clicked on Target:", options.target);

        console.log("Clicked on pin:", subTarget.oCoords.mr.x);

        // Clicked on an object - start drawing wire
        canvas.selection = false;
        setIsDrawingWire(true);

        const { x: xStartingPoint, y: yStartingPoint } =
          getPinWireStartingPoint(subTarget);

        const wireCreated = createWire(xStartingPoint, yStartingPoint);

        setCurrentWire(wireCreated);
        canvas.add(wireCreated);
        canvas.renderAll();
      } else {
        // Clicked on canvas
        if (isDrawingWire) {
          // Finish drawing wire
          setIsDrawingWire(false);
          setCurrentWire(null);
          canvas.selection = true;
          console.log("wire drawing finished");
        } else {
          console.log("canvas was clicked");
        }
      }
    };

    const handleMouseMove = (options: any) => {
      console.log("isDrawingWire:", isDrawingWire);
      if (isDrawingWire && currentWire) {
        console.log("Drawing wire - moving...");
        const pointer = options.scenePoint;
        currentWire.set({ x2: pointer.x, y2: pointer.y });
        canvas.renderAll();
      }
    };

    canvas.on("mouse:down", handleMouseDown);
    canvas.on("mouse:move", handleMouseMove);

    // THIS NEEDS TO HAPPEN, OTHERWISE MULTIPLE LISTENERS WILL BE ATTACHED. THIS TOOK ME 30 MINS.
    return () => {
      canvas.off("mouse:down", handleMouseDown);
      canvas.off("mouse:move", handleMouseMove);
    };
  }, [canvas, isDrawingWire, currentWire]);

  return (
    <div className={styles.container}>
      <main className={styles.mainContent}>
        <div ref={containerRef} className={styles.canvasWrapper}>
          <canvas ref={canvasRef} />
        </div>
        <button
          className={`${styles.toggleButton} ${
            isSidebarOpen ? styles.sidebarOpen : ""
          }`}
          onClick={toggleSidebar}
          aria-label={isSidebarOpen ? "Close sidebar" : "Open sidebar"}
        >
          {isSidebarOpen ? <FaTimes /> : <FaBars />}
        </button>
      </main>
      <DigitalSideBar canvas={canvas} isOpen={isSidebarOpen} />
    </div>
  );
}

export default Page;
