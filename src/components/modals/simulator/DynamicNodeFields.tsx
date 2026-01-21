"use client";

import React, { useRef, useEffect } from "react";
import { FaPlus, FaMinus } from "react-icons/fa";
import styles from "./DynamicNodeFields.module.css";

export interface DynamicNodeFieldsProps {
  nodes: number[]; // Available nodes from circuit
  values: string[]; // Current input values (strings for controlled inputs)
  errors: string[][]; // Errors per field (array of error strings per field)
  onChange: (index: number, value: string) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
  disabled?: boolean;
  excludeNodes?: number[]; // Nodes to exclude (e.g., ground, Vinput.from_node)
  formatNodeLabel?: (nodeId: number) => string;
  label?: string;
}

export function DynamicNodeFields({
  nodes,
  values,
  errors,
  onChange,
  onAdd,
  onRemove,
  disabled = false,
  excludeNodes = [],
  formatNodeLabel = (nodeId: number) => (nodeId === 0 ? "GND" : `N${nodeId}`),
  label = "Nodes to Track",
}: DynamicNodeFieldsProps) {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Auto-focus new field when added
  useEffect(() => {
    if (inputRefs.current.length > 0) {
      const lastIndex = inputRefs.current.length - 1;
      const lastInput = inputRefs.current[lastIndex];
      if (lastInput && values[lastIndex] === "") {
        lastInput.focus();
      }
    }
  }, [values.length]);

  // Filter available nodes (exclude specified nodes)
  const availableNodes = nodes.filter(
    (node) => !excludeNodes.includes(node)
  );

  const handleAdd = () => {
    onAdd();
  };

  const handleRemove = (index: number) => {
    if (values.length > 1) {
      onRemove(index);
    }
  };

  return (
    <div className={styles.container}>
      <label className={styles.label}>
        {label} <span className={styles.required}>*</span>
      </label>
      <div className={styles.fieldsContainer}>
        {values.map((value, index) => {
          const isFirst = index === 0;
          const isLast = index === values.length - 1;
          const fieldErrors = errors[index] || [];

          return (
            <div key={`node-field-${index}`} className={styles.fieldRow}>
              <div className={styles.inputWrapper}>
                <input
                  ref={(el) => {
                    inputRefs.current[index] = el;
                  }}
                  type="text"
                  value={value}
                  onChange={(e) => onChange(index, e.target.value)}
                  className={`${styles.input} ${
                    fieldErrors.length > 0 ? styles.inputError : ""
                  }`}
                  placeholder="Node number"
                  disabled={disabled}
                />
                {fieldErrors.length > 0 && (
                  <div className={styles.errorsContainer}>
                    {fieldErrors.map((error, errorIndex) => (
                      <span key={errorIndex} className={styles.errorText}>
                        {error}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div className={styles.buttonGroup}>
                {isLast && (
                  <button
                    type="button"
                    onClick={handleAdd}
                    className={styles.addButton}
                    disabled={disabled}
                    aria-label="Add node field"
                  >
                    <FaPlus size={14} />
                  </button>
                )}
                {!isFirst && (
                  <button
                    type="button"
                    onClick={() => handleRemove(index)}
                    className={styles.removeButton}
                    disabled={disabled || values.length <= 1}
                    aria-label="Remove node field"
                  >
                    <FaMinus size={14} />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {availableNodes.length === 0 && (
        <span className={styles.helperText}>
          No available nodes (all nodes excluded)
        </span>
      )}
    </div>
  );
}
