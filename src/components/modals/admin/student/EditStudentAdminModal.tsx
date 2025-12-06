"use client";

import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { BaseModal } from "@/components/modals";
import axios from "axios";
import styles from "./CreateStudentAdminModal.module.css";
import {
  editStudentSchema,
  type EditStudentSchema,
} from "@/schema/admin/student";
import { Profile } from "@/types";

export interface EditStudentAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  student: Profile | null;
}

export function EditStudentAdminModal({
  isOpen,
  onClose,
  onSuccess,
  student,
}: EditStudentAdminModalProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    setValue,
    setError: setFormError,
  } = useForm({
    resolver: yupResolver(editStudentSchema),
    mode: "onSubmit",
    defaultValues: {
      full_name: "",
      email: "",
      password: "",
    },
  });

  // Pre-fill form with existing student data
  useEffect(() => {
    if (student && isOpen) {
      setValue("full_name", student.full_name);
      setValue("email", student.email);
    }
  }, [student, isOpen]);

  async function onSubmit(data: EditStudentSchema) {
    if (!student) return;

    try {
      const payload = {
        id: student.id,
        full_name: data.full_name.trim(),
        email: data.email.trim(),
        password: data.password?.trim() || "",
      };

      const response = await axios.patch("/api/admin/students", payload);

      if (response.status === 200) {
        reset();
        if (onSuccess) onSuccess();
        onClose();
      }
    } catch (err: any) {
      console.error("Error updating student:", err);
      const errorMessage =
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Failed to update student. Please try again.";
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
      title="Edit Student"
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
              placeholder="Enter student's full name"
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
              placeholder="Enter student's email"
              disabled={isSubmitting}
            />
            {errors.email && (
              <span className={styles.errorText}>{errors.email.message}</span>
            )}
          </div>

          <div className={styles.formField}>
            <label htmlFor="password" className={styles.label}>
              Password
            </label>
            <input
              id="password"
              type="password"
              {...register("password")}
              className={styles.input}
              placeholder="Leave empty to keep current password"
              disabled={isSubmitting}
            />
            {errors.password && (
              <span className={styles.errorText}>
                {errors.password.message}
              </span>
            )}
            <span className={styles.helperText}>
              Leave empty to keep current password. Minimum 6 characters if
              changing.
            </span>
          </div>
        </div>

        <div className={styles.formActions}>
          <button
            type="submit"
            className={styles.button}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Saving..." : "Save Changes"}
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
