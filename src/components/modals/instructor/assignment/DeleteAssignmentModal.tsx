"use client";

import React, { useState, useEffect } from "react";
import { DangerModalBase } from "@/components/modals/DangerModalBase";
import axios from "axios";
import { Assignment } from "@/types";

export interface DeleteAssignmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  assignment: Assignment | null;
  courseId: string;
  instructorId: string;
}

export function DeleteAssignmentModal({
  isOpen,
  onClose,
  onSuccess,
  assignment,
  courseId,
  instructorId,
}: DeleteAssignmentModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset state when modal closes or assignment changes
  useEffect(() => {
    if (!isOpen || !assignment) {
      setIsSubmitting(false);
      setError(null);
    }
  }, [isOpen, assignment]);

  async function handleDelete() {
    if (!assignment || !instructorId) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const response = await axios.delete(
        `/api/instructor/courses/${courseId}/assignments/${assignment.id}`,
        {
          data: { instructorId },
        }
      );

      if (response.status === 200) {
        setIsSubmitting(false);
        if (onSuccess) onSuccess();
        onClose();
      }
    } catch (err: any) {
      console.error("Error deleting assignment:", err);
      const errorMessage =
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Failed to delete assignment. Please try again.";
      setError(errorMessage);
      setIsSubmitting(false);
    }
  }

  if (!assignment) return null;
  const warningText = `Are you sure you want to delete "${assignment.title}"? This action cannot be undone and will permanently remove the assignment and all associated submissions.`;

  return (
    <DangerModalBase
      isOpen={isOpen}
      onClose={() => {
        setError(null);
        onClose();
      }}
      title="Delete Assignment"
      warningText={warningText}
      confirmButtonText="Delete Assignment"
      cancelButtonText="Cancel"
      onConfirm={handleDelete}
      isSubmitting={isSubmitting}
      closeOnBackdropClick={!isSubmitting}
    />
  );
}

