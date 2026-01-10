"use client";

import Link from "next/link";
import axios from "axios";
import { useEffect, useMemo, useState } from "react";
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
  formatRelativeTime,
  formatTimeAgo,
  parseDate,
} from "@/utils/generalUtils";
import { formatAssignmentGrade, formatLateDuration, formatCourseName } from "@/utils/uiUtils";
import {
  LuArrowLeft,
  LuBadgeAlert,
  LuExternalLink,
  LuFileText,
  LuHistory,
  LuSave,
  LuSend,
} from "react-icons/lu";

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

function getStatusLabel(status: SubmissionStatus, isOverdue: boolean) {
  if (status === "graded") return "Graded";
  if (status === "submitted") return "Submitted";
  if (status === "in_progress") return "Draft saved";
  if (isOverdue) return "Overdue";
  return "Not started";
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

function getFileName(url: string) {
  const clean = url.split("?")[0] ?? "";
  const name = clean.split("/").filter(Boolean).pop();
  return name ? decodeURIComponent(name) : "Attachment";
}

export default function StudentAssignmentDetailPage() {
  const params = useParams();
  const courseId = params.courseId as string;
  const assignmentId = params.assignmentId as string;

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

  const { user } = useAuth();
  const studentId = user?.id ?? null;

  useEffect(() => {
    if (!studentId || !courseId || !assignmentId) return;

    const fetchAssignment = async () => {
      try {
        setIsLoading(true);
        setErrorMessage(null);
        const response = await axios.get<StudentAssignmentDetailData>(
          `/api/student/courses/${courseId}/assignments/${assignmentId}`,
          { params: { studentId } }
        );
        setAssignmentData(response.data);
        setContent(response.data.assignment?.submission_content ?? "");
        setAttachmentUrl(
          response.data.assignment?.submission_attachment_url ?? null
        );
        setCircuitId(response.data.assignment?.submission_circuit_id ?? "");
      } catch (error) {
        console.error("Error fetching assignment detail:", error);
        setErrorMessage("Failed to load assignment.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchAssignment();
  }, [studentId, courseId, assignmentId]);

  const assignment = assignmentData?.assignment ?? null;
  const course = assignmentData?.course ?? null;

  const submissionStatus = resolveSubmissionStatus(assignment);
  const submissionLocked =
    submissionStatus === "submitted" || submissionStatus === "graded";
  const canEdit = Boolean(studentId) && !submissionLocked;

  const assignmentMeta = useMemo(() => {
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

    const gradeLabel =
      submissionStatus === "graded" &&
      assignment.submission_grade !== null &&
      assignment.submission_grade !== undefined
        ? formatAssignmentGrade(
            assignment.submission_grade,
            assignment.max_points
          )
        : submissionStatus === "submitted"
        ? "Pending"
        : "—";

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
      statusLabel: getStatusLabel(submissionStatus, isOverdue),
      statusClass: getStatusClass(submissionStatus, isOverdue),
      timeLabel: isCompleted ? "Completed" : timeLabel,
      isOverdue,
      isDueSoon,
      isCompleted,
      gradeLabel,
      lateLabel,
      draftLabel,
    };
  }, [assignment, submissionStatus]);

  const historyItems = useMemo(() => {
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
  }, [assignment]);

  const formattedCourseName = course
    ? formatCourseName(course.code, course.name)
    : "Course";

  const handleSubmissionUpdate = async (action: "draft" | "submit") => {
    if (!assignment || !studentId) return;

    if (action === "submit") {
      const isEmptySubmission =
        !content.trim() && !attachmentUrl && !circuitId.trim();
      const message = isEmptySubmission
        ? "Submit without content, attachment, or circuit?"
        : assignmentMeta.isOverdue
        ? "This assignment is overdue. Submit anyway?"
        : "Submit this assignment now? You will not be able to edit after submitting.";
      if (!window.confirm(message)) {
        return;
      }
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

      const updated = response.data.submission;
      setAssignmentData((prev) => {
        if (!prev?.assignment) return prev;
        return {
          ...prev,
          assignment: {
            ...prev.assignment,
            submission_id: updated.id,
            submission_status: updated.status,
            submission_content: updated.content ?? null,
            submission_attachment_url: updated.attachment_url ?? null,
            submission_circuit_id: updated.circuit_id ?? null,
            submission_created_at: updated.created_at ?? null,
            submission_updated_at: updated.updated_at ?? null,
            submission_submitted_at: updated.submitted_at ?? null,
            submission_graded_at: updated.graded_at ?? null,
            submission_grade: updated.grade ?? null,
            submission_feedback: updated.feedback ?? null,
          },
        };
      });

      setActionMessage(
        action === "draft" ? "Draft saved." : "Submission sent."
      );
    } catch (error) {
      console.error("Error updating submission:", error);
      setActionError("Failed to update submission.");
    } finally {
      setIsSaving(false);
      setIsSubmitting(false);
    }
  };

  const isBusy = isSaving || isSubmitting || isFileBusy;

  if (!isLoading && !assignment) {
    return (
      <div className={styles.page}>
        <Header />
        <main className={styles.main}>
          <div className={styles.container}>
            <div className={styles.emptyState}>
              <p>{errorMessage ?? "Assignment not found."}</p>
              <Link
                href={`/student/courses/${courseId}/assignments`}
                className={styles.backLink}
              >
                <LuArrowLeft size={16} /> Back to assignments
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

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
            <span className={styles.breadcrumbCurrent}>
              {assignment?.title ?? "Assignment"}
            </span>
          </nav>

          {isLoading ? (
            <div className={styles.loadingState}>Loading assignment...</div>
          ) : (
            <>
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
                  <h1 className={styles.title}>{assignment?.title}</h1>
                  <p className={styles.subtitle}>
                    Work on your submission for {formattedCourseName} and keep
                    track of every milestone.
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
                      {assignment?.max_points ?? 0}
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
                      {assignment?.description || "No description provided."}
                    </p>
                  </div>

                  <div className={styles.card}>
                    <h2 className={styles.sectionTitle}>Instructions</h2>
                    <p className={styles.bodyText}>
                      {assignment?.instructions || "No instructions provided."}
                    </p>
                  </div>

                  <div className={styles.card}>
                    <h2 className={styles.sectionTitle}>Attached Files</h2>
                    {assignment?.attachment_url ? (
                      <div className={styles.attachmentRow}>
                        <div className={styles.attachmentIcon}>
                          <LuFileText size={18} />
                        </div>
                        <div className={styles.attachmentInfo}>
                          <span className={styles.attachmentName}>
                            {getFileName(assignment.attachment_url)}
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
                      <h2 className={styles.sectionTitle}>
                        Submission Workspace
                      </h2>
                      {assignmentMeta.draftLabel && (
                        <span className={styles.draftLabel}>
                          {assignmentMeta.draftLabel}
                        </span>
                      )}
                    </div>

                    <label className={styles.fieldLabel}>
                      Submission Notes
                    </label>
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

                    {assignment?.template_id && (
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

                    <label className={styles.fieldLabel}>
                      Circuit ID (optional)
                    </label>
                    <input
                      type="text"
                      className={styles.input}
                      placeholder="Paste your circuit ID once saved"
                      value={circuitId}
                      onChange={(event) => setCircuitId(event.target.value)}
                      disabled={!canEdit || isBusy}
                    />

                    {assignment?.submission_circuit_id && (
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
                      <div className={styles.actionMessage}>
                        {actionMessage}
                      </div>
                    )}

                    {submissionLocked && (
                      <div className={styles.lockedNotice}>
                        Submission locked after {submissionStatus}.
                      </div>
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
                  </div>

                  <div className={styles.card}>
                    <div className={styles.cardHeader}>
                      <h2 className={styles.sectionTitle}>
                        Submission History
                      </h2>
                      <LuHistory size={16} className={styles.sectionIcon} />
                    </div>
                    <div className={styles.historyStrip}>
                      {historyItems.map((item) => (
                        <div key={item.label} className={styles.historyItem}>
                          <span className={styles.historyLabel}>
                            {item.label}
                          </span>
                          <span className={styles.historyValue}>
                            {item.value}
                          </span>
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
                        {assignment?.submission_feedback ||
                          "No feedback provided yet."}
                      </p>
                    </div>
                  )}
                </section>
              </div>
            </>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
