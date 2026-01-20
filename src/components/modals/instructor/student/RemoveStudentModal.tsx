"use client";

import React, { useState, useEffect } from "react";
import { DangerModalBase } from "@/components/modals/DangerModalBase";
import axios from "axios";
import type { EnrolledStudent } from "@/types/serviceTypes";

export interface RemoveStudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  student: EnrolledStudent | null;
  courseId: string;
}

export function RemoveStudentModal({
  isOpen,
  onClose,
  onSuccess,
  student,
  courseId,
}: RemoveStudentModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset state when modal closes or student changes
  useEffect(() => {
    if (!isOpen || !student) {
      setIsSubmitting(false);
      setError(null);
    }
  }, [isOpen, student]);

  async function handleRemove() {
    if (!student) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const response = await axios.delete(
        `/api/instructor/courses/${courseId}/students/${student.student_id}`
      );

      if (response.status === 200) {
        setIsSubmitting(false);
        if (onSuccess) onSuccess();
        onClose();
      }
    } catch (err: any) {
      console.error("Error removing student:", err);
      const errorMessage =
        err.response?.data?.error ||
        err.response?.data?.message ||
        "Failed to remove student. Please try again.";
      setError(errorMessage);
      setIsSubmitting(false);
    }
  }

  if (!student) return null;

  const warningText = `Are you sure you want to remove "${student.student_name}" from this course? This action cannot be undone and will remove all their enrollment data.`;

  return (
    <DangerModalBase
      isOpen={isOpen}
      onClose={() => {
        setError(null);
        onClose();
      }}
      title="Remove Student from Course"
      warningText={warningText}
      confirmButtonText="Remove Student"
      cancelButtonText="Cancel"
      onConfirm={handleRemove}
      isSubmitting={isSubmitting}
      closeOnBackdropClick={!isSubmitting}
    />
  );
}
