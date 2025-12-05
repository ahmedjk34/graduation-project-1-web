"use client";

import React from "react";
import { BaseModal } from "./BaseModal";
import { CgDanger } from "react-icons/cg";
import styles from "./DangerModalBase.module.css";

export interface DangerModalBaseProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  warningText: string;
  confirmButtonText?: string;
  cancelButtonText?: string;
  onConfirm: () => void | Promise<void>;
  isSubmitting?: boolean;
  size?: "sm" | "md" | "lg" | "xl" | "full";
  closeOnBackdropClick?: boolean;
  closeOnEscape?: boolean;
}

export function DangerModalBase({
  isOpen,
  onClose,
  title,
  warningText,
  confirmButtonText = "Delete",
  cancelButtonText = "Cancel",
  onConfirm,
  isSubmitting = false,
  size = "md",
  closeOnBackdropClick = false,
  closeOnEscape = !isSubmitting,
}: DangerModalBaseProps) {
  async function handleConfirm() {
    await onConfirm();
  }

  function handleClose() {
    if (!isSubmitting) {
      onClose();
    }
  }

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={handleClose}
      title={title}
      size={size}
      showCloseButton={false}
      closeOnBackdropClick={closeOnBackdropClick}
      closeOnEscape={closeOnEscape}
      className={styles.dangerModal}
      footerContent={
        <div className={styles.dangerActions}>
          <button
            type="button"
            className={styles.cancelButton}
            onClick={handleClose}
            disabled={isSubmitting}
          >
            {cancelButtonText}
          </button>
          <button
            type="button"
            className={styles.deleteButton}
            onClick={handleConfirm}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Deleting..." : confirmButtonText}
          </button>
        </div>
      }
    >
      <div className={styles.dangerContent}>
        <div className={styles.warningSection}>
          <div className={styles.warningIcon}>
            <CgDanger size={28} />
          </div>
          <p className={styles.warningText}>{warningText}</p>
        </div>
      </div>
    </BaseModal>
  );
}
