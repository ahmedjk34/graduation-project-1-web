"use client";

import Link from "next/link";
import axios from "axios";
import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { FileUploadField } from "@/components/ui/FileUploadField";
import { useAuth } from "@/context/AuthContext";
import styles from "@/styles/student-assignment-detail.module.css";
import type { Submission, SubmissionStatus } from "@/types";
import type {
  StudentAssignment,
  StudentAssignmentDetailData,
} from "@/types/serviceTypes";
import {
  formatDate,
  formatTimeAgo,
  parseDate,
  deriveFileNameFromUrl,
  formatRelativeTime,
} from "@/utils/generalUtils";
import {
  formatAssignmentGrade,
  formatLateDuration,
  formatCourseName,
} from "@/utils/uiUtils";
import {
  LuArrowLeft,
  LuBadgeAlert,
  LuExternalLink,
  LuFileText,
  LuHistory,
  LuSave,
  LuSend,
} from "react-icons/lu";
import { getAssignmentStatusLabel } from "@/utils/studentStatusHelpers";

const MAX_SUBMISSION_SIZE_BYTES = 50 * 1024 * 1024;
const ACCEPTED_MIME_TYPE_PREFIXES = ["image/"];
const ACCEPTED_MIME_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/zip",
  "application/x-rar-compressed",
  "application/vnd.rar",
];

function resolveSubmissionStatus(
  assignment: StudentAssignment | null
): SubmissionStatus {
  return assignment?.submission_status ?? "not_started";
}

function getStatusClass(status: SubmissionStatus, isOverdue: boolean) {
  if (isOverdue && status !== "submitted" && status !== "graded") {
    return styles.statusOverdue;
  }
  switch (status) {
    case "in_progress":
      return styles.statusInProgress;
    case "submitted":
      return styles.statusSubmitted;
    case "graded":
      return styles.statusGraded;
    default:
      return styles.statusNotStarted;
  }
}

function getAssignmentMeta(
  assignment: StudentAssignment | null,
  submissionStatus: SubmissionStatus
) {
  if (!assignment) {
    return {
      dueLabel: "No due date",
      statusLabel: "Not started",
      statusClass: styles.statusNotStarted,
      timeLabel: "Self-paced",
      isOverdue: false,
      isDueSoon: false,
      isCompleted: false,
      gradeLabel: "—",
      lateLabel: null,
      draftLabel: null,
    };
  }

  const now = new Date();
  const dueDate = parseDate(assignment.due_date);
  const timeMeta = dueDate ? formatRelativeTime(dueDate, now) : null;
  const isCompleted =
    submissionStatus === "submitted" || submissionStatus === "graded";
  const isOverdue = Boolean(timeMeta?.isOverdue && !isCompleted);
  const isDueSoon = Boolean(timeMeta?.isDueSoon && !isCompleted);

  const timeLabel = dueDate
    ? timeMeta?.isOverdue
      ? `Overdue by ${timeMeta.label}`
      : `Due in ${timeMeta?.label ?? ""}`
    : "Self-paced";

  const gradeLabel = formatAssignmentGrade(
    assignment.submission_grade,
    assignment.max_points
  );

  const submittedAt = assignment.submission_submitted_at ?? null;
  const lateLabel =
    dueDate && submittedAt
      ? formatLateDuration(dueDate, submittedAt) || null
      : null;

  const draftLabel =
    submissionStatus === "in_progress"
      ? `Last saved ${formatTimeAgo(assignment.submission_updated_at)}`
      : null;

  return {
    dueLabel: assignment.due_date
      ? formatDate(assignment.due_date)
      : "No due date",
    statusLabel: getAssignmentStatusLabel(submissionStatus, isOverdue),
    statusClass: getStatusClass(submissionStatus, isOverdue),
    timeLabel: isCompleted ? "Completed" : timeLabel,
    isOverdue,
    isDueSoon,
    isCompleted,
    gradeLabel,
    lateLabel,
    draftLabel,
  };
}

