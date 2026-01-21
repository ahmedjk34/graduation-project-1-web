"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Canvas } from "fabric";
import { BaseModal } from "@/components/modals/BaseModal";
import { VoltageSource, ACVoltageSource } from "@/simulator/electrical/typeClasses";
import {
  extractCircuitData,
  assignNodesFromWires,
} from "@/simulator/electrical/circuitExtractor";
import { runDCSweep } from "@/services/pythonSimulatorService";
import { DynamicNodeFields } from "./DynamicNodeFields";
import styles from "./DCSweepModal.module.css";

export interface DCSweepModalProps {
  isOpen: boolean;
  onClose: () => void;
  canvas: Canvas | null;
  onSuccess?: (plotBase64: string) => void;
}

interface VoltageSourceInfo {
  name: string;
  fromNode: number;
  toNode: number;
}

export function DCSweepModal({
  isOpen,
  onClose,
  canvas,
  onSuccess,
}: DCSweepModalProps) {
  const [selectedVoltageSource, setSelectedVoltageSource] = useState<string>("");
  const [nodesToTrack, setNodesToTrack] = useState<string[]>([""]);
  const [nodeErrors, setNodeErrors] = useState<string[][]>([[]]);
  const [initialVoltage, setInitialVoltage] = useState<string>("");
  const [finalVoltage, setFinalVoltage] = useState<string>("");
  const [stepVoltage, setStepVoltage] = useState<string>("");
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // Extract voltage sources from canvas
  // I think for the first time ever, this is actually a proper usage of useMemo. like and I'm sure of it too.
  const voltageSources = useMemo<VoltageSourceInfo[]>(() => {
    if (!canvas) return [];
    const sources: VoltageSourceInfo[] = [];
    canvas.getObjects().forEach((obj) => {
      const component = (obj as any).electricalComponent;
      if (component instanceof VoltageSource) {
        const data = component.extractData();
        if (data) {
          sources.push({
            name: data.name,
            fromNode: data.from,
            toNode: data.to,
          });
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

  // Get filtered nodes (exclude **from node** of selected voltage source)
  const filteredNodes = useMemo<number[]>(() => {
    if (!selectedVoltageSource) return [];
    const source = voltageSources.find((v) => v.name === selectedVoltageSource);
    if (!source) return [];
    return availableNodes.filter((node) => node !== source.fromNode);
  }, [selectedVoltageSource, voltageSources, availableNodes]);

  // Handle voltage source change - clear nodes that conflict
  useEffect(() => {
    if (selectedVoltageSource) {
      const source = voltageSources.find((v) => v.name === selectedVoltageSource);
      if (source) {
        setNodesToTrack((prev) =>
          prev.map((node) => {
            const nodeNum = Number(node);
            return nodeNum === source.fromNode ? "" : node;
          })
        );
      }
    }
  }, [selectedVoltageSource, voltageSources]);

  // Reset form when modal closes
  useEffect(() => {
    if (!isOpen) {
      setSelectedVoltageSource("");
      setNodesToTrack([""]);
      setNodeErrors([[]]);
      setInitialVoltage("");
      setFinalVoltage("");
      setStepVoltage("");
      setValidationErrors({});
      setApiError(null);
    }
  }, [isOpen]);

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    const newNodeErrors: string[][] = nodesToTrack.map(() => []);

    // Check required fields
    if (!selectedVoltageSource) {
      errors.voltageSource = "Please select a voltage source";
    }

    // Validate nodes
    const source = voltageSources.find((v) => v.name === selectedVoltageSource);
    const validNodes: number[] = [];
    const nodeValues = new Set<number>();

    nodesToTrack.forEach((nodeValue, index) => {
      const nodeStr = nodeValue.trim();
      if (!nodeStr) {
        newNodeErrors[index].push("Node is required");
        return;
      }

      const nodeNum = Number(nodeStr);
      if (isNaN(nodeNum) || !isFinite(nodeNum) || !Number.isInteger(nodeNum)) {
        newNodeErrors[index].push("Node must be a valid integer");
        return;
      }

      if (!availableNodes.includes(nodeNum)) {
        newNodeErrors[index].push(`Node ${nodeNum} does not exist in circuit`);
        return;
      }

      if (nodeNum === 0) {
        newNodeErrors[index].push("Node 0 (ground) cannot be tracked");
        return;
      }

      if (source && nodeNum === source.fromNode) {
        newNodeErrors[index].push(
          `Node ${nodeNum} cannot be the same as voltage source input node`
        );
        return;
      }

      if (nodeValues.has(nodeNum)) {
        newNodeErrors[index].push("Duplicate nodes are not allowed");
        return;
      }

      nodeValues.add(nodeNum);
      validNodes.push(nodeNum);
    });

    if (validNodes.length === 0) {
      errors.nodes = "At least one valid node must be tracked";
    }

    setNodeErrors(newNodeErrors);

    // Voltage parameter validation
    if (!initialVoltage.trim()) {
      errors.initialVoltage = "Initial voltage is required";
    }
    if (!finalVoltage.trim()) {
      errors.finalVoltage = "Final voltage is required";
    }
    if (!stepVoltage.trim()) {
      errors.stepVoltage = "Step voltage is required";
    }

    // Numeric validation
    const initialNum = parseFloat(initialVoltage);
    const finalNum = parseFloat(finalVoltage);
    const stepNum = parseFloat(stepVoltage);

    if (initialVoltage.trim() && (isNaN(initialNum) || !isFinite(initialNum))) {
      errors.initialVoltage = "Initial voltage must be a valid number";
    }
    if (finalVoltage.trim() && (isNaN(finalNum) || !isFinite(finalNum))) {
      errors.finalVoltage = "Final voltage must be a valid number";
    }
    if (stepVoltage.trim() && (isNaN(stepNum) || !isFinite(stepNum))) {
      errors.stepVoltage = "Step voltage must be a valid number";
    }

    // Range validation (initial and final cannot be equal)
    if (
      !isNaN(initialNum) &&
      !isNaN(finalNum) &&
      initialNum === finalNum
    ) {
      errors.finalVoltage = "Final voltage cannot equal initial voltage";
    }

    // Step direction and magnitude validation
    if (!isNaN(initialNum) && !isNaN(finalNum) && !isNaN(stepNum)) {
      const diff = finalNum - initialNum;
      
      // Forward sweep (initial < final)
      if (diff > 0) {
        if (stepNum <= 0) {
          errors.stepVoltage = "Step must be positive for forward sweep";
        } else if (stepNum > diff) {
          errors.stepVoltage = "Step magnitude cannot exceed the voltage range";
        }
      }
      // Backward sweep (initial > final)
      else if (diff < 0) {
        if (stepNum >= 0) {
          errors.stepVoltage = "Step must be negative for backward sweep";
        } else if (Math.abs(stepNum) > Math.abs(diff)) {
          errors.stepVoltage = "Step magnitude cannot exceed the voltage range";
        }
      }
    }

    setValidationErrors(errors);
    return (
      Object.keys(errors).length === 0 &&
      newNodeErrors.every((fieldErrors) => fieldErrors.length === 0)
    );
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
      const validNodes = nodesToTrack
        .map((n) => Number(n.trim()))
        .filter((n) => !isNaN(n) && isFinite(n) && availableNodes.includes(n));

      const request = {
        circuit: circuitData,
        Vinput: {
          component: selectedVoltageSource,
          initial_voltage: parseFloat(initialVoltage),
          final_voltage: parseFloat(finalVoltage),
          step: parseFloat(stepVoltage),
        },
        nodes_to_track: validNodes,
      };

      const response = await runDCSweep(request);
      
      if (response.status === "ok" && response.plot_base64) {
        onSuccess?.(response.plot_base64);
        onClose();
      } else {
        setApiError("Failed to get plot from DC sweep");
      }
    } catch (error: any) {
      console.error("DC Sweep failed:", error);
      const errorMessage =
        error?.response?.data?.error ||
        error?.message ||
        "DC sweep simulation failed. Please check your circuit and parameters.";
      setApiError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const formatNodeLabel = (nodeId: number) => {
    return nodeId === 0 ? "GND" : `N${nodeId}`;
  };

  const handleNodeChange = (index: number, value: string) => {
    const newNodes = [...nodesToTrack];
    newNodes[index] = value;
    setNodesToTrack(newNodes);
    // Clear errors for this field when user types
    const newErrors = [...nodeErrors];
    newErrors[index] = [];
    setNodeErrors(newErrors);
  };

  const handleNodeAdd = () => {
    setNodesToTrack([...nodesToTrack, ""]);
    setNodeErrors([...nodeErrors, []]);
  };

  const handleNodeRemove = (index: number) => {
    if (nodesToTrack.length > 1) {
      const newNodes = nodesToTrack.filter((_, i) => i !== index);
      const newErrors = nodeErrors.filter((_, i) => i !== index);
      setNodesToTrack(newNodes);
      setNodeErrors(newErrors);
    }
  };

  const isFormValid = useMemo(() => {
    const hasValidNodes =
      nodesToTrack.some((n) => {
        const num = Number(n.trim());
        return (
          n.trim() &&
          !isNaN(num) &&
          isFinite(num) &&
          availableNodes.includes(num) &&
          num !== 0
        );
      }) && nodeErrors.every((errors) => errors.length === 0);

    return (
      selectedVoltageSource &&
      hasValidNodes &&
      initialVoltage.trim() &&
      finalVoltage.trim() &&
      stepVoltage.trim() &&
      Object.keys(validationErrors).length === 0
    );
  }, [
    selectedVoltageSource,
    nodesToTrack,
    nodeErrors,
    initialVoltage,
    finalVoltage,
    stepVoltage,
    validationErrors,
    availableNodes,
  ]);

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title="DC Sweep Analysis"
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

        <div className={styles.formFields}>
          <div className={styles.formField}>
            <label htmlFor="voltageSource" className={styles.label}>
              Voltage Source <span className={styles.required}>*</span>
            </label>
            <select
              id="voltageSource"
              value={selectedVoltageSource}
              onChange={(e) => setSelectedVoltageSource(e.target.value)}
              className={styles.select}
              disabled={isLoading || voltageSources.length === 0}
            >
              <option value="">Select voltage source</option>
              {voltageSources.map((source, index) => (
                <option key={`${source.name}-${source.fromNode}-${index}`} value={source.name}>
                  {source.name}
                </option>
              ))}
            </select>
            {validationErrors.voltageSource && (
              <span className={styles.errorText}>
                {validationErrors.voltageSource}
              </span>
            )}
            {voltageSources.length === 0 && (
              <span className={styles.helperText}>
                No voltage sources found in circuit
              </span>
            )}
          </div>

          {selectedVoltageSource && (
            <DynamicNodeFields
              nodes={availableNodes}
              values={nodesToTrack}
              errors={nodeErrors}
              onChange={handleNodeChange}
              onAdd={handleNodeAdd}
              onRemove={handleNodeRemove}
              disabled={isLoading}
              excludeNodes={(() => {
                const source = voltageSources.find(
                  (v) => v.name === selectedVoltageSource
                );
                return source ? [0, source.fromNode] : [0];
              })()}
              formatNodeLabel={formatNodeLabel}
            />
          )}
          {validationErrors.nodes && (
            <span className={styles.errorText}>{validationErrors.nodes}</span>
          )}

          <div className={styles.formRow}>
            <div className={styles.formField}>
              <label htmlFor="initialVoltage" className={styles.label}>
                Initial Voltage (V) <span className={styles.required}>*</span>
              </label>
              <input
                id="initialVoltage"
                type="text"
                value={initialVoltage}
                onChange={(e) => setInitialVoltage(e.target.value)}
                className={styles.input}
                placeholder="0"
                disabled={isLoading}
              />
              {validationErrors.initialVoltage && (
                <span className={styles.errorText}>
                  {validationErrors.initialVoltage}
                </span>
              )}
            </div>

            <div className={styles.formField}>
              <label htmlFor="finalVoltage" className={styles.label}>
                Final Voltage (V) <span className={styles.required}>*</span>
              </label>
              <input
                id="finalVoltage"
                type="text"
                value={finalVoltage}
                onChange={(e) => setFinalVoltage(e.target.value)}
                className={styles.input}
                placeholder="10"
                disabled={isLoading}
              />
              {validationErrors.finalVoltage && (
                <span className={styles.errorText}>
                  {validationErrors.finalVoltage}
                </span>
              )}
            </div>

            <div className={styles.formField}>
              <label htmlFor="stepVoltage" className={styles.label}>
                Step (V) <span className={styles.required}>*</span>
              </label>
              <input
                id="stepVoltage"
                type="text"
                value={stepVoltage}
                onChange={(e) => setStepVoltage(e.target.value)}
                className={styles.input}
                placeholder="0.1"
                disabled={isLoading}
              />
              {validationErrors.stepVoltage && (
                <span className={styles.errorText}>
                  {validationErrors.stepVoltage}
                </span>
              )}
            </div>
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
            {isLoading ? "Running..." : "Run DC Sweep"}
          </button>
        </div>
      </form>
    </BaseModal>
  );
}
