"use client";
import React, { useState, useMemo, useRef, useEffect } from "react";
import styles from "@/styles/simulation-page.module.css";
import { Canvas } from "fabric";
import { ELECTRICAL_COMPONENTS, ElectricalComponentInfo } from "@/simulator/electrical/constants";
import { createElectricalComponent } from "@/simulator/electrical/componentFactory";
import { FaTimes, FaSearch } from "react-icons/fa";

interface ComponentDialogProps {
  isOpen: boolean;
  onClose: () => void;
  canvas: Canvas | null;
}

export default function ElectricalSideBar({ isOpen, onClose, canvas }: ComponentDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchTerm, setSearchTerm] = useState<string>("");

  // Close dialog on escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose]);

  // Show/hide dialog
  useEffect(() => {
    if (dialogRef.current) {
      if (isOpen) {
        dialogRef.current.showModal();
      } else {
        dialogRef.current.close();
        setSearchTerm(""); // Clear search when closing
      }
    }
  }, [isOpen]);

  // Get all categories including "All"
  const categories = useMemo(() => {
    return ["All", ...Object.keys(ELECTRICAL_COMPONENTS)];
  }, []);

  // Flatten all components for "All" category
  const allComponents = useMemo(() => {
    return Object.values(ELECTRICAL_COMPONENTS).flat();
  }, []);

  // Get filtered components based on selected category and search term
  const filteredComponents = useMemo(() => {
    const componentsToSearch =
      selectedCategory === "All"
        ? allComponents
        : ELECTRICAL_COMPONENTS[selectedCategory] || [];

    if (!searchTerm.trim()) {
      return componentsToSearch;
    }

    const searchLower = searchTerm.toLowerCase();
    return componentsToSearch.filter((component) =>
      component.displayName.toLowerCase().includes(searchLower) ||
      component.key.toLowerCase().includes(searchLower) ||
      component.category.toLowerCase().includes(searchLower)
    );
  }, [selectedCategory, searchTerm, allComponents]);

  const addComponent = async (component: ElectricalComponentInfo) => {
    console.log("Adding component:", component);
    if (canvas) {
      try {
        console.log("Creating component...");
        const componentToAdd = await createElectricalComponent(component);
        console.log("Component created, adding to canvas:", componentToAdd);
        canvas.add(componentToAdd);
        canvas.renderAll();
        console.log("Component added to canvas!");
        // IF WE WANT TO CLOSE THE DIALOG AFTER ADDING THE COMPONENT, UNCOMMENT 
        // onClose();
      } catch (error) {
        console.error("Failed to create component:", error);
        console.error("Error stack:", error instanceof Error ? error.stack : "No stack trace");
      }
    } else {
      console.log("Canvas not initialized");
    }
  };

  // Handle click outside dialog to close
  const handleDialogClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target === dialogRef.current) {
      onClose();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className={styles.componentDialog}
      onClick={handleDialogClick}
      onClose={onClose}
    >
      <div className={styles.dialogContent} onClick={(e) => e.stopPropagation()}>
        <div className={styles.dialogHeader}>
          <h2>Component Library</h2>
          <button
            className={styles.closeButton}
            onClick={onClose}
            aria-label="Close dialog"
          >
            <FaTimes />
          </button>
        </div>

        {/* Category Selection */}
        <div className={styles.categoryTabs}>
          {categories.map((category) => (
            <button
              key={category}
              className={`${styles.categoryTab} ${
                selectedCategory === category ? styles.categoryTabActive : ""
              }`}
              onClick={() => {
                setSelectedCategory(category);
                setSearchTerm(""); // Clear search when switching categories
              }}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Search Bar */}
        <div className={styles.searchContainer}>
          <FaSearch className={styles.searchIcon} />
          <input
            type="text"
            placeholder={`Search ${selectedCategory === "All" ? "all components" : selectedCategory.toLowerCase()}...`}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={styles.searchInput}
            autoFocus
          />
        </div>

        {/* Components List */}
        <div className={styles.componentsList}>
          {filteredComponents.length > 0 ? (
            filteredComponents.map((component, index) => (
              <button
                key={`${component.key}-${index}`}
                className={styles.componentItem}
                onClick={() => addComponent(component)}
              >
                <span className={styles.componentName}>{component.displayName}</span>
                <span className={styles.componentInfo}>
                  {component.category}
                </span>
              </button>
            ))
          ) : (
            <div className={styles.noResults}>
              No components found matching "{searchTerm}"
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
