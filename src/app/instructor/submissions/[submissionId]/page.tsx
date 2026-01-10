"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import styles from "@/styles/instructor-submission-detail.module.css";
import {
  LuArrowLeft,
  LuFileText,
  LuDownload,
  LuExternalLink,
  LuSave,
  LuCheckCheck,
  LuClock,
  LuUser,
  LuCalendar,
  LuFile,
  LuImage,
  LuFileArchive,
  LuBadgeAlert,
} from "react-icons/lu";
import axios from "axios";
import { ExtendedSubmission } from "@/types/serviceTypes";
import { deriveFileNameFromUrl } from "@/utils/generalUtils";
import { useAuth } from "@/context/AuthContext";
import { formatLateDuration } from "@/utils/uiUtils";

export default function InstructorSubmissionDetail() {
  const params = useParams();
  const submissionId = params.submissionId as string;

  const [submission, setSubmission] = useState<ExtendedSubmission | null>(null);
  const [grade, setGrade] = useState<string>("");
  const [feedback, setFeedback] = useState<string>("");
  const [isSaving, setIsSaving] = useState(false);
  const [isAutoGrading, setIsAutoGrading] = useState(false);
  const [autoGradeMessage, setAutoGradeMessage] = useState<string | null>(null);
  const [autoGradeError, setAutoGradeError] = useState<string | null>(null);

  const { user } = useAuth();

  useEffect(() => {
    (async function () {
      try {
        const res = await axios.get(
          `/api/instructor/submission/${submissionId}`
        );
        setSubmission(res.data);
        setGrade(res.data.grade ? res.data.grade.toString() : "");
        setFeedback(res.data.feedback || "");
      } catch (error) {
        console.error("Failed to fetch submission:", error);
      }
    })();
  }, [submissionId]);

  const handleGradeAssignment = async () => {
    if (!submission) return;
    setIsSaving(true);
    try {
      const res = await axios.put(
        `/api/instructor/submission/${submissionId}`,
        {
          grade: parseFloat(grade),
          feedback,
          instructor_id: user?.id,
        }
      );

      const data = res.data;
      setSubmission((prev) => ({
        ...prev!,
        grade: data.grade,
        feedback: data.feedback,
        status: "graded", // Optimistic update
      }));
    } catch (error) {
      console.error("Failed to save grade:", error);
      //  show an error message to the user
    } finally {
      setIsSaving(false);
    }
  };

  const handleAutoGrade = async () => {
    if (!submission) return;

    setAutoGradeMessage(null);
    setAutoGradeError(null);

    const assignment = submission.assignment;
    const hasBenchmark = Boolean(
      assignment?.attachment_url?.trim() ||
        assignment?.description?.trim() ||
        assignment?.instructions?.trim()
    );

    if (!hasBenchmark) {
      setAutoGradeError(
        "Assignment must have a file, description, or instructions to auto-grade."
      );
      return;
    }

    const hasSubmissionWork = Boolean(
      submission.content?.trim() || submission.attachment_url?.trim()
    );

    if (!hasSubmissionWork) {
      setAutoGradeError(
        "Submission must have content or an attachment to auto-grade."
      );
      return;
    }

    setIsAutoGrading(true);
    try {
      const res = await axios.post(
        `/api/instructor/submission/${submissionId}/auto-grade`,
        {
          max_points: assignment?.max_points,
          submission_id: submissionId,
          description: assignment?.description ?? null,
          instructions: assignment?.instructions ?? null,
          assignment_attachment_url: assignment?.attachment_url ?? null,
          content: submission.content ?? null,
          submission_attachment_url: submission.attachment_url ?? null,
        }
      );

      const suggestedGrade =
        res.data?.grade === null || res.data?.grade === undefined
          ? ""
          : String(res.data.grade);
      const suggestedFeedback =
        typeof res.data?.feedback === "string" ? res.data.feedback : "";

      setGrade(suggestedGrade);
      setFeedback(suggestedFeedback);
      setAutoGradeMessage(
        "Auto-grade suggestion ready. Review then Save Grade."
      );
    } catch (error) {
      console.error("Failed to auto-grade submission:", error);
      setAutoGradeError("Failed to auto-grade submission.");
    } finally {
      setIsAutoGrading(false);
    }
  };

  const getFileIcon = (url: string) => {
    if (url.endsWith(".pdf"))
      return <LuFileText className={styles.attachmentIcon} />;
    if (url.match(/\.(jpg|jpeg|png|gif)$/i))
      return <LuImage className={styles.attachmentIcon} />;
    if (url.match(/\.(zip|rar|7z)$/i))
      return <LuFileArchive className={styles.attachmentIcon} />;
    return <LuFile className={styles.attachmentIcon} />;
  };

  if (!submission) {
    return (
      <div className={styles.page}>
        <Header />
        <main className={styles.main}>
          <div className={styles.container}>Loading...</div>
        </main>
        <Footer />
      </div>
    );
  }

  const isLate =
    submission.assignment?.due_date &&
    submission.submitted_at &&
    new Date(submission.submitted_at) >
      new Date(submission.assignment.due_date);

  const lateDuration = isLate
    ? formatLateDuration(
        submission.assignment!.due_date!,
        submission.submitted_at!
      )
    : "";

  return (
    <div className={styles.page}>
      <Header />
      <main className={styles.main}>
        <div className={styles.container}>
          {/* Top Nav */}
          <div className={styles.topNav}>
            <Link
              href={`/instructor/courses/${submission.assignment?.course_id}/assignments/${submission.assignment_id}`}
              className={styles.backLink}
            >
              <LuArrowLeft size={16} />
              Back to Assignment
            </Link>
          </div>

          {/* Header */}
          <div className={styles.header}>
            <div className={styles.headerLeft}>
              <div className={styles.headerBadges}>
                <span
                  className={`${styles.statusBadge} ${
                    submission.status === "graded"
                      ? styles.statusGraded
                      : styles.statusSubmitted
                  }`}
                >
                  <div className={styles.dot} />
                  {submission.status.replace("_", " ")}
                </span>
                {isLate && (
                  <span
                    className={`${styles.statusBadge} ${styles.statusLate}`}
                  >
                    Late Submission
                  </span>
                )}
              </div>
              <h1 className={styles.title}>
                {submission.student?.full_name}&apos;s Submission
              </h1>
              <div className={styles.subtitle}>
                <span>{submission.assignment?.title}</span>
                <span>•</span>
                <span>{submission.assignment?.course?.code}</span>
              </div>
              {autoGradeMessage && (
                <p className={styles.helperText}>{autoGradeMessage}</p>
              )}
              {autoGradeError && (
                <p className={styles.errorText}>{autoGradeError}</p>
              )}
            </div>
            <div className={styles.headerActions}>
              <button
                className={`${styles.actionButton} ${styles.secondaryButton}`}
                onClick={handleAutoGrade}
                disabled={isAutoGrading || isSaving}
              >
                {isAutoGrading ? (
                  <LuClock className={styles.loadingSpinner} />
                ) : (
                  <LuCheckCheck />
                )}
                {isAutoGrading ? "Auto-grading..." : "Auto Grade with AI"}
              </button>
              <button
                className={`${styles.actionButton} ${styles.primaryButton}`}
                onClick={handleGradeAssignment}
                disabled={isSaving || isAutoGrading}
              >
                {isSaving ? (
                  <LuClock className={styles.loadingSpinner} />
                ) : (
                  <LuSave />
                )}
                {isSaving ? "Saving..." : "Save Grade"}
              </button>
            </div>
          </div>

          <div className={styles.grid}>
            {/* Left Column: Content & Grading */}
            <div className={styles.leftColumn}>
              {/* Submission Content Card */}
              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <h2 className={styles.cardTitle}>
                    <LuFileText size={20} />
                    Submission Content
                  </h2>
                  <div className="flex items-center gap-2">
                    {isLate && lateDuration && (
                      <span className={styles.lateDurationBadge}>
                        <LuBadgeAlert size={12} />
                        {lateDuration}
                      </span>
                    )}
                    {submission.submitted_at && (
                      <span className={styles.timestamp}>
                        Submitted on{" "}
                        {new Date(submission.submitted_at).toLocaleString()}
                      </span>
                    )}
                  </div>
                </div>
                <div className={styles.cardContent}>
                  {submission.content && (
                    <div className={styles.textContent}>
                      {submission.content}
                    </div>
                  )}

                  {submission.attachment_url && (
                    <div
                      style={{ marginTop: submission.content ? "1.5rem" : "0" }}
                    >
                      <a
                        href={submission.attachment_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.attachment}
                      >
                        {getFileIcon(submission.attachment_url)}
                        <div className={styles.attachmentInfo}>
                          <span className={styles.attachmentName}>
                            {deriveFileNameFromUrl(
                              submission.attachment_url,
                              "Attached File"
                            )}
                          </span>
                          <span className={styles.attachmentType}>
                            Click to download or view
                          </span>
                        </div>
                        <LuDownload size={20} />
                      </a>
                    </div>
                  )}

                  {!submission.content && !submission.attachment_url && (
                    <div className={styles.noContent}>
                      No content provided by the student.
                    </div>
                  )}
                </div>
              </div>

              {/* Grading Card */}
              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <h2 className={styles.cardTitle}>
                    <LuCheckCheck size={20} />
                    Grading & Feedback
                  </h2>
                </div>
                <div className={styles.cardContent}>
                  <div className={styles.gradingForm}>
                    <div className={styles.formGroup}>
                      <label className={styles.label}>Grade</label>
                      <div className={styles.gradeInputWrapper}>
                        <input
                          type="number"
                          min="0"
                          max={submission.assignment?.max_points}
                          value={grade}
                          onChange={(e) => setGrade(e.target.value)}
                          className={`${styles.input} ${styles.gradeInput}`}
                          placeholder="0"
                        />
                        <span className={styles.maxPoints}>
                          / {submission.assignment?.max_points} points
                        </span>
                      </div>
                    </div>

                    <div className={styles.formGroup}>
                      <label className={styles.label}>Feedback</label>
                      <textarea
                        value={feedback}
                        onChange={(e) => setFeedback(e.target.value)}
                        className={`${styles.input} ${styles.textarea}`}
                        placeholder="Enter feedback for the student..."
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Info Sidebar */}
            <div className={styles.rightColumn}>
              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <h2 className={styles.cardTitle}>Submission Details</h2>
                </div>
                <div className={styles.cardContent}>
                  <div className={styles.infoList}>
                    <div className={styles.infoItem}>
                      <span className={styles.infoLabel}>Student</span>
                      <div className={styles.studentProfile}>
                        <div className={styles.studentAvatar}>
                          {submission.student?.full_name.charAt(0)}
                        </div>
                        <div className={styles.studentInfo}>
                          <span className={styles.infoValue}>
                            {submission.student?.full_name}
                          </span>
                          <span className={styles.studentEmail}>
                            {submission.student?.email}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className={styles.infoItem}>
                      <span className={styles.infoLabel}>Submitted At</span>
                      <span className={styles.infoValue}>
                        {submission.submitted_at
                          ? new Date(submission.submitted_at).toLocaleString()
                          : "Not submitted"}
                      </span>
                    </div>

                    {submission.circuit_id && (
                      <div className={styles.infoItem}>
                        <span className={styles.infoLabel}>Circuit Design</span>
                        <Link
                          href={`/circuit/${submission.circuit_id}`}
                          className={styles.templateLink}
                          target="_blank"
                        >
                          View Circuit <LuExternalLink size={14} />
                        </Link>
                      </div>
                    )}

                    {submission.assignment?.template_id && (
                      <div className={styles.infoItem}>
                        <span className={styles.infoLabel}>
                          Based on Template
                        </span>
                        <Link
                          href={`/template/${submission.assignment.template_id}`}
                          className={styles.templateLink}
                          target="_blank"
                        >
                          View Template <LuExternalLink size={14} />
                        </Link>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
