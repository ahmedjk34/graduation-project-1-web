"use client";

import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { BaseModal } from "@/components/modals";
import axios from "axios";
import styles from "../student/CreateStudentAdminModal.module.css";
import {
  editTeacherSchema,
  type EditTeacherSchema,
} from "@/schema/admin/teacher";
import { Profile } from "@/types";

export interface EditTeacherAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  teacher: Profile | null;
}

export function EditTeacherAdminModal({
  isOpen,
  onClose,
  onSuccess,
  teacher,
}: EditTeacherAdminModalProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    setValue,
    setError: setFormError,
  } = useForm({
    resolver: yupResolver(editTeacherSchema),
    mode: "onSubmit",
    defaultValues: {
      full_name: "",
      email: "",
      password: "",
    },
  });

  // Pre-fill form with existing teacher data
  useEffect(() => {
    if (isOpen && teacher) {
      reset(); // Reset form state when modal opens or teacher changes
      setValue("full_name", teacher.full_name);
      setValue("email", teacher.email);
      setValue("password", ""); // Keep password field empty by default
    }
  }, [teacher, isOpen]);

  async function onSubmit(data: EditTeacherSchema) {
    if (!teacher) return;

    try {
      const payload = {
        id: teacher.id,
        full_name: data.full_name.trim(),
        email: data.email.trim(),
        password: data.password?.trim() || "",
      };

      const response = await axios.patch("/api/admin/teachers", payload);

      if (response.status === 200) {
        reset();
        if (onSuccess) onSuccess();
        onClose();
      }
    } catch (err: any) {
      console.error("Error updating teacher:", err);
      const errorMessage =
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Failed to update teacher. Please try again.";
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
      title="Edit Teacher"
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
