"use client";

import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { BaseModal } from "@/components/modals";
import axios from "axios";
import styles from "./EditCourseModal.module.css";
import {
  editCourseSchema,
  type EditCourseSchema,
} from "@/schema/instructor/course";
import type { Course } from "@/types";

export interface EditCourseModalProps {
  isOpen: boolean;
  onClose: () => void;
  course: Course | null;
  instructorId: string;
  onSuccess?: () => void;
}

export function EditCourseModal({
  isOpen,
  onClose,
  course,
  instructorId,
  onSuccess,
}: EditCourseModalProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    setError,
  } = useForm<EditCourseSchema>({
    resolver: yupResolver(editCourseSchema) as any,
    mode: "onSubmit",
  });

  // Populate form when course changes
  useEffect(() => {
    if (course && isOpen) {
      reset({
        code: course.code,
        name: course.name,
        description: course.description || null,
        semester: course.semester || null,
        status: course.status,
      });
    }
  }, [course, isOpen, reset]);

  async function onSubmit(data: EditCourseSchema) {
    if (!course || !instructorId) return;

    try {
      // Placeholder API route
      const response = await axios.patch(
        `/api/instructor/courses/${course.id}`,
        {
          code: data.code.trim().toUpperCase(),
          name: data.name.trim(),
          description: data.description?.trim() || null,
          semester: data.semester?.trim() || null,
          status: data.status,
          instructorId,
        }
      );

      if (response.status === 200) {
        if (onSuccess) onSuccess();
        onClose();
      }
    } catch (err: any) {
      console.error("Error updating course:", err);
      const errorMessage =
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Failed to update course. Please try again.";
      setError("root", { message: errorMessage });
    }
  }

  function handleClose() {
    if (!isSubmitting) {
      reset();
      onClose();
    }
  }

  if (!course) return null;

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={handleClose}
      title="Edit Course"
      size="lg"
      closeOnBackdropClick={!isSubmitting}
      closeOnEscape={!isSubmitting}
    >
      <form onSubmit={handleSubmit(onSubmit)} className={styles.form}>
        {errors.root && (
          <div className={styles.errorMessage} role="alert">
            {errors.root.message}
          </div>
        )}

        <div className={styles.formFields}>
          <div className={styles.formRow}>
            <div className={styles.formField}>
              <label htmlFor="code" className={styles.label}>
                Course Code <span className={styles.required}>*</span>
              </label>
              <input
                id="code"
                type="text"
                {...register("code")}
                className={styles.input}
                placeholder="e.g. CS101, ECE201"
                disabled={isSubmitting}
                style={{ textTransform: "uppercase" }}
              />
              {errors.code && (
                <span className={styles.errorText}>{errors.code.message}</span>
              )}
              <p className={styles.helperText}>
                Unique identifier for the course (e.g., CS101)
              </p>
            </div>

            <div className={styles.formField}>
              <label htmlFor="status" className={styles.label}>
                Status
              </label>
              <select
                id="status"
                {...register("status")}
                className={styles.select}
                disabled={isSubmitting}
              >
                <option value="active">Active</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </select>
              {errors.status && (
                <span className={styles.errorText}>
                  {errors.status.message}
                </span>
              )}
            </div>
          </div>

          <div className={styles.formField}>
            <label htmlFor="name" className={styles.label}>
              Course Name <span className={styles.required}>*</span>
            </label>
            <input
              id="name"
              type="text"
              {...register("name")}
              className={styles.input}
              placeholder="e.g. Introduction to Computer Science"
              disabled={isSubmitting}
            />
            {errors.name && (
              <span className={styles.errorText}>{errors.name.message}</span>
            )}
          </div>

          <div className={styles.formRow}>
            <div className={styles.formField}>
              <label htmlFor="semester" className={styles.label}>
                Semester
              </label>
              <input
                id="semester"
                type="text"
                {...register("semester")}
                className={styles.input}
                placeholder="e.g. Fall 2024, Spring 2025"
                disabled={isSubmitting}
              />
              {errors.semester && (
                <span className={styles.errorText}>
                  {errors.semester.message}
                </span>
              )}
            </div>
          </div>

          <div className={styles.formField}>
            <label htmlFor="description" className={styles.label}>
              Description
            </label>
            <textarea
              id="description"
              {...register("description")}
              className={styles.textarea}
              placeholder="Describe the course objectives, topics, and learning outcomes..."
              rows={4}
              disabled={isSubmitting}
            />
            {errors.description && (
              <span className={styles.errorText}>
                {errors.description.message}
              </span>
            )}
          </div>
        </div>

        <div className={styles.formActions}>
          <button
            type="submit"
            className={styles.button}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Updating..." : "Update Course"}
          </button>
          <button
            type="button"
            className={styles.buttonOutline}
            onClick={handleClose}
            disabled={isSubmitting}
          >
            Cancel
          </button>
        </div>
      </form>
    </BaseModal>
  );
}
