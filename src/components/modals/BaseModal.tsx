"use client";

import React, { useEffect, useRef, ReactNode } from "react";
import styles from "./BaseModal.module.css";
import { LuX } from "react-icons/lu";

export interface BaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  description?: string;
  size?: "sm" | "md" | "lg" | "xl" | "full";
  showCloseButton?: boolean;
  closeOnBackdropClick?: boolean;
  closeOnEscape?: boolean;
  className?: string;
  headerContent?: ReactNode;
  footerContent?: ReactNode;
}

//https://www.youtube.com/watch?v=YwHJMlvZRCc

export function BaseModal({
  isOpen,
  onClose,
  title,
  children,
  description,
  size = "md",
  showCloseButton = true,
  closeOnBackdropClick = true,
  closeOnEscape = true,
  className = "",
  headerContent,
  footerContent,
}: BaseModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      dialog.showModal();
      document.body.style.overflow = "hidden";
    } else {
      dialog.close();
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  useEffect(() => {
    if (!closeOnEscape) return;

    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    }

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose, closeOnEscape]);

  function handleBackdropClick(e: React.MouseEvent<HTMLDialogElement>) {
    if (!closeOnBackdropClick) return;
    if (e.target === dialogRef.current) {
      onClose();
    }
  }

  function handleDialogClose() {
    if (isOpen) onClose();
  }

  if (!isOpen) return null;

  return (
    <dialog
      ref={dialogRef}
      className={`${styles.dialog} ${styles[size]} ${className}`}
      onClick={handleBackdropClick}
      onClose={handleDialogClose}
      aria-labelledby={title ? "modal-title" : undefined}
      aria-describedby={description ? "modal-description" : undefined}
    >
      <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        {(title || headerContent || showCloseButton) && (
          <div className={styles.modalHeader}>
            {headerContent ? (
              headerContent
            ) : (
              <>
                {title && (
                  <h2 id="modal-title" className={styles.modalTitle}>
                    {title}
                  </h2>
                )}
                {showCloseButton && (
                  <button
                    type="button"
                    onClick={onClose}
                    className={styles.closeButton}
                    aria-label="Close modal"
                  >
                    <LuX size={20} />
                  </button>
                )}
              </>
            )}
          </div>
        )}

        {description && (
          <p id="modal-description" className={styles.modalDescription}>
            {description}
          </p>
        )}

        <div className={styles.modalBody}>{children}</div>

        {footerContent && (
          <div className={styles.modalFooter}>{footerContent}</div>
        )}
      </div>
    </dialog>
  );
}
