"use client";

import React from "react";
import { BaseModal } from "@/components/modals/BaseModal";
import styles from "./TransientResultModal.module.css";

export interface TransientResultModalProps {
  isOpen: boolean;
  onClose: () => void;
  plotBase64: string;
}

export function TransientResultModal({
  isOpen,
  onClose,
  plotBase64,
}: TransientResultModalProps) {
  const imageSrc = plotBase64
    ? `data:image/png;base64,${plotBase64}`
    : "";

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title="Transient Analysis Results"
      size="xl"
      closeOnBackdropClick={true}
      closeOnEscape={true}
    >
      <div className={styles.resultContainer}>
        {imageSrc ? (
          <img
            src={imageSrc}
            alt="Transient Analysis Plot"
            className={styles.plotImage}
          />
        ) : (
          <div className={styles.errorMessage}>
            No plot data available
          </div>
        )}
      </div>
    </BaseModal>
  );
}
