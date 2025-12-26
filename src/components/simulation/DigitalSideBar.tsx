"use client";
import React from "react";
import styles from "@/styles/simulation-page.module.css";

const sidebarCategories = [
  {
    title: "Inputs",
    items: ["Toggle Switch", "Push Button", "Clock"],
  },
  {
    title: "Outputs & Probes",
    items: ["LED / Logic Indicator", "Logic Probe"],
  },
  {
    title: "Basic Gates",
    items: ["NOT", "AND (2-input)", "OR (2-input)"],
  },
  {
    title: "Constants & Power",
    items: ["VCC (logic 1)", "GND (logic 0)"],
  },
];

interface SideBarProps {
  isOpen: boolean;
}

export default function DigitalSideBar({ isOpen }: SideBarProps) {
  return (
    <aside className={`${styles.sidebar} ${!isOpen ? styles.collapsed : ""}`}>
      <div className={styles.sidebarHeader}>
        <span>Simulator</span>
      </div>
      {sidebarCategories.map((category, index) => (
        <div key={index} className={styles.category}>
          <h3 className={styles.categoryTitle}>{category.title}</h3>
          {category.items.map((item, itemIndex) => (
            <button key={itemIndex} className={styles.item}>
              {item}
            </button>
          ))}
        </div>
      ))}
    </aside>
  );
}
