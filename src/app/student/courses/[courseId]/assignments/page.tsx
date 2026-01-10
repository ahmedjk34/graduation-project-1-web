"use client";

import Link from "next/link";
import axios from "axios";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { useAuth } from "@/context/AuthContext";
import styles from "@/styles/student-assignments.module.css";
import type { SubmissionStatus } from "@/types";
import type {
  StudentAssignment,
  StudentCourseAssignmentsData,
} from "@/types/serviceTypes";
import {
  clampNumber,
  formatDate,
  formatRelativeTime,
  formatTimeAgo,
  parseDate,
  truncateText,
} from "@/utils/generalUtils";
import { getAssignmentStatus } from "@/utils/studentStatusHelpers";
import { formatAssignmentGrade, formatLateDuration, formatCourseName } from "@/utils/uiUtils";
import {
  LuBadgeAlert,
  LuArrowLeft,
  LuCalendar,
  LuCheck,
  LuClock,
  LuFileText,
  LuSearch,
} from "react-icons/lu";

type StatusFilter = "all" | SubmissionStatus;
type TimeFilter = "all" | "upcoming" | "overdue";

type AssignmentMeta = {
  assignment: StudentAssignment;
  submissionStatus: SubmissionStatus;
  statusLabel: string;
  statusClass: string;
  timeLabel: string;
  dueTimestamp: number;
  isOverdue: boolean;
  isDueSoon: boolean;
  isCompleted: boolean;
  progressPercent: number | null;
  actionLabel: string;
  actionHref: string;
  actionSecondary: boolean;
  gradeLabel: string;
  lateLabel: string | null;
  draftLabel: string | null;
  summaryText: string | null;
};

const statusOptions: Array<{ value: StatusFilter; label: string }> = [
  { value: "all", label: "All" },
  { value: "not_started", label: "Not started" },
  { value: "in_progress", label: "In progress" },
  { value: "submitted", label: "Submitted" },
  { value: "graded", label: "Graded" },
];

const timeOptions: Array<{ value: TimeFilter; label: string }> = [
  { value: "all", label: "All" },
  { value: "upcoming", label: "Upcoming" },
  { value: "overdue", label: "Overdue" },
];

