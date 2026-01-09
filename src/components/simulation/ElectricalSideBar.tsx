"use client";
import React from "react";
import styles from "@/styles/simulation-page.module.css";
import { Canvas } from "fabric";
import { ELECTRICAL_COMPONENTS } from "@/simulator/electrical/constants";
import { createElectricalComponent } from "@/simulator/electrical/componentFactory";

interface SideBarProps {
  isOpen: boolean;
  canvas: Canvas | null;
}

export default function ElectricalSideBar({ isOpen, canvas }: SideBarProps) {
  const addComponent = (component: any) => {
    if (canvas) {
      const componentToAdd = createElectricalComponent(component);
      canvas.add(componentToAdd);
      canvas.renderAll();
    } else {
      console.log("Canvas not initialized");
    }
  };

  return (
    <aside className={`${styles.sidebar} ${!isOpen ? styles.collapsed : ""}`}>
      <div className={styles.sidebarHeader}>
        <span>Electrical Simulator</span>
      </div>
      {Object.entries(ELECTRICAL_COMPONENTS).map(([category, items]) => (
        <div key={category} className={styles.category}>
          <h3 className={styles.categoryTitle}>{category}</h3>
          {items.map((item, itemIndex) => (
            <button
              key={itemIndex}
              className={styles.item}
              onClick={() => addComponent(item)}
            >
              {item.displayName}
            </button>
          ))}
        </div>
      ))}
    </aside>
  );
}
