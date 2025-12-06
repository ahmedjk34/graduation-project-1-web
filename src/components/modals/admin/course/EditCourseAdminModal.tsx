"use client";

import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { BaseModal } from "@/components/modals";
import axios from "axios";
import styles from "./CreateCourseAdminModal.module.css";
import {
  createCourseSchema,
  type EditCourseSchema,
} from "@/schema/admin/course";
import { Course, Profile } from "@/types";

export interface EditCourseAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  course: Course | null;
}

export function EditCourseAdminModal({
  isOpen,
  onClose,
  onSuccess,
  course,
}: EditCourseAdminModalProps) {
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
  } = useForm<EditCourseSchema>({
    resolver: yupResolver(createCourseSchema) as any,
    mode: "onSubmit",
    defaultValues: {
      status: "active",
    },
  });

  const instructorSearch = watch("instructor_search");

  // Pre-fill form with existing course data
  useEffect(() => {
    if (isOpen && course) {
      reset(); // Reset form state when modal opens or course changes
      setValue("code", course.code);
      setValue("name", course.name);
      setValue("description", course.description || "");
      setValue("semester", course.semester || "");
      setValue("status", course.status);

      // Set current instructor if available
      setValue("instructor_search", course.instructor_id);

      // Set found teacher [only set the data we need, rest of the fields empty for Typescript compliance]
      if (course.instructor_name && course.instructor_email) {
        setFoundTeacher({
          id: course.instructor_id,
          full_name: course.instructor_name,
          email: course.instructor_email,
          role: "instructor",
          created_at: "",
          updated_at: "",
          avatar_url: null,
          bio: null,
          last_active: null,
        } as Profile);
      }
      setTeacherSearchError(null);
    }
  }, [course, isOpen]);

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

  async function onSubmit(data: EditCourseSchema) {
    if (!course) return;

    if (!foundTeacher) {
      setFormError("instructor_search", {
        message: "Please search and select an instructor first",
      });
      return;
    }

    try {
      const payload = {
        id: course.id,
        code: data.code.trim(),
        name: data.name.trim(),
        description: data.description?.trim() || null,
        semester: data.semester?.trim() || null,
        instructor_id: foundTeacher.id,
        status: data.status || "active",
      };

      const response = await axios.patch("/api/admin/courses", payload);

      if (response.status === 200) {
        reset();
        setFoundTeacher(null);
        setTeacherSearchError(null);
        if (onSuccess) onSuccess();
        onClose();
      }
    } catch (err: any) {
      console.error("Error updating course:", err);
      const errorMessage =
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Failed to update course. Please try again.";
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
