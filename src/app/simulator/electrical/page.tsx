"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FaPlus, FaBolt } from "react-icons/fa";
import axios from "axios";
import styles from "@/styles/simulator-dashboard.module.css";

interface CircuitBasic {
  id: string;
  name: string;
  updated_at: string;
}

export default function ElectricalDashboardPage() {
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
      const response = await axios.get("/api/simulator/circuits?type=electrical");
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
        type: "electrical"
      });
      const newCircuit = response.data;
      router.push(`/simulator/electrical/${newCircuit.id}`);
    } catch (error) {
      console.error("Failed to create circuit:", error);
      setIsCreating(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerContent}>
          <h1 className={styles.title}>Electrical Circuits</h1>
          <p className={styles.subtitle}>Manage your electrical circuits</p>
        </div>
        <button
          onClick={handleCreateNew}
          disabled={isCreating}
          className={`${styles.newButton} ${styles.newButtonElectrical}`}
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
          <div className={`${styles.spinner} ${styles.spinnerElectrical}`}></div>
        </div>
      ) : circuits.length === 0 ? (
        <div className={styles.emptyState}>
          <FaBolt className={styles.emptyIcon} />
          <h3 className={styles.emptyTitle}>No circuits yet</h3>
          <p className={styles.emptyDescription}>Get started by creating a new electrical circuit.</p>
          <div className={styles.emptyButtonContainer}>
            <button
              onClick={handleCreateNew}
              className={`${styles.emptyButton} ${styles.emptyButtonElectrical}`}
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
              onClick={() => router.push(`/simulator/electrical/${circuit.id}`)}
              className={`${styles.circuitCard} ${styles.circuitCardElectrical}`}
            >
              <div className={styles.circuitCardHeader}>
                <div className={`${styles.circuitIcon} ${styles.circuitIconElectrical}`}>
                  <FaBolt className={`${styles.circuitIconSvg} ${styles.circuitIconSvgElectrical}`} />
                </div>
              </div>
              <h3 className={`${styles.circuitName} ${styles.circuitNameElectrical}`}>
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
