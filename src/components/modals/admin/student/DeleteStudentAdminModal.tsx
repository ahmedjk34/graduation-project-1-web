"use client";

import React, { useState, useEffect } from "react";
import { DangerModalBase } from "@/components/modals/DangerModalBase";
import axios from "axios";
import { Profile } from "@/types";

export interface DeleteStudentAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  student: Profile | null;
}

export function DeleteStudentAdminModal({
  isOpen,
  onClose,
  onSuccess,
  student,
}: DeleteStudentAdminModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset state when modal closes or student changes
  useEffect(() => {
    if (!isOpen || !student) {
      setIsSubmitting(false);
      setError(null);
    }
  }, [isOpen, student]);

  async function handleDelete() {
    if (!student) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const response = await axios.delete("/api/admin/students", {
        data: { id: student.id },
      });

      if (response.status === 200) {
        setIsSubmitting(false);
        if (onSuccess) onSuccess();
        onClose();
      }
    } catch (err: any) {
      console.error("Error deleting student:", err);
      const errorMessage =
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Failed to delete student. Please try again.";
      setError(errorMessage);
      setIsSubmitting(false);
    }
  }

  if (!student) return null;
  const warningText = `Are you sure you want to delete "${student.full_name}"? This action cannot be undone and will permanently remove the student account and all associated data.`;

  return (
    <DangerModalBase
      isOpen={isOpen}
      onClose={() => {
        setError(null);
        onClose();
      }}
      title="Delete Student"
      warningText={warningText}
      confirmButtonText="Delete Student"
      cancelButtonText="Cancel"
      onConfirm={handleDelete}
      isSubmitting={isSubmitting}
      closeOnBackdropClick={!isSubmitting}
    />
  );
}
