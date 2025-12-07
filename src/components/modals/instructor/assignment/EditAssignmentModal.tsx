"use client";

import React, { useRef, useState, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";

import { yupResolver } from "@hookform/resolvers/yup";
import { BaseModal } from "@/components/modals";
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

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ACCEPTED_TYPES = [
  "image/",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/zip",
  "application/x-rar-compressed",
  "application/vnd.rar",
];

function isAllowedFile(file: File) {
  if (!file.type) return false;
  if (file.type.startsWith("image/")) return true;
  return ACCEPTED_TYPES.includes(file.type);
}

export function EditAssignmentModal({
  isOpen,
  onClose,
  courseId,
  instructorId,
  assignment,
  templates = [],
  onSuccess,
}: EditAssignmentModalProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [filePath, setFilePath] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [removingFile, setRemovingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
      console.log("EditAssignmentModal: Loading assignment", assignment);
      console.log(
        "EditAssignmentModal: attachment_url",
        assignment.attachment_url
      );

      reset(); // Reset form state when modal opens or assignment changes
      setValue("title", assignment.title);
      setValue("description", assignment.description || "");
      setValue("instructions", assignment.instructions || "");
      setValue("due_date", assignment.due_date ? assignment.due_date : "");
      setValue("max_points", assignment.max_points);
      setValue("status", assignment.status);
      setValue("template_id", assignment.template_id || "");

      // Set file display if attachment exists - same as Create modal after upload
      if (assignment.attachment_url) {
        console.log(
          "EditAssignmentModal: Processing attachment URL",
          assignment.attachment_url
        );
        setFileUrl(assignment.attachment_url);
        setValue("attachment_url", assignment.attachment_url);

        // Extract filename from URL
        // URL format: https://...supabase.co/storage/v1/object/public/assignments/assignments/courseId/timestamp-filename.ext
        // Get the last part of the URL (the filename with timestamp)
        const urlParts = assignment.attachment_url.split("/");
        let extractedFileName = urlParts[urlParts.length - 1];

        // Remove query parameters if present (e.g., ?token=...)
        if (extractedFileName.includes("?")) {
          extractedFileName = extractedFileName.split("?")[0];
        }

        // Decode URL encoding (e.g., %20 becomes space)
        try {
          extractedFileName = decodeURIComponent(extractedFileName);
        } catch (e) {
          // If decoding fails, use as is
          console.warn("Failed to decode filename:", e);
        }

        // Remove timestamp prefix (format: timestamp-filename.ext)
        // Pattern: numbers-filename.ext
        const timestampMatch = extractedFileName.match(/^\d+-(.+)$/);
        if (timestampMatch && timestampMatch[1]) {
          extractedFileName = timestampMatch[1];
        }

        // If we still don't have a valid filename, use a default
        if (
          !extractedFileName ||
          extractedFileName === "" ||
          extractedFileName.includes("assignments")
        ) {
          extractedFileName = "Current file";
        }

        setFileName(extractedFileName);
        console.log(
          "EditAssignmentModal: Extracted filename",
          extractedFileName
        );

        // Extract path from URL for deletion
        // URL structure: .../public/assignments/assignments/courseId/timestamp-filename.ext
        // Storage path format (for deleteFile): courseId/timestamp-filename.ext (path within bucket)
        // The deleteFile function takes (fileName, bucket), so fileName should be the path within bucket
        const publicIndex = assignment.attachment_url.indexOf("/public/");
        if (publicIndex !== -1) {
          const pathAfterPublic = assignment.attachment_url.substring(
            publicIndex + "/public/".length
          );
          // pathAfterPublic = "assignments/assignments/courseId/timestamp-filename.ext"
          const pathParts = pathAfterPublic.split("/");
          if (pathParts.length >= 4) {
            // pathParts[0] = "assignments" (bucket name, first occurrence)
            // pathParts[1] = "assignments" (bucket name, second occurrence in URL)
            // pathParts[2] = courseId
            // pathParts[3+] = timestamp-filename.ext (may have query params)
            const filenamePart = pathParts.slice(3).join("/");
            const cleanFilename = filenamePart.split("?")[0];
            // Storage path is: courseId/timestamp-filename.ext
            const storagePath = `${pathParts[2]}/${cleanFilename}`;
            setFilePath(storagePath);
            console.log(
              "EditAssignmentModal: Extracted storage path",
              storagePath
            );
          }
        } else {
          // Fallback: try to extract using regex
          // Match: assignments/assignments/courseId/timestamp-filename.ext
          const pathMatch = assignment.attachment_url.match(
            /assignments\/assignments\/([^\/]+)\/(.+?)(\?|$)/
          );
          if (pathMatch && pathMatch[1] && pathMatch[2]) {
            // Storage path is: courseId/timestamp-filename.ext
            const storagePath = `${pathMatch[1]}/${pathMatch[2]}`;
            setFilePath(storagePath);
            console.log(
              "EditAssignmentModal: Extracted storage path (fallback)",
              storagePath
            );
          }
        }
        console.log(
          "EditAssignmentModal: Final state - fileName:",
          extractedFileName,
          "fileUrl:",
          assignment.attachment_url
        );
      } else {
        console.log("EditAssignmentModal: No attachment_url found");
        setFileUrl(null);
        setFileName(null);
        setFilePath(null);
        setValue("attachment_url", null);
      }
      setUploadError(null);
    }
  }, [assignment, isOpen, reset, setValue]);

  async function uploadSupportingFile(file: File) {
    if (!courseId) return;

    if (file.size > MAX_FILE_SIZE) {
      setUploadError("File must be 5MB or less");
      return;
    }

    if (!isAllowedFile(file)) {
      setUploadError("Unsupported file type");
      return;
    }

    setUploadError(null);
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("courseId", courseId);

      const response = await axios.post("/api/storage/assignments", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      setValue("attachment_url", response.data.url);
      setFileName(file.name);
      setFileUrl(response.data.url);
      setFilePath(response.data.path);
    } catch (error: any) {
      console.error("Upload error:", error);
      setUploadError(
        error.response?.data?.error || error.message || "Failed to upload file"
      );
      setValue("attachment_url", null);
      setFileName(null);
      setFileUrl(null);
      setFilePath(null);
    } finally {
      setUploading(false);
    }
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      void uploadSupportingFile(file);
    }
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragOver(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void uploadSupportingFile(file);
    }
  }

  function handleDragOver(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (!dragOver) setDragOver(true);
  }

  function handleDragLeave(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragOver(false);
  }

  async function clearFile(
    options: { deleteRemote?: boolean } = {}
  ): Promise<boolean> {
    const { deleteRemote = false } = options;
    const currentPath = filePath;

    if (deleteRemote && currentPath) {
      setRemovingFile(true);
      try {
        await axios.delete("/api/storage/assignments", {
          data: { path: currentPath },
        });
      } catch (error: any) {
        console.error("Error deleting file:", error);
        setUploadError(
          error.response?.data?.error ||
            error.message ||
            "Failed to delete file"
        );
        setRemovingFile(false);
        return false;
      }
      setRemovingFile(false);
    }

    setFileName(null);
    setFileUrl(null);
    setFilePath(null);
    setUploadError(null);
    setValue("attachment_url", null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    return true;
  }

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
          attachmentUrl: fileUrl || null,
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
    if (!isSubmitting && !uploading && !removingFile) {
      // Don't delete file on close for edit modal
      reset();
      setDragOver(false);
      onClose();
    }
  }

  const disableClose = uploading || isSubmitting || removingFile;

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
            <div
              className={`${styles.uploadBox} ${
                dragOver ? styles.uploadDragging : ""
              }`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <p className={styles.uploadTitle}>
                Upload supporting file (optional)
              </p>
              <p className={styles.uploadHint}>
                PDF, DOCX, Images, ZIP/RAR up to 5MB
              </p>
              <button
                type="button"
                className={styles.uploadButton}
                onClick={() => fileInputRef.current?.click()}
                disabled={isSubmitting || uploading}
              >
                {uploading ? "Uploading..." : "Select file"}
              </button>
              <input
                type="file"
                hidden
                ref={fileInputRef}
                onChange={handleFileChange}
                accept=".pdf,.doc,.docx,.zip,.rar,image/*"
              />

              {fileName && (
                <div className={styles.fileRow}>
                  <span className={styles.fileName}>{fileName}</span>
                  <button
                    type="button"
                    className={styles.removeButton}
                    onClick={() => void clearFile({ deleteRemote: true })}
                    disabled={isSubmitting || removingFile}
                  >
                    Remove
                  </button>
                </div>
              )}

              {uploadError && (
                <span className={styles.errorText}>{uploadError}</span>
              )}
            </div>
          </div>
        </div>

        <div className={styles.formActions}>
          <button
            type="submit"
            className={styles.button}
            disabled={isSubmitting || uploading || removingFile}
          >
            {isSubmitting ? "Saving..." : "Save Changes"}
          </button>
          <button
            type="button"
            className={styles.buttonOutline}
            onClick={handleClose}
            disabled={isSubmitting || uploading || removingFile}
          >
            Cancel
          </button>
        </div>
      </form>
    </BaseModal>
  );
}
