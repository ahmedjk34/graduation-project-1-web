"use client";

import React, { useState, useEffect } from "react";
import { DangerModalBase } from "@/components/modals/DangerModalBase";
import axios from "axios";
import { Profile } from "@/types";

export interface DeleteTeacherAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  teacher: Profile | null;
}

export function DeleteTeacherAdminModal({
  isOpen,
  onClose,
  onSuccess,
  teacher,
}: DeleteTeacherAdminModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset state when modal closes or teacher changes
  useEffect(() => {
    if (!isOpen || !teacher) {
      setIsSubmitting(false);
      setError(null);
    }
  }, [isOpen, teacher]);

  async function handleDelete() {
    if (!teacher) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const response = await axios.delete("/api/admin/teachers", {
        data: { id: teacher.id },
      });

      if (response.status === 200) {
        setIsSubmitting(false);
        if (onSuccess) onSuccess();
        onClose();
      }
    } catch (err: any) {
      console.error("Error deleting teacher:", err);
      const errorMessage =
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Failed to delete teacher. Please try again.";
      setError(errorMessage);
      setIsSubmitting(false);
    }
  }

  if (!teacher) return null;
  const warningText = `Are you sure you want to delete "${teacher.full_name}"? This action cannot be undone and will permanently remove the teacher account and all associated data.`;

  return (
    <DangerModalBase
      isOpen={isOpen}
      onClose={() => {
        setError(null);
        onClose();
      }}
      title="Delete Teacher"
      warningText={warningText}
      confirmButtonText="Delete Teacher"
      cancelButtonText="Cancel"
      onConfirm={handleDelete}
      isSubmitting={isSubmitting}
      closeOnBackdropClick={!isSubmitting}
    />
  );
}
