"use client";

import React, { useRef, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { useRouter } from "next/navigation";
import { yupResolver } from "@hookform/resolvers/yup";
import { BaseModal } from "@/components/modals";
import {
  FileUploadField,
  type FileUploadHandle,
} from "@/components/ui/FileUploadField";
import axios from "axios";
import styles from "./CreateModuleModal.module.css";
import {
  createModuleSchema,
  type CreateModuleSchema,
} from "@/schema/instructor/module";
import type { ModuleType, CircuitTemplate } from "@/types";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { CreateAssignmentModal } from "../assignment/CreateAssignmentModal";

export interface CreateModuleModalProps {
  isOpen: boolean;
  onClose: () => void;
  courseId: string;
  instructorId?: string;
  templates?: CircuitTemplate[];
  onSuccess?: () => void;
}

const MAX_FILE_SIZE_BYTES = 500 * 1024 * 1024; // 500MB for video files
const ACCEPTED_MIME_TYPE_PREFIXES = ["video/"];

export function CreateModuleModal({
  isOpen,
  onClose,
  courseId,
  instructorId = "",
  templates = [],
  onSuccess,
}: CreateModuleModalProps) {
  const router = useRouter();
  const [moduleType, setModuleType] = useState<ModuleType | "">("");
  const [fileUploadBusy, setFileUploadBusy] = useState(false);
  const [showAssignmentModal, setShowAssignmentModal] = useState(false);
  const fileUploadRef = useRef<FileUploadHandle>(null);

  // Save original title and type values when switching to Assignment
  // This allows us to restore them if user switches back to another module type
  const [savedTitle, setSavedTitle] = useState<string>("");
  const [savedType, setSavedType] = useState<ModuleType | "">("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    setValue,
    control,
    setError,
    watch,
  } = useForm<CreateModuleSchema>({
    resolver: yupResolver(createModuleSchema) as any,
    mode: "onSubmit",
    defaultValues: {
      status: "Draft",
      attachment_url: null,
      starts_at: null,
      ends_at: null,
      template_id: null,
      multiple_choice_count: 0,
      true_false_count: 0,
      short_answer_count: 0,
    },
  });

  const watchedType = watch("type") as ModuleType | undefined;
  const watchedTitle = watch("title") as string | undefined;

  // Handle module type changes: save/restore title and type values for Assignment mode
  React.useEffect(() => {
    if (watchedType) {
      // When switching TO Assignment: save current title and type, then set placeholder values
      if (watchedType === "Assignment" && moduleType !== "Assignment") {
        setSavedTitle(watchedTitle || "");
        setSavedType(watchedType);
        // Set placeholder values that won't be used by the assignment modal
        setValue("title", "Assignment");
      }
      // When switching FROM Assignment to another type: restore saved values
      else if (watchedType !== "Assignment" && moduleType === "Assignment") {
        setValue("title", savedTitle);
      }
      setModuleType(watchedType);
    }
  }, [watchedType, moduleType, watchedTitle, setValue, savedTitle]);

  const templateOptions = [...templates].sort((a, b) =>
    a.name.localeCompare(b.name)
  );

  async function onSubmit(data: CreateModuleSchema) {
    try {
      // Handle Assignment type - open assignment modal instead
      if (data.type === "Assignment") {
        void fileUploadRef.current?.clear({ deleteRemote: true });
        setShowAssignmentModal(true);
        return;
      }

      // Handle Quiz type - redirect to quiz generator
      if (data.type === "Quiz") {
        if (!data.starts_at || !data.ends_at) {
          setError("root", {
            message: "Quiz start and end dates are required.",
          });
          return;
        }

        const params = new URLSearchParams();
        params.set("courseId", courseId);
        params.set("multiple_choice", String(data.multiple_choice_count || 0));
        params.set("true_false", String(data.true_false_count || 0));
        params.set("short_answer", String(data.short_answer_count || 0));
        params.set("title", data.title.trim());
        params.set("status", data.status);
        params.set("starts_at", data.starts_at);
        params.set("ends_at", data.ends_at);
        router.push(
          `/instructor/courses/${courseId}/quiz/create?${params.toString()}`
        );
        onClose();
        return;
      }

      // For Quiz
      const startsAtISO = data.starts_at
        ? new Date(data.starts_at).toISOString()
        : null;
      const endsAtISO = data.ends_at
        ? new Date(data.ends_at).toISOString()
        : null;

      if (!instructorId) {
        setError("root", { message: "Instructor session not found." });
        return;
      }

      const response = await axios.post(
        `/api/instructor/courses/${courseId}/modules`,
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

      if (response.status === 201) {
        reset();
        await fileUploadRef.current?.clear();
        if (onSuccess) onSuccess();
        onClose();
      }
    } catch (err: any) {
      console.error("Error creating module:", err);
      const errorMessage =
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Failed to create module. Please try again.";
      setError("root", { message: errorMessage });
    }
  }

  function handleClose() {
    if (!isSubmitting && !fileUploadBusy) {
      void fileUploadRef.current?.clear({ deleteRemote: true });
      reset();
      setModuleType("");
      onClose();
    }
  }

  const disableClose = fileUploadBusy || isSubmitting;

  return (
    <>
      <BaseModal
        isOpen={isOpen && !showAssignmentModal}
        onClose={handleClose}
        title="Create New Module"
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
            {/* 
              Assignment type is special: it opens its own modal instead of creating a module here.
              We hide title and status fields, but keep type visible so user can switch back.
              We set a placeholder title value to pass validation.
            */}
            <div className={styles.formRow}>
              {/* Title field - hidden for Assignment type */}
              <div
                className={styles.formField}
                style={{
                  display: moduleType === "Assignment" ? "none" : "block",
                }}
              >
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
                  <span className={styles.errorText}>
                    {errors.title.message}
                  </span>
                )}
              </div>

              {/* Module Type field - ALWAYS visible so user can switch between types */}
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
                  <option value="">Select type</option>
                  <option value="Lecture">Lecture</option>
                  <option value="Lab">Lab</option>
                  <option value="Quiz">Quiz</option>
                  <option value="Assignment">Assignment</option>
                  <option value="Slides">Slides</option>
                </select>
                {errors.type && (
                  <span className={styles.errorText}>
                    {errors.type.message}
                  </span>
                )}
              </div>
            </div>

            {/* Status field - hidden for Assignment type */}
            <div
              className={styles.formRow}
              style={{
                display: moduleType === "Assignment" ? "none" : "block",
              }}
            >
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
                  disabled={isSubmitting}
                  maxFileSizeBytes={MAX_FILE_SIZE_BYTES}
                  maxFileSizeErrorMessage="File must be 500MB or less"
                  acceptedMimeTypePrefixes={ACCEPTED_MIME_TYPE_PREFIXES}
                  unsupportedFileTypeErrorMessage="Unsupported file type. Please upload a video file (MP4, WebM, MOV, AVI, etc.)"
                  uploadErrorFallback="Failed to upload file to Google Drive"
                  deleteErrorFallback="Failed to delete file from Google Drive"
                  selectButtonText="Select video file"
                  uploadingButtonText="Uploading to Google Drive..."
                  onUrlChange={(url) => setValue("attachment_url", url)}
                  onBusyChange={setFileUploadBusy}
                />
              </div>
            )}

            {/*Slide file upload - only for Slides type*/}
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
                  disabled={isSubmitting}
                  maxFileSizeBytes={40 * 1024 * 1024} // 40MB
                  maxFileSizeErrorMessage="File must be 40MB or less"
                  acceptedMimeTypePrefixes={[
                    "application/pdf",
                    "application/vnd.ms-powerpoint",
                    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
                  ]}
                  unsupportedFileTypeErrorMessage="Unsupported file type. Please upload a PDF or PPTX file."
                  uploadErrorFallback="Failed to upload slides file"
                  deleteErrorFallback="Failed to delete slides file"
                  selectButtonText="Select slides file"
                  uploadingButtonText="Uploading slides file..."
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

                <div className={styles.quizQuestionsSection}>
                  <label className={styles.label}>Number of Questions</label>
                  <p className={styles.helperText}>
                    Specify how many questions of each type you want to create
                  </p>
                  <div className={styles.quizQuestionsGrid}>
                    <div className={styles.formField}>
                      <label
                        htmlFor="multiple_choice_count"
                        className={styles.label}
                      >
                        Multiple Choice
                      </label>
                      <input
                        id="multiple_choice_count"
                        type="number"
                        min={0}
                        {...register("multiple_choice_count")}
                        className={styles.input}
                        disabled={isSubmitting}
                      />
                    </div>

                    <div className={styles.formField}>
                      <label
                        htmlFor="true_false_count"
                        className={styles.label}
                      >
                        True/False
                      </label>
                      <input
                        id="true_false_count"
                        type="number"
                        min={0}
                        {...register("true_false_count")}
                        className={styles.input}
                        disabled={isSubmitting}
                      />
                    </div>

                    <div className={styles.formField}>
                      <label
                        htmlFor="short_answer_count"
                        className={styles.label}
                      >
                        Short Answer
                      </label>
                      <input
                        id="short_answer_count"
                        type="number"
                        min={0}
                        {...register("short_answer_count")}
                        className={styles.input}
                        disabled={isSubmitting}
                      />
                    </div>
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

            {/* Assignment type - just show info */}
            {moduleType === "Assignment" && (
              <div className={styles.infoBox}>
                <p className={styles.infoText}>
                  Click "Create Module" to open the assignment creation modal.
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
              {isSubmitting ? "Creating..." : "Create Module"}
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

      {/* Assignment Modal - shown when Assignment type is selected */}
      {showAssignmentModal && (
        <CreateAssignmentModal
          isOpen={showAssignmentModal}
          onClose={() => {
            setShowAssignmentModal(false);
            handleClose();
          }}
          courseId={courseId}
          instructorId={instructorId}
          templates={templates}
          onSuccess={() => {
            if (onSuccess) onSuccess();
            setShowAssignmentModal(false);
            handleClose();
          }}
        />
      )}
    </>
  );
}
