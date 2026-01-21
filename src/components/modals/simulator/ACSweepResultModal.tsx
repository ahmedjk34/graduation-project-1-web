"use client";

import React from "react";
import { BaseModal } from "@/components/modals/BaseModal";
import styles from "./ACSweepResultModal.module.css";

export interface ACSweepResultModalProps {
  isOpen: boolean;
  onClose: () => void;
  plotBase64: string;
}

export function ACSweepResultModal({
  isOpen,
  onClose,
  plotBase64,
}: ACSweepResultModalProps) {
  const imageSrc = plotBase64
    ? `data:image/png;base64,${plotBase64}`
    : "";

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title="AC Sweep Analysis Results"
      size="xl"
      closeOnBackdropClick={true}
      closeOnEscape={true}
    >
      <div className={styles.resultContainer}>
        {imageSrc ? (
          <img
            src={imageSrc}
            alt="AC Sweep Bode Plot"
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
