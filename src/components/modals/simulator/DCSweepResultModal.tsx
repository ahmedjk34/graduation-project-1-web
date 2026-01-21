"use client";

import React from "react";
import { BaseModal } from "@/components/modals/BaseModal";
import styles from "./DCSweepResultModal.module.css";

export interface DCSweepResultModalProps {
  isOpen: boolean;
  onClose: () => void;
  plotBase64: string;
}

export function DCSweepResultModal({
  isOpen,
  onClose,
  plotBase64,
}: DCSweepResultModalProps) {
  const imageSrc = plotBase64
    ? `data:image/png;base64,${plotBase64}`
    : "";

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title="DC Sweep Results"
      size="xl"
      closeOnBackdropClick={true}
      closeOnEscape={true}
    >
      <div className={styles.resultContainer}>
        {imageSrc ? (
          <img
            src={imageSrc}
            alt="DC Sweep Plot"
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
