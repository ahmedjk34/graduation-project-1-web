"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { BaseModal } from "@/components/modals";
import axios from "axios";
import styles from "./CreateCourseAdminModal.module.css";
import {
  createCourseSchema,
  type CreateCourseSchema,
} from "@/schema/admin/course";
import { Profile } from "@/types";

export interface CreateCourseAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function CreateCourseAdminModal({
  isOpen,
  onClose,
  onSuccess,
}: CreateCourseAdminModalProps) {
  const [searchingTeacher, setSearchingTeacher] = useState(false);
  const [foundTeacher, setFoundTeacher] = useState<Profile | null>(null);
  const [teacherSearchError, setTeacherSearchError] = useState<string | null>(
    null
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    setValue,
    watch,
    setError: setFormError,
  } = useForm<CreateCourseSchema>({
    resolver: yupResolver(createCourseSchema) as any,
    mode: "onSubmit",
    defaultValues: {
      status: "active",
    },
  });

  const instructorSearch = watch("instructor_search");

  async function searchTeacher() {
    if (!instructorSearch || instructorSearch.trim() === "") {
      setTeacherSearchError("Enter instructor ID, email, or name");
      setFoundTeacher(null);
      return;
    }

    setSearchingTeacher(true);
    setTeacherSearchError(null);

    try {
      const response = await axios.get(
        `/api/admin/teachers/search?q=${encodeURIComponent(
          instructorSearch.trim()
        )}`
      );

      if (response.status === 200 && response.data) {
        setFoundTeacher(response.data);
        setTeacherSearchError(null);
      }
    } catch (err: any) {
      console.error("Error searching teacher:", err);
      setFoundTeacher(null);
      setTeacherSearchError(
        err.response?.data?.error || "Teacher not found. Try ID or email."
      );
    } finally {
      setSearchingTeacher(false);
    }
  }

  async function onSubmit(data: CreateCourseSchema) {
    if (!foundTeacher) {
      setFormError("instructor_search", {
        message: "Please search and select an instructor first",
      });
      return;
    }

    try {
      const response = await axios.post("/api/admin/courses", {
        code: data.code.trim(),
        name: data.name.trim(),
        description: data.description?.trim() || null,
        semester: data.semester?.trim() || null,
        instructor_id: foundTeacher.id,
        status: data.status || "active",
      });

      if (response.status === 201) {
        reset();
        setFoundTeacher(null);
        setTeacherSearchError(null);
        if (onSuccess) onSuccess();
        onClose();
      }
    } catch (err: any) {
      console.error("Error creating course:", err);
      const errorMessage =
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Failed to create course. Please try again.";
      setFormError("root", { message: errorMessage });
    }
  }

  function handleClose() {
    if (!isSubmitting) {
      reset();
      setFoundTeacher(null);
      setTeacherSearchError(null);
      onClose();
    }
  }

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={handleClose}
      title="Create New Course"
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
                placeholder="ECOM2301"
                disabled={isSubmitting}
              />
              {errors.code && (
                <span className={styles.errorText}>{errors.code.message}</span>
              )}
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
                placeholder="Electrical Circuits I"
                disabled={isSubmitting}
              />
              {errors.name && (
                <span className={styles.errorText}>{errors.name.message}</span>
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
              placeholder="Course description..."
              rows={3}
              disabled={isSubmitting}
            />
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
                placeholder="Spring 2024"
                disabled={isSubmitting}
              />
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
                <option value="archived">Archived</option>
                <option value="draft">Draft</option>
              </select>
            </div>
          </div>

          <div className={styles.formField}>
            <label htmlFor="instructor_search" className={styles.label}>
              Instructor <span className={styles.required}>*</span>
            </label>
            <div className={styles.instructorSearch}>
              <input
                id="instructor_search"
                type="text"
                {...register("instructor_search")}
                className={styles.input}
                placeholder="Enter instructor ID or email"
                disabled={isSubmitting || searchingTeacher}
              />
              <button
                type="button"
                onClick={searchTeacher}
                className={styles.searchButton}
                disabled={isSubmitting || searchingTeacher || !instructorSearch}
              >
                {searchingTeacher ? "Searching..." : "Search"}
              </button>
            </div>
            {errors.instructor_search && (
              <span className={styles.errorText}>
                {errors.instructor_search.message}
              </span>
            )}
            {teacherSearchError && (
              <span className={styles.errorText}>{teacherSearchError}</span>
            )}
            {foundTeacher && (
              <div className={styles.foundTeacher}>
                <span className={styles.foundTeacherLabel}>Found:</span>
                <span className={styles.foundTeacherName}>
                  {foundTeacher.full_name}
                </span>
                <span className={styles.foundTeacherEmail}>
                  ({foundTeacher.email})
                </span>
              </div>
            )}
          </div>
        </div>

        <div className={styles.formActions}>
          <button
            type="submit"
            className={styles.button}
            disabled={isSubmitting || !foundTeacher}
          >
            {isSubmitting ? "Creating..." : "Create Course"}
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
