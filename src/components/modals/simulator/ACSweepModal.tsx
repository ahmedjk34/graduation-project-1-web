"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Canvas } from "fabric";
import { BaseModal } from "@/components/modals/BaseModal";
import { ACVoltageSource } from "@/simulator/electrical/typeClasses";
import {
  extractCircuitData,
  assignNodesFromWires,
} from "@/simulator/electrical/circuitExtractor";
import { runACSweepAnalysis } from "@/services/pythonSimulatorService";
import styles from "./ACSweepModal.module.css";

export interface ACSweepModalProps {
  isOpen: boolean;
  onClose: () => void;
  canvas: Canvas | null;
  onSuccess?: (plotBase64: string) => void;
}

export function ACSweepModal({
  isOpen,
  onClose,
  canvas,
  onSuccess,
}: ACSweepModalProps) {
  const [startFrequency, setStartFrequency] = useState<string>("");
  const [stopFrequency, setStopFrequency] = useState<string>("");
  const [numberOfPoints, setNumberOfPoints] = useState<string>("");
  const [variation, setVariation] = useState<"dec" | "lin">("dec");
  const [nodeToTrack, setNodeToTrack] = useState<string>("");
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // Extract AC voltage sources from canvas
  const acVoltageSources = useMemo(() => {
    if (!canvas) return [];
    const sources: Array<{ name: string }> = [];
    canvas.getObjects().forEach((obj) => {
      const component = (obj as any).electricalComponent;
      if (component instanceof ACVoltageSource) {
        const data = component.extractData();
        if (data) {
          sources.push({ name: data.name });
        }
      }
    });
    return sources;
  }, [canvas, isOpen]);

  // Extract nodes from circuit
  const availableNodes = useMemo<number[]>(() => {
    if (!canvas) return [];
    try {
      // Collect all wires from canvas
      const wires = new Set();
      canvas.getObjects().forEach((obj) => {
        if ((obj as any).isElectricalWire) {
          wires.add(obj);
        }
      });
      
      // Assign nodes from wires
      const nodeMap = assignNodesFromWires(canvas, wires);
      
      // Extract unique node IDs
      const nodeSet = new Set<number>();
      nodeMap.forEach((nodeId) => nodeSet.add(nodeId));
      
      // Also collect nodes from components
      canvas.getObjects().forEach((obj) => {
        const component = (obj as any).electricalComponent;
        if (component) {
          component.connectionPoints.forEach((cp: any) => {
            const nodeId = cp.nodeId;
            if (nodeId !== undefined && nodeId !== null) {
              nodeSet.add(nodeId);
            }
          });
        }
      });
      
      // Always include ground node
      nodeSet.add(0);
      
      return Array.from(nodeSet).sort((a, b) => {
        if (a === 0) return -1;
        if (b === 0) return 1;
        return a - b;
      });
    } catch (error) {
      console.error("Failed to extract nodes:", error);
      return [0]; // At least return ground
    }
  }, [canvas, isOpen]);

  // Filter nodes (exclude ground)
  const filteredNodes = useMemo<number[]>(() => {
    return availableNodes.filter((node) => node !== 0);
  }, [availableNodes]);

  // Reset form when modal closes
  useEffect(() => {
    if (!isOpen) {
      setStartFrequency("");
      setStopFrequency("");
      setNumberOfPoints("");
      setVariation("dec");
      setNodeToTrack("");
      setValidationErrors({});
      setApiError(null);
    }
  }, [isOpen]);

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    // Check for AC voltage sources
    if (acVoltageSources.length === 0) {
      errors.acVoltageSources = "Circuit must have at least one AC voltage source for AC analysis";
    }

    // Check required fields
    if (!startFrequency.trim()) {
      errors.startFrequency = "Start frequency is required";
    }
    if (!stopFrequency.trim()) {
      errors.stopFrequency = "Stop frequency is required";
    }
    if (!numberOfPoints.trim()) {
      errors.numberOfPoints = "Number of points is required";
    }
    if (!nodeToTrack.trim()) {
      errors.nodeToTrack = "Node to track is required";
    }

    // Numeric validation
    const startFreqNum = parseFloat(startFrequency);
    const stopFreqNum = parseFloat(stopFrequency);
    const numPointsNum = Number(numberOfPoints);

    if (startFrequency.trim() && (isNaN(startFreqNum) || !isFinite(startFreqNum))) {
      errors.startFrequency = "Start frequency must be a valid number";
    }
    if (stopFrequency.trim() && (isNaN(stopFreqNum) || !isFinite(stopFreqNum))) {
      errors.stopFrequency = "Stop frequency must be a valid number";
    }
    if (numberOfPoints.trim() && (isNaN(numPointsNum) || !isFinite(numPointsNum) || !Number.isInteger(numPointsNum))) {
      errors.numberOfPoints = "Number of points must be a positive integer";
    }

    // Range validation
    if (!isNaN(startFreqNum) && startFreqNum <= 0) {
      errors.startFrequency = "Start frequency must be positive";
    }

    if (!isNaN(startFreqNum) && !isNaN(stopFreqNum) && stopFreqNum <= startFreqNum) {
      errors.stopFrequency = "Stop frequency must be greater than start frequency";
    }

    if (!isNaN(numPointsNum) && numPointsNum <= 0) {
      errors.numberOfPoints = "Number of points must be a positive integer";
    }

    // Node validation
    if (nodeToTrack.trim()) {
      const nodeNum = Number(nodeToTrack);
      if (isNaN(nodeNum) || !isFinite(nodeNum) || !Number.isInteger(nodeNum)) {
        errors.nodeToTrack = "Node must be a valid integer";
      } else if (!availableNodes.includes(nodeNum)) {
        errors.nodeToTrack = `Node ${nodeNum} does not exist in circuit`;
      } else if (nodeNum === 0) {
        errors.nodeToTrack = "Node 0 (ground) cannot be tracked";
      }
    }

    // Variation validation
    if (variation !== "dec" && variation !== "lin") {
      errors.variation = "Variation must be 'dec' or 'lin'";
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError(null);

    if (!validateForm() || !canvas) {
      return;
    }

    setIsLoading(true);
    try {
      // Collect wires from canvas
      const wires = new Set();
      canvas.getObjects().forEach((obj) => {
        if ((obj as any).isElectricalWire) {
          wires.add(obj);
        }
      });
      
      // Assign nodes from wires
      const nodeMap = assignNodesFromWires(canvas, wires);
      
      // Update component node assignments
      canvas.getObjects().forEach((obj) => {
        const component = (obj as any).electricalComponent;
        if (component) {
          component.connectionPoints.forEach((cp: any) => {
            const nodeId = nodeMap.get(cp.connectionId);
            if (nodeId !== undefined) {
              cp.setNodeId(nodeId);
            }
          });
        }
      });

      const circuitData = extractCircuitData(canvas);

      // Build request
      const request = {
        circuit: circuitData,
        start_frequency: parseFloat(startFrequency),
        stop_frequency: parseFloat(stopFrequency),
        number_of_points: parseInt(numberOfPoints),
        variation: variation,
        node_to_track: Number(nodeToTrack),
      };

      const response = await runACSweepAnalysis(request);
      
      if (response.status === "ok" && response.plot_base64) {
        onSuccess?.(response.plot_base64);
        onClose();
      } else {
        setApiError("Failed to get plot from AC sweep analysis");
      }
    } catch (error: any) {
      console.error("AC Sweep failed:", error);
      const errorMessage =
        error?.response?.data?.error ||
        error?.message ||
        "AC sweep analysis failed. Please check your circuit and parameters.";
      setApiError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const formatNodeLabel = (nodeId: number) => {
    return nodeId === 0 ? "GND" : `N${nodeId}`;
  };

  const isFormValid = useMemo(() => {
    const startFreqNum = parseFloat(startFrequency);
    const stopFreqNum = parseFloat(stopFrequency);
    const numPointsNum = Number(numberOfPoints);
    const nodeNum = Number(nodeToTrack);

    return (
      acVoltageSources.length > 0 &&
      startFrequency.trim() &&
      stopFrequency.trim() &&
      numberOfPoints.trim() &&
      nodeToTrack.trim() &&
      !isNaN(startFreqNum) &&
      !isNaN(stopFreqNum) &&
      !isNaN(numPointsNum) &&
      !isNaN(nodeNum) &&
      startFreqNum > 0 &&
      stopFreqNum > startFreqNum &&
      numPointsNum > 0 &&
      Number.isInteger(numPointsNum) &&
      availableNodes.includes(nodeNum) &&
      nodeNum !== 0 &&
      (variation === "dec" || variation === "lin") &&
      Object.keys(validationErrors).length === 0
    );
  }, [
    acVoltageSources.length,
    startFrequency,
    stopFrequency,
    numberOfPoints,
    nodeToTrack,
    variation,
    validationErrors,
    availableNodes,
  ]);

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title="AC Sweep Analysis"
      size="md"
      closeOnBackdropClick={!isLoading}
      closeOnEscape={!isLoading}
    >
      <form onSubmit={handleSubmit} className={styles.form}>
        {apiError && (
          <div className={styles.errorMessage} role="alert">
            {apiError}
          </div>
        )}

        {validationErrors.acVoltageSources && (
          <div className={styles.errorMessage} role="alert">
            {validationErrors.acVoltageSources}
          </div>
        )}

        <div className={styles.formFields}>
          <div className={styles.formRow}>
            <div className={styles.formField}>
              <label htmlFor="startFrequency" className={styles.label}>
                Start Frequency (Hz) <span className={styles.required}>*</span>
              </label>
              <input
                id="startFrequency"
                type="text"
                value={startFrequency}
                onChange={(e) => setStartFrequency(e.target.value)}
                className={styles.input}
                placeholder="1"
                disabled={isLoading}
              />
              {validationErrors.startFrequency && (
                <span className={styles.errorText}>
                  {validationErrors.startFrequency}
                </span>
              )}
            </div>

            <div className={styles.formField}>
              <label htmlFor="stopFrequency" className={styles.label}>
                Stop Frequency (Hz) <span className={styles.required}>*</span>
              </label>
              <input
                id="stopFrequency"
                type="text"
                value={stopFrequency}
                onChange={(e) => setStopFrequency(e.target.value)}
                className={styles.input}
                placeholder="1000000"
                disabled={isLoading}
              />
              {validationErrors.stopFrequency && (
                <span className={styles.errorText}>
                  {validationErrors.stopFrequency}
                </span>
              )}
            </div>
          </div>

          <div className={styles.formRow}>
            <div className={styles.formField}>
              <label htmlFor="numberOfPoints" className={styles.label}>
                Number of Points <span className={styles.required}>*</span>
              </label>
              <input
                id="numberOfPoints"
                type="text"
                value={numberOfPoints}
                onChange={(e) => setNumberOfPoints(e.target.value)}
                className={styles.input}
                placeholder="10"
                disabled={isLoading}
              />
              {validationErrors.numberOfPoints && (
                <span className={styles.errorText}>
                  {validationErrors.numberOfPoints}
                </span>
              )}
              <span className={styles.helperText}>
                Number of frequency points to calculate
              </span>
            </div>

            <div className={styles.formField}>
              <label htmlFor="variation" className={styles.label}>
                Sweep Type <span className={styles.required}>*</span>
              </label>
              <select
                id="variation"
                value={variation}
                onChange={(e) => setVariation(e.target.value as "dec" | "lin")}
                className={styles.select}
                disabled={isLoading}
              >
                <option value="dec">Decade (Logarithmic)</option>
                <option value="lin">Linear</option>
              </select>
              {validationErrors.variation && (
                <span className={styles.errorText}>
                  {validationErrors.variation}
                </span>
              )}
            </div>
          </div>

          <div className={styles.formField}>
            <label htmlFor="nodeToTrack" className={styles.label}>
              Node to Track <span className={styles.required}>*</span>
            </label>
            <select
              id="nodeToTrack"
              value={nodeToTrack}
              onChange={(e) => setNodeToTrack(e.target.value)}
              className={styles.select}
              disabled={isLoading || filteredNodes.length === 0}
            >
              <option value="">Select node</option>
              {filteredNodes.map((node) => (
                <option key={node} value={node.toString()}>
                  {formatNodeLabel(node)}
                </option>
              ))}
            </select>
            {validationErrors.nodeToTrack && (
              <span className={styles.errorText}>
                {validationErrors.nodeToTrack}
              </span>
            )}
            {filteredNodes.length === 0 && (
              <span className={styles.helperText}>
                No available nodes (excluding ground)
              </span>
            )}
          </div>
        </div>

        <div className={styles.formActions}>
          <button
            type="button"
            onClick={onClose}
            className={styles.buttonOutline}
            disabled={isLoading}
          >
            Cancel
          </button>
          <button
            type="submit"
            className={styles.button}
            disabled={isLoading || !isFormValid}
          >
            {isLoading ? "Running..." : "Run AC Sweep"}
          </button>
        </div>
      </form>
    </BaseModal>
  );
}
