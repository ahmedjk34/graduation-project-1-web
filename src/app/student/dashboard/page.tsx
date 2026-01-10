"use client";

import Link from "next/link";
import axios from "axios";
import { useEffect, useMemo, useState } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { useAuth } from "@/context/AuthContext";
import { Carousel } from "@/components/ui/Carousel";
import { CourseCard } from "@/components/ui/CourseCard";
import styles from "@/styles/student-dashboard.module.css";
import type {
  StudentDashboardData,
  StudentEnrollmentSummary,
  StudentModuleItem,
} from "@/types/serviceTypes";
import {
  formatDate,
  formatRelativeTime,
  formatTimeAgo,
  truncateText,
} from "@/utils/generalUtils";
import {
  LuActivity,
  LuArrowRight,
  LuBookOpen,
  LuCalendar,
  LuCheck,
  LuClock,
  LuFileText,
  LuLayoutDashboard,
  LuTrendingUp,
} from "react-icons/lu";

type NextUpItem = {
  id: string;
  title: string;
  course_id: string;
  course_code: string | null;
  course_name: string | null;
  type: string;
  actionHref: string;
  statusLabel: string;
  timeLabel: string;
  isOverdue: boolean;
  isDueSoon: boolean;
  order_index: number | null;
};

type ResumeItem =
  | {
      kind: "assignment";
      id: string;
      title: string;
      course_id: string | null;
      course_code: string | null;
      updated_at: string | null;
      actionHref: string;
    }
  | {
      kind: "quiz";
      id: string;
      title: string;
      course_id: string | null;
      course_code: string | null;
      answered_count: number;
      question_count: number;
      started_at: string | null;
      actionHref: string;
    }
  | {
      kind: "module";
      id: string;
      title: string;
      type: string;
      course_id: string | null;
      course_code: string | null;
      opened_at: string;
      actionHref: string;
    };

// Helper: Calculate average progress
const calculateAverageProgress = (enrollments: StudentEnrollmentSummary[]) =>
  enrollments.length
    ? Math.round(
        enrollments.reduce((acc, item) => acc + (item.progress ?? 0), 0) /
          enrollments.length
      )
    : 0;

// Helper: Format course name
const formatCourseName = (code: string | null, name: string | null) =>
  `${code ?? "Course"}${name ? ` - ${name}` : ""}`;

// Helper: Get icon by type
const getTypeIcon = (type: string, size = 18) => {
  if (type === "Assignment") return <LuFileText size={size} />;
  if (type === "Quiz") return <LuCheck size={size} />;
  return <LuBookOpen size={size} />;
};

// Helper: Build next up item from module data
const buildNextUpItem = (
  item: StudentModuleItem,
  now: Date
): NextUpItem | null => {
  if (item.type === "Assignment") {
    if (!item.assignment_id) return null;
    const submissionStatus = item.submission_status ?? "not_started";
    const statusLabel =
      submissionStatus === "in_progress" ? "In Progress" : "Not Started";

    let timeLabel = "No due date";
    let isOverdue = false;
    let isDueSoon = false;

    if (item.due_date) {
      const {
        label,
        isOverdue: overdue,
        isDueSoon: dueSoon,
      } = formatRelativeTime(new Date(item.due_date), now);
      timeLabel = overdue ? `OVERDUE ${label}` : `Due in ${label}`;
      isOverdue = overdue;
      isDueSoon = dueSoon;
    }

    return {
      id: item.assignment_id,
      title: item.title,
      course_id: item.course_id,
      course_code: item.course_code,
      course_name: item.course_name,
      type: item.type,
      actionHref: `/student/courses/${item.course_id}/assignments/${item.assignment_id}`,
      statusLabel,
      timeLabel,
      isOverdue,
      isDueSoon,
      order_index: item.order_index ?? null,
    };
  }

  if (item.type === "Quiz") {
    if (!item.module_id) return null;
    const statusLabel = item.quiz_attempt_id ? "In Progress" : "Not Started";

    let timeLabel = "Ready to start";
    let isOverdue = false;
    let isDueSoon = false;

    if (item.quiz_starts_at && new Date(item.quiz_starts_at) > now) {
      const { label } = formatRelativeTime(new Date(item.quiz_starts_at), now);
      timeLabel = `Opens in ${label}`;
    } else if (item.quiz_ends_at) {
      const {
        label,
        isOverdue: overdue,
        isDueSoon: dueSoon,
      } = formatRelativeTime(new Date(item.quiz_ends_at), now);
      timeLabel = overdue ? `Closed ${label} ago` : `Ends in ${label}`;
      isOverdue = overdue;
      isDueSoon = dueSoon;
    }

    return {
      id: item.module_id,
      title: item.title,
      course_id: item.course_id,
      course_code: item.course_code,
      course_name: item.course_name,
      type: item.type,
      actionHref: `/student/courses/${item.course_id}/quizzes/${item.module_id}`,
      statusLabel,
      timeLabel,
      isOverdue,
      isDueSoon,
      order_index: item.order_index ?? null,
    };
  }

  if (!item.module_id) return null;

  return {
    id: item.module_id,
    title: item.title,
    course_id: item.course_id,
    course_code: item.course_code,
    course_name: item.course_name,
    type: item.type,
    actionHref: `/student/courses/${item.course_id}/modules/${item.module_id}`,
    statusLabel: "Next to Open",
    timeLabel: "Ready to start",
    isOverdue: false,
    isDueSoon: false,
    order_index: item.order_index ?? null,
  };
};

