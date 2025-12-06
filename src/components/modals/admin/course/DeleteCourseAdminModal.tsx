"use client";

import React, { useState, useEffect } from "react";
import { DangerModalBase } from "@/components/modals/DangerModalBase";
import axios from "axios";
import { Course } from "@/types";

export interface DeleteCourseAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  course: Course | null;
}

export function DeleteCourseAdminModal({
  isOpen,
  onClose,
  onSuccess,
  course,
}: DeleteCourseAdminModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset state when modal closes or course changes
  useEffect(() => {
    if (!isOpen || !course) {
      setIsSubmitting(false);
      setError(null);
    }
  }, [isOpen, course]);

  async function handleDelete() {
    if (!course) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const response = await axios.delete("/api/admin/courses", {
        data: { id: course.id },
      });

      if (response.status === 200) {
        setIsSubmitting(false);
        if (onSuccess) onSuccess();
        onClose();
      }
    } catch (err: any) {
      console.error("Error deleting course:", err);
      const errorMessage =
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Failed to delete course. Please try again.";
      setError(errorMessage);
      setIsSubmitting(false);
    }
  }

  if (!course) return null;
  const warningText = `Are you sure you want to delete "${course.name}" (${course.code})? This action cannot be undone and will permanently remove the course and all associated data.`;

  return (
    <DangerModalBase
      isOpen={isOpen}
      onClose={() => {
        setError(null);
        onClose();
      }}
      title="Delete Course"
      warningText={warningText}
      confirmButtonText="Delete Course"
      cancelButtonText="Cancel"
      onConfirm={handleDelete}
      isSubmitting={isSubmitting}
      closeOnBackdropClick={!isSubmitting}
    />
  );
}
