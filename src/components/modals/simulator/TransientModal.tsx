"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Canvas } from "fabric";
import { BaseModal } from "@/components/modals/BaseModal";
import {
  extractCircuitData,
  assignNodesFromWires,
} from "@/simulator/electrical/circuitExtractor";
import { runTransientAnalysis } from "@/services/pythonSimulatorService";
import { DynamicNodeFields } from "./DynamicNodeFields";
import styles from "./TransientModal.module.css";

export interface TransientModalProps {
  isOpen: boolean;
  onClose: () => void;
  canvas: Canvas | null;
  onSuccess?: (plotBase64: string) => void;
}

export function TransientModal({
  isOpen,
  onClose,
  canvas,
  onSuccess,
}: TransientModalProps) {
  const [stepTime, setStepTime] = useState<string>("");
  const [endTime, setEndTime] = useState<string>("");
  const [nodesToTrack, setNodesToTrack] = useState<string[]>([""]);
  const [nodeErrors, setNodeErrors] = useState<string[][]>([[]]);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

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

  // Reset form when modal closes
  useEffect(() => {
    if (!isOpen) {
      setStepTime("");
      setEndTime("");
      setNodesToTrack([""]);
      setNodeErrors([[]]);
      setValidationErrors({});
      setApiError(null);
    }
  }, [isOpen]);

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    const newNodeErrors: string[][] = nodesToTrack.map(() => []);

    // Validate time parameters
    if (!stepTime.trim()) {
      errors.stepTime = "Step time is required";
    }
    if (!endTime.trim()) {
      errors.endTime = "End time is required";
    }

    const stepTimeNum = parseFloat(stepTime);
    const endTimeNum = parseFloat(endTime);

    if (stepTime.trim() && (isNaN(stepTimeNum) || !isFinite(stepTimeNum))) {
      errors.stepTime = "Step time must be a valid number";
    }
    if (endTime.trim() && (isNaN(endTimeNum) || !isFinite(endTimeNum))) {
      errors.endTime = "End time must be a valid number";
    }

    if (!isNaN(stepTimeNum) && stepTimeNum <= 0) {
      errors.stepTime = "Step time must be positive";
    }

    if (!isNaN(stepTimeNum) && !isNaN(endTimeNum) && endTimeNum <= stepTimeNum) {
      errors.endTime = "End time must be greater than step time";
    }

    // Validate nodes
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
        step_time: parseFloat(stepTime),
        end_time: parseFloat(endTime),
        nodes_to_track: validNodes,
      };

      const response = await runTransientAnalysis(request);
      
      if (response.status === "ok" && response.plot_base64) {
        onSuccess?.(response.plot_base64);
        onClose();
      } else {
        setApiError("Failed to get plot from transient analysis");
      }
    } catch (error: any) {
      console.error("Transient analysis failed:", error);
      const errorMessage =
        error?.response?.data?.error ||
        error?.message ||
        "Transient analysis failed. Please check your circuit and parameters.";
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

    const stepTimeNum = parseFloat(stepTime);
    const endTimeNum = parseFloat(endTime);

    return (
      stepTime.trim() &&
      endTime.trim() &&
      !isNaN(stepTimeNum) &&
      !isNaN(endTimeNum) &&
      stepTimeNum > 0 &&
      endTimeNum > stepTimeNum &&
      hasValidNodes &&
      Object.keys(validationErrors).length === 0
    );
  }, [
    stepTime,
    endTime,
    nodesToTrack,
    nodeErrors,
    validationErrors,
    availableNodes,
  ]);

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title="Transient Analysis"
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
          <div className={styles.formRow}>
            <div className={styles.formField}>
              <label htmlFor="stepTime" className={styles.label}>
                Step Time (s) <span className={styles.required}>*</span>
              </label>
              <input
                id="stepTime"
                type="text"
                value={stepTime}
                onChange={(e) => setStepTime(e.target.value)}
                className={styles.input}
                placeholder="0.0001"
                disabled={isLoading}
              />
              {validationErrors.stepTime && (
                <span className={styles.errorText}>
                  {validationErrors.stepTime}
                </span>
              )}
              <span className={styles.helperText}>
                Time increment for simulation
              </span>
            </div>

            <div className={styles.formField}>
              <label htmlFor="endTime" className={styles.label}>
                End Time (s) <span className={styles.required}>*</span>
              </label>
              <input
                id="endTime"
                type="text"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className={styles.input}
                placeholder="0.1"
                disabled={isLoading}
              />
              {validationErrors.endTime && (
                <span className={styles.errorText}>
                  {validationErrors.endTime}
                </span>
              )}
              <span className={styles.helperText}>
                Total simulation duration
              </span>
            </div>
          </div>

          <DynamicNodeFields
            nodes={availableNodes}
            values={nodesToTrack}
            errors={nodeErrors}
            onChange={handleNodeChange}
            onAdd={handleNodeAdd}
            onRemove={handleNodeRemove}
            disabled={isLoading}
            excludeNodes={[0]}
            formatNodeLabel={formatNodeLabel}
          />
          {validationErrors.nodes && (
            <span className={styles.errorText}>{validationErrors.nodes}</span>
          )}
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
            {isLoading ? "Running..." : "Run Transient Analysis"}
          </button>
        </div>
      </form>
    </BaseModal>
  );
}
