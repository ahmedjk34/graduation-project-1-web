"use client";

import React from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { BaseModal } from "@/components/modals";
import axios from "axios";
import styles from "../student/CreateStudentAdminModal.module.css";
import {
  createTeacherSchema,
  type CreateTeacherSchema,
} from "@/schema/admin/teacher";

export interface CreateTeacherAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function CreateTeacherAdminModal({
  isOpen,
  onClose,
  onSuccess,
}: CreateTeacherAdminModalProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    setError: setFormError,
  } = useForm<CreateTeacherSchema>({
    resolver: yupResolver(createTeacherSchema),
    mode: "onSubmit",
  });

  async function onSubmit(data: CreateTeacherSchema) {
    try {
      const response = await axios.post("/api/admin/teachers", {
        full_name: data.full_name.trim(),
        email: data.email.trim(),
        password: data.password,
      });

      if (response.status === 201) {
        reset();
        if (onSuccess) onSuccess();
        onClose();
      }
    } catch (err: any) {
      console.error("Error creating teacher:", err);
      const errorMessage =
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Failed to create teacher. Please try again.";
      setFormError("root", { message: errorMessage });
    }
  }

  function handleClose() {
    if (!isSubmitting) {
      reset();
      onClose();
    }
  }

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={handleClose}
      title="Create New Teacher"
      size="md"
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
          <div className={styles.formField}>
            <label htmlFor="full_name" className={styles.label}>
              Full Name <span className={styles.required}>*</span>
            </label>
            <input
              id="full_name"
              type="text"
              {...register("full_name")}
              className={styles.input}
              placeholder="Enter teacher's full name"
              disabled={isSubmitting}
            />
            {errors.full_name && (
              <span className={styles.errorText}>
                {errors.full_name.message}
              </span>
            )}
          </div>

          <div className={styles.formField}>
            <label htmlFor="email" className={styles.label}>
              Email <span className={styles.required}>*</span>
            </label>
            <input
              id="email"
              type="email"
              {...register("email")}
              className={styles.input}
              placeholder="Enter teacher's email"
              disabled={isSubmitting}
            />
            {errors.email && (
              <span className={styles.errorText}>{errors.email.message}</span>
            )}
          </div>

          <div className={styles.formField}>
            <label htmlFor="password" className={styles.label}>
              Password <span className={styles.required}>*</span>
            </label>
            <input
              id="password"
              type="password"
              {...register("password")}
              className={styles.input}
              placeholder="Enter password"
              disabled={isSubmitting}
            />
            {errors.password && (
              <span className={styles.errorText}>
                {errors.password.message}
              </span>
            )}
            <span className={styles.helperText}>
              Password must be at least 6 characters long
            </span>
          </div>
        </div>

        <div className={styles.formActions}>
          <button
            type="submit"
            className={styles.button}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Creating..." : "Create Teacher"}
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
