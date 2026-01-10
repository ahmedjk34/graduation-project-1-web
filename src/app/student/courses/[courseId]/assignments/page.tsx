"use client";

import Link from "next/link";
import axios from "axios";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { useAuth } from "@/context/AuthContext";
import styles from "@/styles/student-assignments.module.css";
import type { SubmissionStatus } from "@/types";
import type { StudentCourseAssignmentsData } from "@/types/serviceTypes";
import { formatDate } from "@/utils/generalUtils";
import {
  buildAssignmentPageData,
  filterAndSortAssignments,
} from "@/utils/studentStatusHelpers";
import { formatCourseName } from "@/utils/uiUtils";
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

const STATUS_CLASSES = {
  completed: styles.statusGraded,
  overdue: styles.statusOverdue,
  inProgress: styles.statusInProgress,
  notStarted: styles.statusNotStarted,
  submitted: styles.statusSubmitted,
  graded: styles.statusGraded,
};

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

  const { assignmentMeta, overdueCount, completedCount } =
    buildAssignmentPageData(assignments, courseId, STATUS_CLASSES);

  const filteredAssignments = filterAndSortAssignments(
    assignmentMeta,
    search,
    statusFilter,
    timeFilter
  );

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
