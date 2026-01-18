"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FaPlus, FaMicrochip } from "react-icons/fa";
import axios from "axios";
import styles from "@/styles/simulator-dashboard.module.css";

interface CircuitBasic {
  id: string;
  name: string;
  updated_at: string;
}

export default function DigitalDashboardPage() {
  const router = useRouter();
  const [circuits, setCircuits] = useState<CircuitBasic[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    fetchCircuits();
  }, []);

  const fetchCircuits = async () => {
    try {
      setIsLoading(true);
      const response = await axios.get("/api/simulator/circuits?type=digital");
      const circuits: CircuitBasic[] = response.data;
      setCircuits(circuits);
    } catch (error) {
      console.error("Failed to fetch circuits:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateNew = async () => {
    try {
      setIsCreating(true);
      const response = await axios.post("/api/simulator/circuits", {
        type: "digital"
      });
      const newCircuit = response.data;
      router.push(`/simulator/digital/${newCircuit.id}`);
    } catch (error) {
      console.error("Failed to create circuit:", error);
      setIsCreating(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerContent}>
          <h1 className={styles.title}>Digital Circuits</h1>
          <p className={styles.subtitle}>Manage your digital logic circuits</p>
        </div>
        <button
          onClick={handleCreateNew}
          disabled={isCreating}
          className={`${styles.newButton} ${styles.newButtonDigital}`}
        >
          {isCreating ? (
            <span>Creating...</span>
          ) : (
            <>
              <FaPlus />
              <span>New Circuit</span>
            </>
          )}
        </button>
      </div>

      {isLoading ? (
        <div className={styles.loadingContainer}>
          <div className={`${styles.spinner} ${styles.spinnerDigital}`}></div>
        </div>
      ) : circuits.length === 0 ? (
        <div className={styles.emptyState}>
          <FaMicrochip className={styles.emptyIcon} />
          <h3 className={styles.emptyTitle}>No circuits yet</h3>
          <p className={styles.emptyDescription}>Get started by creating a new digital circuit.</p>
          <div className={styles.emptyButtonContainer}>
            <button
              onClick={handleCreateNew}
              className={`${styles.emptyButton} ${styles.emptyButtonDigital}`}
            >
              <FaPlus className={styles.emptyButtonIcon} aria-hidden="true" />
              Create New Circuit
            </button>
          </div>
        </div>
      ) : (
        <div className={styles.circuitGrid}>
          {circuits.map((circuit) => (
            <div
              key={circuit.id}
              onClick={() => router.push(`/simulator/digital/${circuit.id}`)}
              className={`${styles.circuitCard} ${styles.circuitCardDigital}`}
            >
              <div className={styles.circuitCardHeader}>
                <div className={`${styles.circuitIcon} ${styles.circuitIconDigital}`}>
                  <FaMicrochip className={`${styles.circuitIconSvg} ${styles.circuitIconSvgDigital}`} />
                </div>
              </div>
              <h3 className={styles.circuitName}>
                {circuit.name || "Untitled Circuit"}
              </h3>
              <p className={styles.circuitDate}>
                Last updated: {new Date(circuit.updated_at).toLocaleDateString()}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
