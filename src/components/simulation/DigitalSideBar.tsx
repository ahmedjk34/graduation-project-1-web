"use client";
import React from "react";
import styles from "@/styles/simulation-page.module.css";
import { Canvas } from "fabric";
import { createComponent, createRectangle } from "@/utils/fabricJSUtils";
import { COMPONENTS_MAP } from "@/simulator/constants";

interface SideBarProps {
  isOpen: boolean;
  canvas: Canvas | null;
}

export default function DigitalSideBar({ isOpen, canvas }: SideBarProps) {
  const addComponent = (component: any) => {
    console.log("Adding component:", component);
    if (canvas) {
      const componentToAdd = createComponent(component);
      canvas.add(componentToAdd);
      canvas.renderAll();
      console.log("Component added!");
    } else {
      console.log("Canvas not initialized");
    }
  };

  return (
    <aside className={`${styles.sidebar} ${!isOpen ? styles.collapsed : ""}`}>
      <div className={styles.sidebarHeader}>
        <span>Simulator</span>
      </div>
      {Object.entries(COMPONENTS_MAP).map(([category, items]) => (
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
