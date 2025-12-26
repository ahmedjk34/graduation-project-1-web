"use client";
import React, { useEffect, useRef, useState } from "react";
import { Canvas } from "fabric";
import {
  deleteActiveObjectsFromCanvas,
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

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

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
    const handleKeyDown = (e: KeyboardEvent) => {
      deleteActiveObjectsFromCanvas(e, canvas);
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [canvas]);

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
