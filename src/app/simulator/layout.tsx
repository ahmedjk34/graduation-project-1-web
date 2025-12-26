"use client";
import React, { useState } from "react";
import styles from "@/styles/simulation-page.module.css";
import { FaBars, FaTimes } from "react-icons/fa";
import SideBar from "@/components/simulation/SideBar";

export default function SimulatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  return (
    <div className={styles.container}>
      <main className={styles.mainContent}>
        {children}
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
      <SideBar isOpen={isSidebarOpen} />
    </div>
  );
}
