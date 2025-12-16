"use client";

import React, { useRef, useState, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { BaseModal } from "@/components/modals";
import {
  FileUploadField,
  type FileUploadHandle,
} from "@/components/ui/FileUploadField";
import axios from "axios";
import styles from "./CreateModuleModal.module.css";
import {
  editModuleSchema,
  type EditModuleSchema,
} from "@/schema/instructor/module";
import type { CourseModule, ModuleType, CircuitTemplate } from "@/types";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

export interface EditModuleModalProps {
  isOpen: boolean;
  onClose: () => void;
  module: CourseModule | null;
  courseId: string;
  instructorId?: string;
  templates?: CircuitTemplate[];
  onSuccess?: () => void;
}

const MAX_FILE_SIZE_BYTES = 500 * 1024 * 1024; // 500MB for video files
const ACCEPTED_MIME_TYPE_PREFIXES = ["video/"];

export function EditModuleModal({
  isOpen,
  onClose,
  module,
  courseId,
  instructorId = "",
  templates = [],
  onSuccess,
}: EditModuleModalProps) {
  const [fileUploadBusy, setFileUploadBusy] = useState(false);
  const fileUploadRef = useRef<FileUploadHandle>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    setValue,
    control,
    setError,
    watch,
  } = useForm<EditModuleSchema>({
    resolver: yupResolver(editModuleSchema) as any,
    mode: "onSubmit",
  });

  const moduleType = watch("type") as ModuleType | undefined;

  // Populate form when module changes - properly load all existing data
  useEffect(() => {
    if (module && isOpen) {
      reset({
        title: module.title,
        type: module.type,
        status: module.status,
        content: module.content || null,
        attachment_url: module.attachment_url || null,
        starts_at: module.starts_at || null,
        ends_at: module.ends_at || null,
        template_id: module.template_id || null, // Load existing template if present
        multiple_choice_count: 0,
        true_false_count: 0,
        short_answer_count: 0,
      });
    }
  }, [module, isOpen, reset]);

  const templateOptions = [...templates].sort((a, b) =>
    a.name.localeCompare(b.name)
  );

  async function onSubmit(data: EditModuleSchema) {
    if (!module || !instructorId) return;

    try {
      const startsAtISO = data.starts_at
        ? new Date(data.starts_at).toISOString()
        : null;
      const endsAtISO = data.ends_at
        ? new Date(data.ends_at).toISOString()
        : null;

      // Call PUT API with all module data including instructorId
      const response = await axios.put(
        `/api/instructor/courses/${courseId}/modules/${module.id}`,
        {
          title: data.title.trim(),
          type: data.type,
          status: data.status,
          content: data.content?.trim() || null,
          attachmentUrl: data.attachment_url || null,
          startsAt: startsAtISO,
          endsAt: endsAtISO,
          templateId: data.template_id || null,
          instructorId,
        }
      );

      if (response.status === 200) {
        await fileUploadRef.current?.clear();
        if (onSuccess) onSuccess();
        onClose();
      }
    } catch (err: any) {
      console.error("Error updating module:", err);
      const errorMessage =
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Failed to update module. Please try again.";
      setError("root", { message: errorMessage });
    }
  }

  function handleClose() {
    if (!isSubmitting && !fileUploadBusy) {
      void fileUploadRef.current?.clear({ deleteRemote: true });
      reset();
      onClose();
    }
  }

  const disableClose = fileUploadBusy || isSubmitting;

  if (!module) return null;

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={handleClose}
      title="Edit Module"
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
                placeholder="e.g. Introduction to Circuits"
                disabled={isSubmitting}
              />
              {errors.title && (
                <span className={styles.errorText}>{errors.title.message}</span>
              )}
            </div>

            <div className={styles.formField}>
              <label htmlFor="type" className={styles.label}>
                Module Type <span className={styles.required}>*</span>
              </label>
              <select
                id="type"
                {...register("type")}
                className={styles.select}
                disabled={isSubmitting}
              >
                <option value="Lecture">Lecture</option>
                <option value="Slides">Slides</option>
                <option value="Lab">Lab</option>
                <option value="Quiz">Quiz</option>
                <option value="Assignment">Assignment</option>
              </select>
              {errors.type && (
                <span className={styles.errorText}>{errors.type.message}</span>
              )}
            </div>
          </div>

          <div className={styles.formRow}>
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
                <option value="Draft">Draft</option>
                <option value="Published">Published</option>
              </select>
            </div>
          </div>

          {/* Lecture-specific fields */}
          {moduleType === "Lecture" && (
            <div className={styles.formField}>
              <label htmlFor="content" className={styles.label}>
                Content
              </label>
              <textarea
                id="content"
                {...register("content")}
                className={styles.textarea}
                placeholder="Add lecture notes or description..."
                rows={4}
                disabled={isSubmitting}
              />
            </div>
          )}

          {/* Lecture video upload - only shown for Lecture type */}
          {moduleType === "Lecture" && (
            <div className={styles.formField}>
              <label className={styles.label}>Lecture Video (Optional)</label>
              <FileUploadField
                active={moduleType === "Lecture"}
                ref={fileUploadRef}
                title="Upload lecture video (MP4, WebM, MOV, AVI)"
                hint="Up to 500MB - Will be uploaded to Google Drive"
                accept="video/*"
                uploadEndpoint="/api/storage/modules"
                formData={{
                  courseId,
                  instructorId,
                  moduleType: "Lecture",
                }}
                initialUrl={module?.attachment_url || null}
                disabled={isSubmitting}
                maxFileSizeBytes={MAX_FILE_SIZE_BYTES}
                maxFileSizeErrorMessage="File must be 500MB or less"
                acceptedMimeTypePrefixes={ACCEPTED_MIME_TYPE_PREFIXES}
                unsupportedFileTypeErrorMessage="Unsupported file type. Please upload a video file (MP4, WebM, MOV, AVI, etc.)"
                selectButtonText="Select video file"
                hasFileButtonText="Replace video"
                uploadingButtonText="Uploading to Google Drive..."
                showCurrentFileHint
                currentFileHintPrefix="Current file:"
                currentFileFallbackName="Uploaded video"
                onUrlChange={(url) => setValue("attachment_url", url)}
                onBusyChange={setFileUploadBusy}
              />
            </div>
          )}

          {/* Slides file upload - only shown for Slides type */}
          {moduleType === "Slides" && (
            <div className={styles.formField}>
              <label className={styles.label}>Slides File (Optional)</label>
              <FileUploadField
                active={moduleType === "Slides"}
                ref={fileUploadRef}
                title="Upload slides file (PDF, PPTX)"
                hint="Up to 40MB"
                accept=".pdf,.ppt,.pptx"
                uploadEndpoint="/api/storage/modules"
                formData={{
                  courseId,
                  instructorId,
                  moduleType: "Slides",
                }}
                initialUrl={module?.attachment_url || null}
                disabled={isSubmitting}
                maxFileSizeBytes={40 * 1024 * 1024}
                maxFileSizeErrorMessage="File must be 40MB or less"
                acceptedMimeTypePrefixes={[
                  "application/pdf",
                  "application/vnd.ms-powerpoint",
                  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
                ]}
                unsupportedFileTypeErrorMessage="Unsupported file type. Please upload a PDF or PPTX file."
                selectButtonText="Select slides file"
                hasFileButtonText="Replace slides"
                uploadingButtonText="Uploading slides..."
                showCurrentFileHint
                currentFileHintPrefix="Current file:"
                currentFileFallbackName="Uploaded slides"
                onUrlChange={(url) => setValue("attachment_url", url)}
                onBusyChange={setFileUploadBusy}
              />
            </div>
          )}

          {/* Quiz-specific fields */}
          {moduleType === "Quiz" && (
            <>
              <div className={styles.formField}>
                <label htmlFor="content" className={styles.label}>
                  Description
                </label>
                <textarea
                  id="content"
                  {...register("content")}
                  className={styles.textarea}
                  placeholder="Add quiz description..."
                  rows={3}
                  disabled={isSubmitting}
                />
              </div>

              <div className={styles.formRow}>
                <div className={styles.formField}>
                  <label htmlFor="starts_at" className={styles.label}>
                    Start Date & Time
                  </label>
                  <Controller
                    control={control}
                    name="starts_at"
                    render={({ field }) => (
                      <DatePicker
                        selected={field.value ? new Date(field.value) : null}
                        onChange={(date) => {
                          if (!date) return field.onChange(null);
                          field.onChange(date.toISOString());
                        }}
                        showTimeSelect
                        timeIntervals={15}
                        dateFormat="yyyy-MM-dd HH:mm"
                        className={styles.input}
                        disabled={isSubmitting}
                        placeholderText="Select start date"
                      />
                    )}
                  />
                </div>

                <div className={styles.formField}>
                  <label htmlFor="ends_at" className={styles.label}>
                    End Date & Time
                  </label>
                  <Controller
                    control={control}
                    name="ends_at"
                    render={({ field }) => (
                      <DatePicker
                        selected={field.value ? new Date(field.value) : null}
                        onChange={(date) => {
                          if (!date) return field.onChange(null);
                          field.onChange(date.toISOString());
                        }}
                        showTimeSelect
                        timeIntervals={15}
                        dateFormat="yyyy-MM-dd HH:mm"
                        className={styles.input}
                        disabled={isSubmitting}
                        placeholderText="Select end date"
                      />
                    )}
                  />
                </div>
              </div>
            </>
          )}

          {/* Lab-specific fields */}
          {moduleType === "Lab" && (
            <>
              <div className={styles.formField}>
                <label htmlFor="content" className={styles.label}>
                  Description
                </label>
                <textarea
                  id="content"
                  {...register("content")}
                  className={styles.textarea}
                  placeholder="Add lab description..."
                  rows={3}
                  disabled={isSubmitting}
                />
              </div>

              <div className={styles.formField}>
                <label htmlFor="template_id" className={styles.label}>
                  Circuit Template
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
                {templateOptions.length === 0 && (
                  <p className={styles.helperText}>
                    No circuit templates available for this course
                  </p>
                )}
              </div>
            </>
          )}

          {/* Assignment type - read-only info */}
          {moduleType === "Assignment" && (
            <div className={styles.infoBox}>
              <p className={styles.infoText}>
                Assignment modules are managed through the Assignments section.
              </p>
            </div>
          )}
        </div>

        <div className={styles.formActions}>
          <button
            type="submit"
            className={styles.button}
            disabled={isSubmitting || fileUploadBusy}
          >
            {isSubmitting ? "Updating..." : "Update Module"}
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