// Helper: Get action label
const getActionLabel = (item: NextUpItem) => {
  if (item.type === "Assignment")
    return item.statusLabel === "In Progress" ? "Continue" : "Start";
  if (item.type === "Quiz")
    return item.statusLabel === "In Progress" ? "Resume" : "Start";
  return "Open";
};

// Skeleton component
const SkeletonCard = () => (
  <div className={styles.skeletonCard}>
    <div className={styles.skeletonStack}>
      <div className={`${styles.skeletonLine} ${styles.skeletonLineMedium}`} />
      <div className={`${styles.skeletonLine} ${styles.skeletonLineWide}`} />
    </div>
  </div>
);

// Next Up Item Component
const NextUpTaskCard = ({ item }: { item: NextUpItem }) => {
  const taskClass = item.isOverdue
    ? styles.taskCardOverdue
    : item.isDueSoon
    ? styles.taskCardSoon
    : "";
  const timeClass = item.isOverdue
    ? styles.taskTimeOverdue
    : item.isDueSoon
    ? styles.taskTimeSoon
    : "";

  return (
    <div className={`${styles.taskCard} ${taskClass}`}>
      <div className={styles.taskIcon}>{getTypeIcon(item.type)}</div>
      <div className={styles.taskContent}>
        <div className={styles.taskTitle}>
          {item.type}: {item.title}
        </div>
        <div className={styles.taskCourse}>
          {formatCourseName(item.course_code, item.course_name)}
        </div>
        <div className={styles.taskMeta}>
          <span className={styles.taskStatus}>{item.statusLabel}</span>
          {item.timeLabel && (
            <span className={`${styles.taskTime} ${timeClass}`}>
              {item.timeLabel}
            </span>
          )}
          <Link href={item.actionHref} className={styles.taskAction}>
            {getActionLabel(item)} <LuArrowRight size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
};

// Resume Item Component
const ResumeCard = ({ item }: { item: ResumeItem }) => {
  const metaText =
    item.kind === "assignment"
      ? `Last edited ${formatTimeAgo(item.updated_at)}`
      : item.kind === "quiz"
      ? `${item.answered_count}/${item.question_count} questions answered`
      : `${item.type} • Opened ${formatTimeAgo(item.opened_at)}`;

  const actionLabel =
    item.kind === "assignment"
      ? "Continue"
      : item.kind === "quiz"
      ? "Resume"
      : "Open";

  return (
    <div className={styles.resumeCard}>
      <div className={styles.resumeTitle}>{item.title}</div>
      <div className={styles.resumeMeta}>{metaText}</div>
      <Link href={item.actionHref} className={styles.resumeAction}>
        {actionLabel} <LuArrowRight size={14} />
      </Link>
    </div>
  );
};

export default function StudentDashboard() {
  const [dashboardData, setDashboardData] =
    useState<StudentDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { user } = useAuth();
  const studentId = user?.id ?? null;
  const studentName = user?.full_name ?? "Student";

  const enrollments = dashboardData?.enrollments ?? [];
  const recentFeedback = dashboardData?.recentFeedback ?? [];
  const resumeAssignments = dashboardData?.resumeAssignments ?? [];
  const resumeQuizzes = dashboardData?.resumeQuizzes ?? [];
  const resumeModules = dashboardData?.resumeModules ?? [];
  const activities = dashboardData?.activities ?? [];
  const nextModules = dashboardData?.nextModules ?? [];

  const averageProgress = useMemo(
    () => calculateAverageProgress(enrollments),
    [enrollments]
  );

  // Next Up: Transform modules from SQL into display items
  const nextUpItems = useMemo(() => {
    const now = new Date();
    return nextModules
      .map((item) => buildNextUpItem(item, now))
      .filter((item): item is NextUpItem => item !== null)
      .sort((a, b) => {
        if (a.isOverdue !== b.isOverdue) return a.isOverdue ? -1 : 1;
        const aOrder = a.order_index ?? Number.MAX_SAFE_INTEGER;
        const bOrder = b.order_index ?? Number.MAX_SAFE_INTEGER;
        return aOrder - bOrder;
      });
  }, [nextModules]);

  // Resume Work: Combine with priority (Quiz > Assignment > Module)
  const resumeItems = useMemo<ResumeItem[]>(() => {
    const items: ResumeItem[] = [
      ...resumeQuizzes.map((quiz) => ({
        kind: "quiz" as const,
        id: quiz.quiz_id,
        title: quiz.title,
        course_id: quiz.course_id ?? null,
        course_code: quiz.course_code ?? null,
        answered_count: quiz.answered_count ?? 0,
        question_count: quiz.question_count ?? 0,
        started_at: quiz.started_at ?? null,
        actionHref: `/student/courses/${quiz.course_id}/quizzes/${quiz.quiz_id}`,
      })),
      ...resumeAssignments.map((assignment) => ({
        kind: "assignment" as const,
        id: assignment.assignment_id,
        title: assignment.title,
        course_id: assignment.course_id ?? null,
        course_code: assignment.course_code ?? null,
        updated_at: assignment.updated_at ?? null,
        actionHref: `/student/courses/${assignment.course_id}/assignments/${assignment.assignment_id}`,
      })),
      ...resumeModules.map((module) => ({
        kind: "module" as const,
        id: module.module_id,
        title: module.title,
        type: module.type,
        course_id: module.course_id ?? null,
        course_code: module.course_code ?? null,
        opened_at: module.opened_at!,
        actionHref: `/student/courses/${module.course_id}/modules/${module.module_id}`,
      })),
    ];
    return items.slice(0, 4);
  }, [resumeAssignments, resumeQuizzes, resumeModules]);

  useEffect(() => {
    if (!studentId) return;

    const fetchData = async () => {
      try {
        setIsLoading(true);
        setErrorMessage(null);
        const response = await axios.get<StudentDashboardData>(
          "/api/student/dashboard",
          { params: { studentId } }
        );
        setDashboardData(response.data);
      } catch (error) {
        console.error("Error fetching student dashboard data:", error);
        setErrorMessage("Failed to load dashboard data.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [studentId]);

  const currentDate = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const isEmpty = !isLoading && enrollments.length === 0;

  return (
    <div className={styles.page}>
      <Header />
      <main className={styles.main}>
        <div className={styles.container}>
          <header className={styles.header}>
            <div className={styles.headerContent}>
              <div className={styles.greetingWrapper}>
                <div className={styles.iconBox}>
                  <LuLayoutDashboard size={28} />
                </div>
                <div>
                  <h1 className={styles.title}>Student Dashboard</h1>
                  <p className={styles.subtitle}>
                    Welcome back, {studentName}. Here is what needs your
                    attention.
                  </p>
                </div>
              </div>
              <div className={styles.headerActions}>
                <span className={styles.dateBadge}>
                  <LuCalendar size={14} />
                  {currentDate}
                </span>
              </div>
            </div>
          </header>

          {errorMessage && (
            <div className={styles.sectionEmpty}>{errorMessage}</div>
          )}

          <section className={styles.statsGrid}>
            {isLoading ? (
              <>
                <SkeletonCard />
                <SkeletonCard />
                <SkeletonCard />
              </>
            ) : (
              <>
                <div className={styles.statCard}>
                  <div
                    className={`${styles.statIcon} ${styles.statIconCourses}`}
                  >
                    <LuBookOpen size={20} />
                  </div>
                  <div className={styles.statInfo}>
                    <span className={styles.statLabel}>Enrolled Courses</span>
                    <span className={styles.statValue}>
                      {enrollments.length}
                    </span>
                  </div>
                </div>
                <div className={styles.statCard}>
                  <div className={`${styles.statIcon} ${styles.statIconDue}`}>
                    <LuClock size={20} />
                  </div>
                  <div className={styles.statInfo}>
                    <span className={styles.statLabel}>Next Modules</span>
                    <span className={styles.statValue}>
                      {nextUpItems.length}
                    </span>
                  </div>
                </div>
                <div className={styles.statCard}>
                  <div
                    className={`${styles.statIcon} ${styles.statIconProgress}`}
                  >
                    <LuTrendingUp size={20} />
                  </div>
                  <div className={styles.statInfo}>
                    <span className={styles.statLabel}>Average Progress</span>
                    <span className={styles.statValue}>{averageProgress}%</span>
                  </div>
                </div>
              </>
            )}
          </section>

          {isEmpty ? (
            <div className={styles.emptyState}>
              <h2 className={styles.emptyTitle}>No courses yet</h2>
              <p>Join your first course to unlock assignments and quizzes.</p>
              <Link href="/student/courses/join" className={styles.emptyButton}>
                Join a Course
              </Link>
            </div>
          ) : (
            <div className={styles.contentLayout}>
              <div className={styles.mainColumn}>
                <section>
                  <div className={styles.sectionHeader}>
                    <div className={styles.titleRow}>
                      <h2 className={styles.sectionTitle}>Next Up</h2>
                    </div>
                    <Link
                      href="/student/calendar"
                      className={styles.viewAllLink}
                    >
                      View All <LuArrowRight size={16} />
                    </Link>
                  </div>
                  <div className={styles.taskList}>
                    {isLoading ? (
                      <>
                        <SkeletonCard />
                        <SkeletonCard />
                      </>
                    ) : nextUpItems.length > 0 ? (
                      nextUpItems.map((item) => (
                        <NextUpTaskCard
                          key={`${item.type}-${item.id}`}
                          item={item}
                        />
                      ))
                    ) : (
                      <div className={styles.sectionEmpty}>
                        All caught up. No upcoming tasks.
                      </div>
                    )}
                  </div>
                </section>

                <Carousel
                  title={<h2 className={styles.sectionTitle}>My Courses</h2>}
                  actions={
                    <Link
                      href="/student/courses"
                      className={styles.viewAllLink}
                    >
                      View All <LuArrowRight size={16} />
                    </Link>
                  }
                  itemCount={enrollments.length}
                  isLoading={isLoading}
                  scrollStep={300}
                >
                  {isLoading ? (
                    <>
                      <SkeletonCard />
                      <SkeletonCard />
                    </>
                  ) : enrollments.length > 0 ? (
                    enrollments.map((item) => (
                      <CourseCard
                        key={item.course.id}
                        variant="student"
                        code={item.course.code}
                        name={item.course.name}
                        href={`/student/courses/${item.course.id}`}
                        progress={item.progress ?? 0}
                      />
                    ))
                  ) : (
                    <div className={styles.sectionEmpty}>
                      No enrolled courses yet.
                    </div>
                  )}
                </Carousel>

                <section>
                  <div className={styles.sectionHeader}>
                    <div className={styles.titleRow}>
                      <h2 className={styles.sectionTitle}>Recent Feedback</h2>
                      {!isLoading && recentFeedback.length > 0 && (
                        <span className={styles.infoBadge}>
                          {recentFeedback.length}
                        </span>
                      )}
                    </div>
                    <Link href="/student/grades" className={styles.viewAllLink}>
                      View All <LuArrowRight size={16} />
                    </Link>
                  </div>
                  <div className={styles.feedbackList}>
                    {isLoading ? (
                      <SkeletonCard />
                    ) : recentFeedback.length > 0 ? (
                      recentFeedback.map((item, idx) => {
                        const scoreLabel =
                          item.kind === "quiz"
                            ? item.grade !== null && item.max_score
                              ? `Score: ${item.grade}/${item.max_score} (${
                                  item.percent ?? 0
                                }%)`
                              : "Score available"
                            : item.grade !== null && item.max_score
                            ? `Graded: ${item.grade}/${item.max_score}`
                            : "Graded";

                        const feedbackPreview =
                          item.kind === "assignment"
                            ? truncateText(item.feedback, 120) ||
                              "No feedback provided."
                            : "View results for question-level breakdown.";

                        const actionHref =
                          item.kind === "assignment" && item.submission_id
                            ? `/student/submissions/${item.submission_id}`
                            : item.course_id && item.quiz_id
                            ? `/student/courses/${item.course_id}/quizzes/${item.quiz_id}/results`
                            : "#";

                        return (
                          <div
                            key={`${item.kind}-${idx}`}
                            className={styles.feedbackCard}
                          >
                            <div className={styles.feedbackTitle}>
                              <LuCheck size={16} /> {item.title}
                            </div>
                            <div className={styles.feedbackMeta}>
                              <span>
                                {formatCourseName(
                                  item.course_code,
                                  item.course_name
                                )}
                              </span>
                              <span>•</span>
                              <span>{scoreLabel}</span>
                              <span>•</span>
                              <span>{formatDate(item.date)}</span>
                            </div>
                            <div className={styles.feedbackPreview}>
                              {feedbackPreview}
                            </div>
                            <Link
                              href={actionHref}
                              className={styles.feedbackAction}
                            >
                              View <LuArrowRight size={14} />
                            </Link>
                          </div>
                        );
                      })
                    ) : (
                      <div className={styles.sectionEmpty}>
                        No recent feedback yet.
                      </div>
                    )}
                  </div>
                </section>
              </div>

              <aside className={styles.sidebarColumn}>
                <div className={styles.sidebarCard}>
                  <div className={styles.sidebarHeader}>
                    <h2 className={styles.sidebarTitle}>
                      <LuClock size={16} /> Resume Work
                    </h2>
                  </div>
                  <div className={styles.resumeList}>
                    {isLoading ? (
                      <div className={styles.skeletonStack}>
                        <div className={styles.skeletonLine} />
                        <div className={styles.skeletonLine} />
                      </div>
                    ) : resumeItems.length > 0 ? (
                      resumeItems.map((item) => (
                        <ResumeCard
                          key={`${item.kind}-${item.id}`}
                          item={item}
                        />
                      ))
                    ) : (
                      <div className={styles.sectionEmpty}>
                        No work in progress.
                      </div>
                    )}
                  </div>
                </div>

                <div className={styles.sidebarCard}>
                  <div className={styles.sidebarHeader}>
                    <h2 className={styles.sidebarTitle}>
                      <LuActivity size={16} /> Recent Activity
                    </h2>
                    <Link
                      href="/student/activity"
                      className={styles.viewAllLink}
                    >
                      View All <LuArrowRight size={16} />
                    </Link>
                  </div>
                  <div className={styles.activityFeedScroll}>
                    <div className={styles.activityFeed}>
                      {isLoading ? (
                        <div className={styles.skeletonStack}>
                          <div className={styles.skeletonLine} />
                          <div className={styles.skeletonLine} />
                          <div className={styles.skeletonLine} />
                        </div>
                      ) : activities.length > 0 ? (
                        activities.map((item, idx) => (
                          <div
                            key={`${item.id}-${idx}`}
                            className={styles.activityItem}
                          >
                            <div className={styles.activityTimeline}>
                              <div className={styles.activityDot} />
                              {idx !== activities.length - 1 && (
                                <div className={styles.activityLine} />
                              )}
                            </div>
                            <div className={styles.activityContent}>
                              <p className={styles.activityText}>
                                {item.description}
                              </p>
                              <div className={styles.activityMeta}>
                                <span className={styles.activityTime}>
                                  {formatDate(item.created_at)}
                                </span>
                                {item.course_code && (
                                  <span className={styles.activityCourseBadge}>
                                    {item.course_code}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className={styles.sectionEmpty}>
                          No recent activity.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </aside>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
