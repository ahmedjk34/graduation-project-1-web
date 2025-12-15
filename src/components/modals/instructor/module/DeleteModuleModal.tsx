"use client";

import React, { useState, useEffect } from "react";
import { DangerModalBase } from "@/components/modals/DangerModalBase";
import axios from "axios";
import { CourseModule } from "@/types";

export interface DeleteModuleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  module: CourseModule | null;
  courseId: string;
  instructorId?: string;
}

export function DeleteModuleModal({
  isOpen,
  onClose,
  onSuccess,
  module,
  courseId,
  instructorId = "",
}: DeleteModuleModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset state when modal closes or module changes
  useEffect(() => {
    if (!isOpen || !module) {
      setIsSubmitting(false);
      setError(null);
    }
  }, [isOpen, module]);

  async function handleDelete() {
    if (!module || !instructorId) return;

    setIsSubmitting(true);
    setError(null);

    try {
      // Call DELETE API with instructor ID in body
      const response = await axios.delete(
        `/api/instructor/courses/${courseId}/modules/${module.id}`,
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
      console.error("Error deleting module:", err);
      const errorMessage =
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Failed to delete module. Please try again.";
      setError(errorMessage);
      setIsSubmitting(false);
    }
  }

  if (!module) return null;
  const warningText = `Are you sure you want to delete "${module.title}"? This action cannot be undone and will permanently remove the module and all associated content.`;

  return (
    <DangerModalBase
      isOpen={isOpen}
      onClose={() => {
        setError(null);
        onClose();
      }}
      title="Delete Module"
      warningText={warningText}
      confirmButtonText="Delete Module"
      cancelButtonText="Cancel"
      onConfirm={handleDelete}
      isSubmitting={isSubmitting}
      closeOnBackdropClick={!isSubmitting}
    />
  );
}