function getHistoryItems(assignment: StudentAssignment | null) {
  if (!assignment) return [];
  return [
    {
      label: "Started",
      value: assignment.submission_created_at
        ? formatDate(assignment.submission_created_at)
        : "—",
    },
    {
      label: "Last saved",
      value: assignment.submission_updated_at
        ? formatTimeAgo(assignment.submission_updated_at)
        : "—",
    },
    {
      label: "Submitted",
      value: assignment.submission_submitted_at
        ? formatDate(assignment.submission_submitted_at)
        : "—",
    },
    {
      label: "Graded",
      value: assignment.submission_graded_at
        ? formatDate(assignment.submission_graded_at)
        : "—",
    },
    {
      label: "Grade",
      value:
        assignment.submission_grade !== null &&
        assignment.submission_grade !== undefined
          ? formatAssignmentGrade(
              assignment.submission_grade,
              assignment.max_points
            )
          : "—",
    },
  ];
}

export default function StudentAssignmentDetailPage() {
  const params = useParams();
  const courseId = params.courseId as string;
  const assignmentId = params.assignmentId as string;

  const { user } = useAuth();
  const studentId = user?.id ?? null;

  // State
  const [assignmentData, setAssignmentData] =
    useState<StudentAssignmentDetailData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [content, setContent] = useState("");
  const [attachmentUrl, setAttachmentUrl] = useState<string | null>(null);
  const [circuitId, setCircuitId] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFileBusy, setIsFileBusy] = useState(false);

  // Populate form fields from submission data
  const populateFormFields = (
    submissionData: StudentAssignment | Submission | null
  ) => {
    console.log("submissionData", submissionData);
    if (submissionData) {
      const isStudentAssignment = "submission_content" in submissionData;
      setContent(
        isStudentAssignment
          ? submissionData.submission_content ?? ""
          : //@ts-ignore [I KNOW BETTER THAN YOU TYPESCRIPT]
            submissionData.content ?? ""
      );
      setAttachmentUrl(
        isStudentAssignment
          ? submissionData.submission_attachment_url ?? null
          : submissionData.attachment_url ?? null
      );
      setCircuitId(
        isStudentAssignment
          ? submissionData.submission_circuit_id ?? ""
          : //@ts-ignore
            submissionData.circuit_id ?? ""
      );
    }
  };

  // Fetch assignment data
  const fetchAssignment = useCallback(async () => {
    if (!studentId || !courseId || !assignmentId) return;

    try {
      setIsLoading(true);
      setErrorMessage(null);
      const response = await axios.get<StudentAssignmentDetailData>(
        `/api/student/courses/${courseId}/assignments/${assignmentId}`,
        { params: { studentId } }
      );
      setAssignmentData(response.data);
      populateFormFields(response.data?.assignment ?? null);
    } catch (error) {
      console.error("Error fetching assignment detail:", error);
      setErrorMessage("Failed to load assignment.");
    } finally {
      setIsLoading(false);
    }
  }, [studentId, courseId, assignmentId]);

  // Initial load
  useEffect(() => {
    if (studentId && courseId && assignmentId) {
      fetchAssignment();
    }
  }, [studentId, courseId, assignmentId, fetchAssignment]); //for some reason, on refresh doesn't fetch data unless I do this, which i swear is not how it's supposed to work, TO-DO: REFACTOR THIS

  // Derived data
  const assignment = assignmentData?.assignment ?? null;
  const course = assignmentData?.course ?? null;
  const submissionStatus = resolveSubmissionStatus(assignment);
  const assignmentMeta = getAssignmentMeta(assignment, submissionStatus);
  const historyItems = getHistoryItems(assignment);
  const formattedCourseName = course
    ? formatCourseName(course.code, course.name)
    : "Course";

  // Submission locking logic - use assignmentMeta.isOverdue
  const submissionLocked =
    submissionStatus === "graded" ||
    (assignmentMeta.isOverdue && submissionStatus === "submitted");
  const canEdit = Boolean(studentId) && !submissionLocked;
  const isBusy = isSaving || isSubmitting || isFileBusy;

  const getLockReason = () => {
    if (submissionStatus === "graded") {
      return "This assignment has been graded and cannot be edited.";
    }
    if (assignmentMeta.isOverdue && submissionStatus === "submitted") {
      return "This late submission has been locked and cannot be edited.";
    }
    return "Submission is locked.";
  };

  // Handle submission update (draft or submit)
  const handleSubmissionUpdate = async (action: "draft" | "submit") => {
    if (!assignment || !studentId) {
      console.warn("Cannot update submission: missing assignment or studentId");
      return;
    }

    setActionError(null);
    setActionMessage(null);

    if (action === "draft") {
      setIsSaving(true);
    } else {
      setIsSubmitting(true);
    }

    try {
      const response = await axios.put<{ submission: Submission }>(
        `/api/student/courses/${courseId}/assignments/${assignmentId}`,
        {
          studentId,
          content,
          attachmentUrl,
          circuitId: circuitId.trim() || null,
          action,
        }
      );

      // Show success message on the UI
      setActionMessage(
        action === "draft" ? "Draft saved." : "Submission sent."
      );

      populateFormFields(response.data.submission);

      // Only update the submission data, not the whole object
      setAssignmentData((prevData) => {
        if (!prevData?.assignment) return prevData;
        return {
          ...prevData,
          assignment: {
            ...prevData.assignment,
            submission_content: response.data.submission.content ?? null,
            submission_attachment_url:
              response.data.submission.attachment_url ?? null,
            submission_circuit_id: response.data.submission.circuit_id ?? null,
            submission_status: response.data.submission.status,
            submission_submitted_at: response.data.submission.submitted_at,
            submission_updated_at: response.data.submission.updated_at,
            submission_graded_at: response.data.submission.graded_at,
            submission_grade: response.data.submission.grade,
            submission_feedback: response.data.submission.feedback,
          },
        };
      });
    } catch (error) {
      console.error("Error updating submission:", error);
      setActionError("Failed to update submission.");
    } finally {
      setIsSaving(false);
      setIsSubmitting(false);
    }
  };

  //temp till I actually handle errors in fetching
  if (!assignment) return null;

  return (
    <div className={styles.page}>
      <Header />

      <main className={styles.main}>
        <div className={styles.container}>
          <nav className={styles.breadcrumb}>
            <Link href="/student/courses" className={styles.breadcrumbLink}>
              <LuArrowLeft size={14} /> Courses
            </Link>
            <span className={styles.breadcrumbSeparator}>/</span>
            <Link
              href={`/student/courses/${courseId}`}
              className={styles.breadcrumbLink}
            >
              {course?.code ?? "Course"}
            </Link>
            <span className={styles.breadcrumbSeparator}>/</span>
            <Link
              href={`/student/courses/${courseId}/assignments`}
              className={styles.breadcrumbLink}
            >
              Assignments
            </Link>
            <span className={styles.breadcrumbSeparator}>/</span>
            <span className={styles.breadcrumbCurrent}>{assignment.title}</span>
          </nav>

          <section className={styles.header}>
            <div className={styles.headerMain}>
              <div className={styles.badges}>
                <span className={styles.codeBadge}>
                  {course?.code ?? "COURSE"}
                </span>
                <span
                  className={`${styles.statusBadge} ${assignmentMeta.statusClass}`}
                >
                  {assignmentMeta.statusLabel}
                </span>
              </div>
              <h1 className={styles.title}>{assignment.title}</h1>
              <p className={styles.subtitle}>
                Work on your submission for {formattedCourseName} and keep track
                of every milestone.
              </p>
            </div>
            <div className={styles.headerStats}>
              <div className={styles.statCard}>
                <span className={styles.statLabel}>Due</span>
                <span className={styles.statValue}>
                  {assignmentMeta.dueLabel}
                </span>
                <span className={styles.statSub}>
                  {assignmentMeta.timeLabel}
                </span>
              </div>
              <div className={styles.statCard}>
                <span className={styles.statLabel}>Points</span>
                <span className={styles.statValue}>
                  {assignment.max_points ?? 0}
                </span>
                <span className={styles.statSub}>Max score</span>
              </div>
              <div className={styles.statCard}>
                <span className={styles.statLabel}>Grade</span>
                <span className={styles.statValue}>
                  {assignmentMeta.gradeLabel}
                </span>
                <span className={styles.statSub}>Latest status</span>
              </div>
            </div>
          </section>

          {assignmentMeta.isDueSoon && (
            <div className={styles.bannerWarning}>
              <LuBadgeAlert size={18} />
              Due soon: {assignmentMeta.timeLabel}. Save your draft early.
            </div>
          )}

          {assignmentMeta.isOverdue && (
            <div className={styles.bannerOverdue}>
              <LuBadgeAlert size={18} />
              Overdue. You can still submit late to keep progress.
            </div>
          )}

          {assignmentMeta.lateLabel && (
            <div className={styles.bannerLate}>
              <LuBadgeAlert size={18} /> Submitted {assignmentMeta.lateLabel}
            </div>
          )}

          {errorMessage && (
            <div className={styles.errorState}>{errorMessage}</div>
          )}

          <div className={styles.grid}>
            <section className={styles.detailColumn}>
              <div className={styles.card}>
                <h2 className={styles.sectionTitle}>Description</h2>
                <p className={styles.bodyText}>
                  {assignment.description || "No description provided."}
                </p>
              </div>

              <div className={styles.card}>
                <h2 className={styles.sectionTitle}>Instructions</h2>
                <p className={styles.bodyText}>
                  {assignment.instructions || "No instructions provided."}
                </p>
              </div>

              <div className={styles.card}>
                <h2 className={styles.sectionTitle}>Attached Files</h2>
                {assignment.attachment_url ? (
                  <div className={styles.attachmentRow}>
                    <div className={styles.attachmentIcon}>
                      <LuFileText size={18} />
                    </div>
                    <div className={styles.attachmentInfo}>
                      <span className={styles.attachmentName}>
                        {deriveFileNameFromUrl(assignment.attachment_url)}
                      </span>
                      <span className={styles.attachmentHint}>
                        Instructor file
                      </span>
                    </div>
                    <a
                      href={assignment.attachment_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.attachmentLink}
                    >
                      <LuExternalLink size={16} />
                    </a>
                  </div>
                ) : (
                  <p className={styles.bodyMuted}>
                    No supporting files provided.
                  </p>
                )}
              </div>
            </section>

            <section className={styles.submissionColumn}>
              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <h2 className={styles.sectionTitle}>Submission Workspace</h2>
                  {assignmentMeta.draftLabel && (
                    <span className={styles.draftLabel}>
                      {assignmentMeta.draftLabel}
                    </span>
                  )}
                </div>

                <label className={styles.fieldLabel}>Submission Notes</label>
                <textarea
                  className={styles.textarea}
                  placeholder="Write your solution, approach, or notes..."
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                  rows={6}
                  disabled={!canEdit || isBusy}
                />

                <div className={styles.uploadField}>
                  <FileUploadField
                    title="Upload submission file"
                    hint="PDF, DOCX, PPTX, Images, ZIP/RAR up to 50MB"
                    accept=".pdf,.doc,.docx,.ppt,.pptx,.zip,.rar,image/*"
                    uploadEndpoint="/api/storage/submissions"
                    deleteEndpoint="/api/storage/submissions"
                    storageBucket="submissions"
                    formData={{
                      courseId,
                      assignmentId,
                      studentId: studentId ?? "",
                    }}
                    initialUrl={attachmentUrl}
                    disabled={!canEdit}
                    maxFileSizeBytes={MAX_SUBMISSION_SIZE_BYTES}
                    maxFileSizeErrorMessage="File must be 50MB or less"
                    acceptedMimeTypePrefixes={ACCEPTED_MIME_TYPE_PREFIXES}
                    acceptedMimeTypes={ACCEPTED_MIME_TYPES}
                    unsupportedFileTypeErrorMessage="Unsupported file type"
                    selectButtonText="Select file"
                    uploadingButtonText="Uploading..."
                    onUrlChange={(url) => setAttachmentUrl(url)}
                    onBusyChange={setIsFileBusy}
                    showCurrentFileHint
                    currentFileHintPrefix="Current submission:"
                  />
                </div>

                {assignment.template_id && (
                  <div className={styles.templateCard}>
                    <div>
                      <span className={styles.templateLabel}>
                        Circuit template
                      </span>
                      <p className={styles.templateValue}>
                        Template ID: {assignment.template_id}
                      </p>
                    </div>
                    <a
                      href={`/template/${assignment.template_id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.templateLink}
                    >
                      View template <LuExternalLink size={14} />
                    </a>
                  </div>
                )}

                <label className={styles.fieldLabel}>Circuit ID</label>
                <input
                  type="text"
                  className={styles.input}
                  placeholder="Paste your circuit ID once saved"
                  value={circuitId}
                  onChange={(event) => setCircuitId(event.target.value)}
                  disabled={!canEdit || isBusy}
                />

                {assignment.submission_circuit_id && (
                  <a
                    href={`/circuit/${assignment.submission_circuit_id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.circuitLink}
                  >
                    Open saved circuit <LuExternalLink size={14} />
                  </a>
                )}

                {actionError && (
                  <div className={styles.actionError}>{actionError}</div>
                )}
                {actionMessage && (
                  <div className={styles.actionMessage}>{actionMessage}</div>
                )}

                {submissionLocked && (
                  <div className={styles.lockedNotice}>{getLockReason()}</div>
                )}

                <div className={styles.actionRow}>
                  <button
                    type="button"
                    className={styles.secondaryButton}
                    onClick={() => handleSubmissionUpdate("draft")}
                    disabled={!canEdit || isBusy}
                  >
                    <LuSave size={16} />
                    {isSaving ? "Saving..." : "Save Draft"}
                  </button>
                  <button
                    type="button"
                    className={styles.primaryButton}
                    onClick={() => handleSubmissionUpdate("submit")}
                    disabled={!canEdit || isBusy}
                  >
                    <LuSend size={16} />
                    {isSubmitting
                      ? "Submitting..."
                      : assignmentMeta.isOverdue
                      ? "Submit Late"
                      : "Submit"}
                  </button>
                </div>

                {canEdit && (
                  <div className={styles.requirementNotice}>
                    <strong>Submission Requirements:</strong> You must provide
                    at least one of: written notes, uploaded file, or circuit
                    simulation.
                  </div>
                )}
              </div>

              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <h2 className={styles.sectionTitle}>Submission History</h2>
                  <LuHistory size={16} className={styles.sectionIcon} />
                </div>
                <div className={styles.historyStrip}>
                  {historyItems.map((item) => (
                    <div key={item.label} className={styles.historyItem}>
                      <span className={styles.historyLabel}>{item.label}</span>
                      <span className={styles.historyValue}>{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              {submissionStatus === "graded" && (
                <div className={styles.card}>
                  <div className={styles.cardHeader}>
                    <h2 className={styles.sectionTitle}>Feedback</h2>
                  </div>
                  <div className={styles.feedbackGrid}>
                    <div className={styles.feedbackStat}>
                      <span className={styles.feedbackLabel}>Grade</span>
                      <span className={styles.feedbackValue}>
                        {assignmentMeta.gradeLabel}
                      </span>
                    </div>
                    <div className={styles.feedbackStat}>
                      <span className={styles.feedbackLabel}>Status</span>
                      <span className={styles.feedbackValue}>
                        {assignmentMeta.statusLabel}
                      </span>
                    </div>
                  </div>
                  <p className={styles.feedbackText}>
                    {assignment.submission_feedback ||
                      "No feedback provided yet."}
                  </p>
                </div>
              )}
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
