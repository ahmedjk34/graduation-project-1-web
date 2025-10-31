"use client";
import styles from "@/styles/export-project.module.css";
import { useRouter } from "next/navigation";
import React, { useRef, useState } from "react";

export default function GetExportProject() {
  const router = useRouter();

  const containerRef = useRef<HTMLDivElement>(null);
  
  const [isDown, setIsDown] = useState(false);
  const [startY, setStartY] = useState(0);
  const [scrollTop, setScrollTop] = useState(0);

  const BackToMain = () => {
    router.replace("main");
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!containerRef.current) return;
    setIsDown(true);
    setStartY(e.pageY - containerRef.current.offsetTop);
    setScrollTop(containerRef.current.scrollTop);
  };

  const handleMouseLeave = () => setIsDown(false);
  const handleMouseUp = () => setIsDown(false);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDown || !containerRef.current) return;
    e.preventDefault();
    const y = e.pageY - containerRef.current.offsetTop;
    const walk = (y - startY) * 1.5; // adjust for scroll speed
    containerRef.current.scrollTop = scrollTop - walk;
  };

  return (
    <div className={styles.exportContainer}>
      <div className={styles.mainExport}>
        <div className={styles.projectInfo}>
          <button onClick={BackToMain} className={styles.BackToMainButton}>
            BackToMain
          </button>
          <h1 className={styles.projectTitle}>
            Export Project to External Simulator
          </h1>

          <p className={styles.projectText}>Project:</p>
          <p className={styles.projectText}>Author:</p>
          <p className={styles.projectText}>Last Modified:</p>
        </div>

        <div>
          <ul className={styles.radioList}>
            <li>
              <input type="radio" name="lang" id="multisim" />
              Multisim (.ms14)
            </li>
            <li>
              <input type="radio" name="lang" id="proteus" />
              Proteus (.DSN)
            </li>
          </ul>
        </div>

        {/* 🔽 Scrollable list with mouse-drag scroll */}
        <div
          ref={containerRef}
          className={`${styles.scrollListContainer} ${isDown ? styles.active : ""}`}
          onMouseDown={handleMouseDown}
           onMouseLeave={handleMouseLeave}
          onMouseUp={handleMouseUp}
          onMouseMove={handleMouseMove}
        >
          <ul className={styles.scrollList}>
            <li>Exported: Amplifier_Project.pdf</li>
            <li>Exported: Logic_Gates_Design.png</li>
            <li>Exported: Signal_Filter.json</li>
            <li>Exported: Smart_LED_Controller.pdf</li>
            <li>Exported: Oscillator_Circuit.png</li>
            <li>Exported: Digital_Timer.json</li>
          </ul>
        </div>
      </div>
    </div>
  );



}