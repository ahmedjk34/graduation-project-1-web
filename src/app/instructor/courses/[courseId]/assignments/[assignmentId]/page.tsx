"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import styles from "@/styles/instructor-assignment-detail.module.css";
import {
  LuArrowLeft,
  LuClock,
  LuFileText,
  LuCircleCheck,
  LuExternalLink,
  LuDownload,
} from "react-icons/lu";
import { formatAssignmentGrade, formatCourseName } from "@/utils/uiUtils";
import type { Assignment, Submission } from "@/types";
import { exportToExcel } from "@/utils/exportUtils";

export default function InstructorAssignmentDetail() {
  const params = useParams();
  const courseId = params.courseId as string;
  const assignmentId = params.assignmentId as string;

  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [filterStatus, setFilterStatus] = useState<
    "all" | "to_grade" | "graded"
  >("all");

  useEffect(() => {
    async function fetchAssignmentDetail() {
      if (!assignmentId) return;
      try {
        const response = await fetch(
          `/api/instructor/courses/${courseId}/assignments/${assignmentId}`
        );
        if (!response.ok) throw new Error("Failed to fetch assignment");
        const data = await response.json();
        setAssignment(data.assignment);
        setSubmissions(data.submissions ?? []);
      } catch (error) {
        console.error("Error fetching assignment:", error);
        setAssignment(null);
        setSubmissions([]);
      }
    }

    fetchAssignmentDetail();
  }, [courseId, assignmentId]);

  const maxPoints = assignment?.max_points ?? 100;

  const courseLabel = assignment
    ? formatCourseName(
        assignment?.course_code ?? null,
        assignment?.course_name ?? null
      )
    : "";

  const dueDateLabel = assignment?.due_date
    ? new Date(assignment.due_date).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "No due date";

  const totalSubmissions = submissions.length;
  const gradedCount = submissions.filter(
    (submission) => submission.status === "graded"
  ).length;
  const toGradeCount = totalSubmissions - gradedCount;

  // Filter submissions based on selected status
  const filteredSubmissions = useMemo(() => {
    if (filterStatus === "all") return submissions;
    if (filterStatus === "graded") {
      return submissions.filter((submission) => submission.status === "graded");
    }
    // to_grade: not graded (submitted but not graded)
    return submissions.filter((submission) => submission.status !== "graded");
  }, [submissions, filterStatus]);
  const averageScore = useMemo(() => {
    const graded = submissions.filter(
      (submission) =>
        submission.status === "graded" && submission.grade !== null
    );
    if (graded.length === 0) return null;
    const total = graded.reduce(
      (sum, submission) => sum + (submission.grade ?? 0),
      0
    );
    return total / graded.length;
  }, [submissions]);

  const lateCount =
    assignment?.due_date && submissions.length
      ? submissions.filter((submission) => {
          if (!submission.submitted_at) return false;
          return (
            new Date(submission.submitted_at) >
            new Date(assignment.due_date as string)
          );
        }).length
      : 0;

  const formatSubmittedAt = (submittedAt?: string | null) => {
    if (!submittedAt) return "Not submitted";
    return new Date(submittedAt).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatSubmissionStatus = (status: Submission["status"]) => {
    switch (status) {
      case "graded":
        return "Graded";
      case "submitted":
        return "Submitted";
      case "in_progress":
        return "In Progress";
      case "not_started":
      default:
        return "Not Started";
    }
  };

  if (!assignment) {
    return (
      <div className={styles.page}>
        <Header />
        <main className={styles.main}>
          <div className={styles.container}>
            <div className={styles.card}>
              <p>Assignment not found.</p>
              <Link
                href={`/instructor/courses/${courseId}/assignments`}
                className={styles.backLink}
              >
                <LuArrowLeft size={16} />
                <span>Back to Assignments</span>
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
          <div className={styles.topNav}>
            <Link
              href={`/instructor/courses/${courseId}/assignments`}
              className={styles.backLink}
            >
              <LuArrowLeft size={16} />
              <span>Back to Assignments</span>
            </Link>
          </div>

          {/* Title Header */}
          <div className={styles.header}>
            <div className={styles.headerLeft}>
              <div className={styles.statusBadge}>
                <span className={styles.dot} />
                {assignment.status}
              </div>
              <h1 className={styles.title}>{assignment.title}</h1>
              <div className={styles.metaRow}>
                <div className={styles.metaItem}>
                  <LuFileText size={16} />
                  <span>{courseLabel || "Course"}</span>
                </div>
                <div className={styles.metaItem}>
                  <LuClock size={16} />
                  <span>Due {dueDateLabel}</span>
                </div>
              </div>
            </div>
            <div className={styles.headerActions}>
              <button className={styles.secondaryButton}>Edit Settings</button>
              <button className={styles.primaryButton}>Grade All</button>
            </div>
          </div>

          <div className={styles.grid}>
            {/* Left: Submissions List */}
            <div className={styles.submissionsSection}>
              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <h2 className={styles.sectionTitle}>Student Submissions</h2>
                  <div className={styles.filterTabs}>
                    <button
                      className={`${styles.tab} ${
                        filterStatus === "all" ? styles.activeTab : ""
                      }`}
                      onClick={() => setFilterStatus("all")}
                    >
                      All ({totalSubmissions})
                    </button>
                    <button
                      className={`${styles.tab} ${
                        filterStatus === "to_grade" ? styles.activeTab : ""
                      }`}
                      onClick={() => setFilterStatus("to_grade")}
                    >
                      To Grade ({Math.max(toGradeCount, 0)})
                    </button>
                    <button
                      className={`${styles.tab} ${
                        filterStatus === "graded" ? styles.activeTab : ""
                      }`}
                      onClick={() => setFilterStatus("graded")}
                    >
                      Graded ({gradedCount})
                    </button>
                  </div>
                </div>

                <div className={styles.tableWrapper}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Submitted</th>
                        <th>Status</th>
                        <th>Grade</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredSubmissions.map((submission) => {
                        const studentName =
                          submission.student_name ?? "Unknown Student";
                        const statusLabel = formatSubmissionStatus(
                          submission.status
                        );
                        const isGraded = submission.status === "graded";
                        return (
                          <tr key={submission.id}>
                            <td>
                              <div className={styles.studentCell}>
                                <div className={styles.avatar}>
                                  {studentName.charAt(0)}
                                </div>
                                <span className={styles.studentName}>
                                  {studentName}
                                </span>
                              </div>
                            </td>
                            <td className={styles.cellMuted}>
                              {formatSubmittedAt(submission.submitted_at)}
                            </td>
                            <td>
                              <span
                                className={`${styles.statusTag} ${
                                  isGraded
                                    ? styles.tagSuccess
                                    : styles.tagWarning
                                }`}
                              >
                                {statusLabel}
                              </span>
                            </td>
                            <td>
                              {submission.grade !== null &&
                              submission.grade !== undefined ? (
                                <span className={styles.gradeText}>
                                  {formatAssignmentGrade(
                                    Number(submission.grade),
                                    maxPoints
                                  )}
                                </span>
                              ) : (
                                <span className={styles.muted}>—</span>
                              )}
                            </td>
                            <td>
                              <Link
                                href={`/instructor/submissions/${submission.id}`}
                                className={styles.actionLink}
                              >
                                Review
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                      {filteredSubmissions.length === 0 && (
                        <tr>
                          <td colSpan={5}>
                            <div className={styles.emptyState}>
                              {submissions.length === 0
                                ? "No submissions yet."
                                : "No submissions match the selected filter."}
                            </div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Right: Details & Stats */}
            <div className={styles.detailsColumn}>
              {/* Instructions Card */}
              <div className={styles.card}>
                <h3 className={styles.cardTitleSmall}>Assignment Details</h3>

                <div className={styles.detailSection}>
                  <h4 className={styles.detailLabel}>Description</h4>
                  <p className={styles.description}>
                    {assignment.description || "No description provided."}
                  </p>
                </div>

                <div className={styles.detailSection}>
                  <h4 className={styles.detailLabel}>Instructions</h4>
                  <p className={styles.description}>
                    {assignment.instructions || "No instructions provided."}
                  </p>
                </div>

                {assignment.attachment_url && (
                  <div className={styles.attachmentBox}>
                    <div className={styles.attachmentIcon}>
                      <LuFileText size={20} />
                    </div>
                    <div className={styles.attachmentInfo}>
                      <span className={styles.attachmentLabel}>
                        Assignment File
                      </span>
                      <span className={styles.attachmentName}>
                        Supporting Document
                      </span>
                    </div>
                    <a
                      href={assignment.attachment_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.iconButton}
                    >
                      <LuExternalLink size={16} />
                    </a>
                  </div>
                )}

                {assignment.template_id && (
                  <div className={styles.attachmentBox}>
                    <div className={styles.attachmentIcon}>
                      <LuCircleCheck size={20} />
                    </div>
                    <div className={styles.attachmentInfo}>
                      <span className={styles.attachmentLabel}>
                        Linked Template
                      </span>
                      <span className={styles.attachmentName}>
                        Template ID: {assignment.template_id}
                      </span>
                    </div>
                    <button className={styles.iconButton}>
                      <LuExternalLink size={16} />
                    </button>
                  </div>
                )}
              </div>

              {/* Quick Stats */}
              <div className={styles.card}>
                <h3 className={styles.cardTitleSmall}>Performance</h3>
                <div className={styles.statsGrid}>
                  <div className={styles.statBox}>
                    <span className={styles.statValue}>
                      {averageScore !== null ? averageScore.toFixed(1) : "—"}
                    </span>
                    <span className={styles.statLabel}>Avg Score</span>
                  </div>
                  <div className={styles.statBox}>
                    <span className={styles.statValue}>{totalSubmissions}</span>
                    <span className={styles.statLabel}>Submitted</span>
                  </div>
                  <div className={styles.statBox}>
                    <span className={styles.statValue}>{lateCount}</span>
                    <span className={styles.statLabel}>Late</span>
                  </div>
                </div>
                <div className={styles.downloadBox}>
                  <button
                    className={styles.downloadButton}
                    onClick={() =>
                      exportToExcel(
                        submissions.map((submission) => ({
                          student_name: submission.student_name,
                          submitted_at: submission.submitted_at,
                          status: submission.status,
                          grade: submission.grade,
                        })),
                        `${assignment.title} Grades.xlsx`
                      )
                    }
                  >
                    <LuDownload size={16} />
                    Export Grades
                  </button>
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
