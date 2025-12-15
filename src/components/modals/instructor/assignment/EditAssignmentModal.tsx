"use client";

import React, { useState, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";

import { yupResolver } from "@hookform/resolvers/yup";
import { BaseModal } from "@/components/modals";
import { FileUploadField } from "@/components/ui/FileUploadField";
import axios from "axios";
import styles from "./CreateAssignmentModal.module.css";
import {
  createAssignmentSchema,
  type CreateAssignmentSchema,
} from "@/schema/instructor/assignment";
import type { CircuitTemplate, Assignment } from "@/types";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

export interface EditAssignmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  courseId: string;
  instructorId: string;
  assignment: Assignment | null;
  templates?: CircuitTemplate[];
  onSuccess?: () => void;
}

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
const ACCEPTED_MIME_TYPE_PREFIXES = ["image/"];
const ACCEPTED_MIME_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/zip",
  "application/x-rar-compressed",
  "application/vnd.rar",
];

export function EditAssignmentModal({
  isOpen,
  onClose,
  courseId,
  instructorId,
  assignment,
  templates = [],
  onSuccess,
}: EditAssignmentModalProps) {
  const [fileUploadBusy, setFileUploadBusy] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    setValue,
    control,
    setError,
  } = useForm<CreateAssignmentSchema>({
    resolver: yupResolver(createAssignmentSchema) as any,
    mode: "onSubmit",
    defaultValues: {
      status: "draft",
      max_points: 100,
      attachment_url: null,
    },
  });

  const templateOptions = [...templates].sort((a, b) =>
    a.name.localeCompare(b.name)
  );

  // Pre-fill form with existing assignment data
  useEffect(() => {
    if (isOpen && assignment) {
      reset(); // Reset form state when modal opens or assignment changes
      setValue("title", assignment.title);
      setValue("description", assignment.description || "");
      setValue("instructions", assignment.instructions || "");
      setValue("due_date", assignment.due_date ? assignment.due_date : "");
      setValue("max_points", assignment.max_points);
      setValue("status", assignment.status);
      setValue("template_id", assignment.template_id || "");
      setValue("attachment_url", assignment.attachment_url || null);
    }
  }, [assignment, isOpen, reset, setValue]);

  async function onSubmit(data: CreateAssignmentSchema) {
    if (!instructorId || !assignment) {
      setError("root", {
        message: "Instructor session or assignment not found.",
      });
      return;
    }

    try {
      // Ensure due_date is in ISO format
      const dueDateISO = data.due_date
        ? new Date(data.due_date).toISOString()
        : null;

      const response = await axios.patch(
        `/api/instructor/courses/${courseId}/assignments/${assignment.id}`,
        {
          title: data.title.trim(),
          description: data.description?.trim() || null,
          instructions: data.instructions?.trim() || null,
          dueDate: dueDateISO,
          maxPoints: data.max_points,
          status: data.status,
          templateId: data.template_id || null,
          attachmentUrl: data.attachment_url || null,
          instructorId,
        }
      );

      if (response.status === 200) {
        reset();
        // Don't clear file on edit - keep existing if not changed
        if (onSuccess) onSuccess();
        onClose();
      }
    } catch (err: any) {
      console.error("Error updating assignment:", err);
      const errorMessage =
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Failed to update assignment. Please try again.";
      setError("root", { message: errorMessage });
    }
  }

  function handleClose() {
    if (!isSubmitting && !fileUploadBusy) {
      // Don't delete file on close for edit modal
      reset();
      onClose();
    }
  }

  const disableClose = fileUploadBusy || isSubmitting;

  if (!assignment) return null;

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={handleClose}
      title="Edit Assignment"
      size="lg"
      closeOnBackdropClick={!disableClose}
      closeOnEscape={!disableClose}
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
              <label htmlFor="title" className={styles.label}>
                Title <span className={styles.required}>*</span>
              </label>
              <input
                id="title"
                type="text"
                {...register("title")}
                className={styles.input}
                placeholder="e.g. Lab 3: Series Circuits"
                disabled={isSubmitting}
              />
              {errors.title && (
                <span className={styles.errorText}>{errors.title.message}</span>
              )}
            </div>
            <div className={styles.formField}>
              <label htmlFor="due_date" className={styles.label}>
                Due Date <span className={styles.required}>*</span>
              </label>
              <Controller
                control={control}
                name="due_date"
                render={({ field }) => (
                  <DatePicker
                    selected={field.value ? new Date(field.value) : null}
                    onChange={(date) => {
                      if (!date) return field.onChange(null);
                      field.onChange(date.toISOString()); // save ISO
                    }}
                    showTimeSelect
                    timeIntervals={15}
                    dateFormat="yyyy-MM-dd HH:mm"
                    className={styles.input}
                    disabled={isSubmitting}
                  />
                )}
              />
              {errors.due_date && (
                <span className={styles.errorText}>
                  {errors.due_date.message}
                </span>
              )}
            </div>
          </div>

          <div className={styles.formRow}>
            <div className={styles.formField}>
              <label htmlFor="max_points" className={styles.label}>
                Max Points
              </label>
              <input
                id="max_points"
                type="number"
                min={1}
                {...register("max_points")}
                className={styles.input}
                disabled={isSubmitting}
              />
              {errors.max_points && (
                <span className={styles.errorText}>
                  {errors.max_points.message}
                </span>
              )}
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
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="closed">Closed</option>
              </select>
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
              placeholder="Describe the assignment objectives..."
              rows={3}
              disabled={isSubmitting}
            />
            {errors.description && (
              <span className={styles.errorText}>
                {errors.description.message}
              </span>
            )}
          </div>

          <div className={styles.formField}>
            <label htmlFor="instructions" className={styles.label}>
              Instructions
            </label>
            <textarea
              id="instructions"
              {...register("instructions")}
              className={styles.textarea}
              placeholder="Provide detailed instructions..."
              rows={4}
              disabled={isSubmitting}
            />
            {errors.instructions && (
              <span className={styles.errorText}>
                {errors.instructions.message}
              </span>
            )}
          </div>

          <div className={styles.formField}>
            <label htmlFor="template_id" className={styles.label}>
              Template
            </label>
            <select
              id="template_id"
              {...register("template_id")}
              className={styles.select}
              disabled={isSubmitting || templateOptions.length === 0}
            >
              <option value="">No template</option>
              {templateOptions.map((template) => (
                <option key={template.id} value={template.id}>
                  {template.name}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.formField}>
            <label className={styles.label}>Supporting File (Optional)</label>
            <FileUploadField
              title="Upload supporting file (optional)"
              hint="PDF, DOCX, Images, ZIP/RAR up to 5MB"
              accept=".pdf,.doc,.docx,.zip,.rar,image/*"
              uploadEndpoint="/api/storage/assignments"
              storageBucket="assignments"
              formData={{ courseId }}
              initialUrl={assignment?.attachment_url || null}
              disabled={isSubmitting}
              maxFileSizeBytes={MAX_FILE_SIZE_BYTES}
              maxFileSizeErrorMessage="File must be 5MB or less"
              acceptedMimeTypePrefixes={ACCEPTED_MIME_TYPE_PREFIXES}
              acceptedMimeTypes={ACCEPTED_MIME_TYPES}
              unsupportedFileTypeErrorMessage="Unsupported file type"
              selectButtonText="Select file"
              uploadingButtonText="Uploading..."
              onUrlChange={(url) => setValue("attachment_url", url)}
              onBusyChange={setFileUploadBusy}
            />
          </div>
        </div>

        <div className={styles.formActions}>
          <button
            type="submit"
            className={styles.button}
            disabled={isSubmitting || fileUploadBusy}
          >
            {isSubmitting ? "Saving..." : "Save Changes"}
          </button>
          <button
            type="button"
            className={styles.buttonOutline}
            onClick={handleClose}
            disabled={isSubmitting || fileUploadBusy}
          >
            Cancel
          </button>
        </div>
      </form>
    </BaseModal>
  );
}
