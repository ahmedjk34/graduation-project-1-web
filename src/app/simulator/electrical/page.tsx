"use client";
import React, { useEffect, useRef, useState } from "react";
import { Canvas } from "fabric";
import { deleteActiveObjectsFromCanvas } from "@/utils/fabricJSUtils";
import { setupCanvas } from "@/simulator/shared/canvasSetup";
import styles from "@/styles/simulation-page.module.css";
import { FaBars, FaTimes } from "react-icons/fa";
import ElectricalSideBar from "@/components/simulation/ElectricalSideBar";

function Page() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [canvas, setCanvas] = useState<Canvas | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Initialize the canvas
  useEffect(() => {
    if (canvasRef.current && containerRef.current && !canvas) {
      const { canvas: fabricCanvas, cleanup } = setupCanvas(
        canvasRef,
        containerRef
      );
      setCanvas(fabricCanvas);

      return () => {
        cleanup();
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
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          aria-label={isSidebarOpen ? "Close sidebar" : "Open sidebar"}
        >
          {isSidebarOpen ? <FaTimes /> : <FaBars />}
        </button>
      </main>
      <ElectricalSideBar canvas={canvas} isOpen={isSidebarOpen} />
    </div>
  );
}

export default Page;