function resolveSubmissionStatus(
  assignment: StudentAssignment
): SubmissionStatus {
  return assignment.submission_status ?? "not_started";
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

function getRemainingPercent(
  dueDate: Date | null,
  createdAt: Date | null,
  now: Date
) {
  if (!dueDate) return null;
  const start = createdAt ?? now;
  const total = dueDate.getTime() - start.getTime();
  if (total <= 0) {
    return dueDate.getTime() <= now.getTime() ? 0 : 100;
  }
  const remaining = dueDate.getTime() - now.getTime();
  const percent = (remaining / total) * 100;
  return clampNumber(Math.round(percent), 0, 100);
}

function getActionMeta(
  assignment: StudentAssignment,
  submissionStatus: SubmissionStatus,
  isOverdue: boolean,
  courseId: string
) {
  const assignmentHref = `/student/courses/${courseId}/assignments/${assignment.id}`;
  const submissionHref = assignment.submission_id
    ? `/student/submissions/${assignment.submission_id}`
    : assignmentHref;

  if (submissionStatus === "graded") {
    return {
      label: "View Feedback",
      href: submissionHref,
      secondary: true,
    };
  }

  if (submissionStatus === "submitted") {
    return {
      label: "View Submission",
      href: submissionHref,
      secondary: true,
    };
  }

  if (submissionStatus === "in_progress") {
    return {
      label: "Continue",
      href: assignmentHref,
      secondary: false,
    };
  }

  if (isOverdue) {
    return {
      label: "Submit Late",
      href: assignmentHref,
      secondary: false,
    };
  }

  return {
    label: "Start",
    href: assignmentHref,
    secondary: false,
  };
}

export default function StudentCourseAssignmentsPage() {
  const params = useParams();
  const courseId = params.courseId as string;

  const [courseData, setCourseData] =
    useState<StudentCourseAssignmentsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [timeFilter, setTimeFilter] = useState<TimeFilter>("all");

  const { user } = useAuth();
  const studentId = user?.id ?? null;

  useEffect(() => {
    if (!studentId || !courseId) return;

    const fetchAssignments = async () => {
      try {
        setIsLoading(true);
        setErrorMessage(null);
        const response = await axios.get<StudentCourseAssignmentsData>(
          `/api/student/courses/${courseId}/assignments`,
          { params: { studentId } }
        );
        setCourseData(response.data);
      } catch (error) {
        console.error("Error fetching student assignments:", error);
        setErrorMessage("Failed to load assignments.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchAssignments();
  }, [studentId, courseId]);

  const course = courseData?.course ?? null;
  const assignments = courseData?.assignments ?? [];

  const assignmentMeta = useMemo<AssignmentMeta[]>(() => {
    const now = new Date();

    return assignments.map((assignment) => {
      const submissionStatus = resolveSubmissionStatus(assignment);
      const dueDate = parseDate(assignment.due_date);
      const createdAt = parseDate(assignment.created_at);
      const timeMeta = dueDate ? formatRelativeTime(dueDate, now) : null;
      const isOverdue = Boolean(timeMeta?.isOverdue);
      const isDueSoon = Boolean(timeMeta?.isDueSoon);
      const isCompleted =
        submissionStatus === "submitted" || submissionStatus === "graded";

      const timelineStatus = dueDate
        ? getAssignmentStatus(dueDate, submissionStatus, now)
        : isCompleted
        ? "completed"
        : "upcoming";

      const timeLabel = dueDate
        ? timeMeta?.isOverdue
          ? `Overdue by ${timeMeta.label}`
          : `Due in ${timeMeta?.label ?? ""}`
        : "Self-paced";

      const progressPercent = getRemainingPercent(dueDate, createdAt, now);

      const { label, href, secondary } = getActionMeta(
        assignment,
        submissionStatus,
        isOverdue,
        courseId
      );

      const gradeLabel =
        submissionStatus === "graded" && assignment.submission_grade !== null
          ? formatAssignmentGrade(
              assignment.submission_grade,
              assignment.max_points
            )
          : submissionStatus === "submitted"
          ? "Pending"
          : "—";

      const submittedAt = parseDate(assignment.submission_submitted_at ?? null);
      const lateLabel =
        dueDate && submittedAt
          ? formatLateDuration(dueDate, submittedAt) || null
          : null;

      const draftLabel =
        submissionStatus === "in_progress"
          ? `Last saved ${formatTimeAgo(assignment.submission_updated_at)}`
          : null;

      const summarySource =
        assignment.description || assignment.instructions || "";
      const summaryText = summarySource
        ? truncateText(summarySource, 160)
        : null;

      return {
        assignment,
        submissionStatus,
        statusLabel: getStatusLabel(submissionStatus, isOverdue),
        statusClass: getStatusClass(submissionStatus, isOverdue),
        timeLabel: timelineStatus === "completed" ? "Completed" : timeLabel,
        dueTimestamp: dueDate ? dueDate.getTime() : Number.POSITIVE_INFINITY,
        isOverdue,
        isDueSoon,
        isCompleted,
        progressPercent,
        actionLabel: label,
        actionHref: href,
        actionSecondary: secondary,
        gradeLabel,
        lateLabel,
        draftLabel,
        summaryText,
      };
    });
  }, [assignments, courseId]);

  const filteredAssignments = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    return assignmentMeta
      .filter((item) => {
        if (statusFilter === "all") return true;
        return item.submissionStatus === statusFilter;
      })
      .filter((item) => {
        if (timeFilter === "all") return true;
        if (timeFilter === "overdue") {
          return item.isOverdue;
        }
        if (timeFilter === "upcoming") {
          return !item.isOverdue && !item.isCompleted;
        }
        return true;
      })
      .filter((item) => {
        if (!searchValue) return true;
        return item.assignment.title.toLowerCase().includes(searchValue);
      })
      .sort((a, b) => {
        if (a.isOverdue !== b.isOverdue) {
          return a.isOverdue ? -1 : 1;
        }
        return a.dueTimestamp - b.dueTimestamp;
      });
  }, [assignmentMeta, search, statusFilter, timeFilter]);

  const overdueCount = assignmentMeta.filter(
    (item) => item.isOverdue && !item.isCompleted
  ).length;

  const completedCount = assignmentMeta.filter(
    (item) =>
      item.submissionStatus === "submitted" ||
      item.submissionStatus === "graded"
  ).length;

  const formattedCourseName = course
    ? formatCourseName(course.code, course.name)
    : "Course";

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
            <span className={styles.breadcrumbCurrent}>Assignments</span>
          </nav>

          <section className={styles.header}>
            <div className={styles.headerMain}>
              <div className={styles.badges}>
                <span className={styles.codeBadge}>
                  {course?.code ?? "COURSE"}
                </span>
              </div>
              <h1 className={styles.title}>Assignments</h1>
              <p className={styles.subtitle}>
                Track every task for {formattedCourseName}, from drafts to
                graded submissions.
              </p>
            </div>
            <div className={styles.headerStats}>
              <div className={styles.statCard}>
                <span className={styles.statLabel}>Total</span>
                <span className={styles.statValue}>{assignments.length}</span>
              </div>
              <div className={styles.statCard}>
                <span className={styles.statLabel}>Submitted</span>
                <span className={styles.statValue}>{completedCount}</span>
              </div>
              <div className={styles.statCard}>
                <span className={styles.statLabel}>Overdue</span>
                <span className={styles.statValue}>{overdueCount}</span>
              </div>
            </div>
          </section>

          {!isLoading && overdueCount > 0 && (
            <div className={styles.overdueBanner}>
              <LuBadgeAlert size={18} />
              You have {overdueCount} overdue assignment
              {overdueCount === 1 ? "" : "s"}. Submit late to keep progress.
            </div>
          )}

          {errorMessage && (
            <div className={styles.errorState}>{errorMessage}</div>
          )}

          <section className={styles.toolbar}>
            <div className={styles.searchWrapper}>
              <LuSearch className={styles.searchIcon} size={16} />
              <input
                type="text"
                className={styles.searchInput}
                placeholder="Search assignments..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <div className={styles.filters}>
              <div className={styles.filterGroup}>
                <span className={styles.filterLabel}>Status</span>
                {statusOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setStatusFilter(option.value)}
                    className={`${styles.filterButton} ${
                      statusFilter === option.value
                        ? styles.filterButtonActive
                        : ""
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              <div className={styles.filterGroup}>
                <span className={styles.filterLabel}>Timeline</span>
                {timeOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setTimeFilter(option.value)}
                    className={`${styles.filterButton} ${
                      timeFilter === option.value
                        ? styles.filterButtonActive
                        : ""
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {isLoading ? (
            <div className={styles.skeletonList}>
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className={styles.skeletonCard}>
                  <div className={styles.skeletonStack}>
                    <div className={styles.skeletonLine} />
                    <div className={styles.skeletonLine} />
                    <div className={styles.skeletonLine} />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredAssignments.length === 0 ? (
            <div className={styles.emptyState}>
              <h2 className={styles.emptyTitle}>No assignments found</h2>
              <p>
                Try adjusting filters or check back when new work is posted.
              </p>
              <Link
                href={`/student/courses/${courseId}`}
                className={styles.emptyButton}
              >
                Back to course
              </Link>
            </div>
          ) : (
            <div className={styles.assignmentList}>
              {filteredAssignments.map((item) => {
                const { assignment } = item;
                const progressFillClass = `${styles.progressFill} ${
                  item.isOverdue
                    ? styles.progressFillOverdue
                    : item.isDueSoon
                    ? styles.progressFillUrgent
                    : ""
                }`;

                return (
                  <article
                    key={assignment.id}
                    className={styles.assignmentCard}
                  >
                    <div className={styles.cardHeader}>
                      <div className={styles.cardTitleRow}>
                        <div className={styles.iconBox}>
                          <LuFileText size={18} />
                        </div>
                        <div>
                          <h3 className={styles.cardTitle}>
                            {assignment.title}
                          </h3>
                          {item.summaryText && (
                            <p className={styles.cardSubtitle}>
                              {item.summaryText}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className={styles.cardActions}>
                        <span
                          className={`${styles.statusBadge} ${item.statusClass}`}
                        >
                          {item.statusLabel}
                        </span>
                        <Link
                          href={item.actionHref}
                          className={`${styles.actionButton} ${
                            item.actionSecondary
                              ? styles.actionButtonSecondary
                              : ""
                          }`}
                        >
                          {item.actionLabel}
                        </Link>
                      </div>
                    </div>

                    <div className={styles.cardMeta}>
                      <span className={styles.metaItem}>
                        <LuCalendar size={14} />
                        {assignment.due_date
                          ? `Due ${formatDate(assignment.due_date)}`
                          : "No due date"}
                      </span>
                      <span className={styles.metaItem}>
                        <LuCheck size={14} />
                        {assignment.max_points} pts
                      </span>
                      <span className={styles.metaItem}>
                        <LuCheck size={14} />
                        Grade: {item.gradeLabel}
                      </span>
                    </div>

                    <div className={styles.progressRow}>
                      <div className={styles.progressBar}>
                        <div
                          className={progressFillClass}
                          style={{ width: `${item.progressPercent ?? 0}%` }}
                        />
                      </div>
                      <div className={styles.progressText}>
                        <LuClock size={14} /> {item.timeLabel}
                      </div>
                    </div>

                    {item.draftLabel && (
                      <div className={styles.draftMeta}>{item.draftLabel}</div>
                    )}

                    {item.isOverdue && !item.isCompleted && (
                      <div className={styles.overdueRow}>
                        <LuBadgeAlert size={14} />
                        Overdue - submit as soon as possible.
                      </div>
                    )}

                    {item.lateLabel && (
                      <div className={styles.lateWarning}>
                        <LuBadgeAlert size={14} /> Submitted {item.lateLabel}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
