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
import type { StudentDashboardData } from "@/types/serviceTypes";
import { formatDate } from "@/utils/generalUtils";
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
  kind: "assignment" | "quiz";
  title: string;
  course_id: string | null;
  course_code: string | null;
  course_name: string | null;
  statusLabel: string;
  timeLabel: string;
  isOverdue: boolean;
  isDueSoon: boolean;
  isInProgress: boolean;
  actionLabel: string;
  actionHref: string;
  dueTimestamp: number;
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
    };

import {
  formatRelativeTime,
  formatTimeAgo,
  truncateText,
} from "@/utils/generalUtils";

export default function StudentDashboard() {
  const [dashboardData, setDashboardData] =
    useState<StudentDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { user } = useAuth();
  const studentId = user?.id ?? null;
  const studentName = user?.full_name ?? "Student";

  const enrollments = dashboardData?.enrollments ?? [];
  const assignments = dashboardData?.assignments ?? [];
  const quizzes = dashboardData?.quizzes ?? [];
  const recentFeedback = dashboardData?.recentFeedback ?? [];
  const resumeAssignments = dashboardData?.resumeAssignments ?? [];
  const resumeQuizzes = dashboardData?.resumeQuizzes ?? [];
  const activities = dashboardData?.activities ?? [];

  const averageProgress = enrollments.length
    ? Math.round(
        enrollments.reduce((acc, item) => acc + (item.progress ?? 0), 0) /
          enrollments.length
      )
    : 0;

  const nextUpItems = useMemo<NextUpItem[]>(() => {
    const now = new Date();
    const items: NextUpItem[] = [];

    assignments.forEach((assignment) => {
      if (!assignment.due_date) return;

      const submissionStatus = assignment.submission_status ?? "not_started";
      if (submissionStatus === "submitted" || submissionStatus === "graded") {
        return;
      }

      const dueDate = new Date(assignment.due_date);
      const { label, isOverdue, isDueSoon } = formatRelativeTime(dueDate, now);
      const isInProgress = submissionStatus === "in_progress";

      items.push({
        id: assignment.id,
        kind: "assignment",
        title: assignment.title,
        course_id: assignment.course_id ?? null,
        course_code: assignment.course_code ?? null,
        course_name: assignment.course_name ?? null,
        statusLabel: isInProgress ? "In Progress (Draft saved)" : "Not Started",
        timeLabel: isOverdue ? `OVERDUE ${label}` : `Due in ${label}`,
        isOverdue,
        isDueSoon,
        isInProgress,
        actionLabel: isOverdue
          ? "Submit Late"
          : isInProgress
          ? "Continue"
          : "Start",
        actionHref: assignment.course_id
          ? `/student/courses/${assignment.course_id}/assignments/${assignment.id}`
          : "#",
        dueTimestamp: dueDate.getTime(),
      });
    });

    quizzes.forEach((quiz) => {
      const attempt = quiz.attempt;
      if (attempt?.completed_at) return;

      const startsAt = quiz.starts_at ? new Date(quiz.starts_at) : null;
      const endsAt = quiz.ends_at ? new Date(quiz.ends_at) : null;
      let timeLabel = "Schedule TBD";
      let isOverdue = false;
      let isDueSoon = false;
      let dueTimestamp = Number.POSITIVE_INFINITY;

      if (startsAt && now < startsAt) {
        const info = formatRelativeTime(startsAt, now);
        timeLabel = `Opens in ${info.label}`;
        isDueSoon = info.isDueSoon;
        dueTimestamp = startsAt.getTime();
      } else if (endsAt) {
        const info = formatRelativeTime(endsAt, now);
        if (info.isOverdue) {
          timeLabel = `Closed ${info.label} ago`;
          isOverdue = true;
        } else {
          timeLabel = `Ends in ${info.label}`;
          isDueSoon = info.isDueSoon;
        }
        dueTimestamp = endsAt.getTime();
      }

      const isInProgress = Boolean(attempt && !attempt.completed_at);

      items.push({
        id: quiz.id,
        kind: "quiz",
        title: quiz.title,
        course_id: quiz.course_id ?? null,
        course_code: quiz.course_code ?? null,
        course_name: quiz.course_name ?? null,
        statusLabel: isInProgress ? "In Progress" : "Not Started",
        timeLabel,
        isOverdue,
        isDueSoon,
        isInProgress,
        actionLabel:
          startsAt && now < startsAt
            ? "View Details"
            : isInProgress
            ? "Resume"
            : "Start",
        actionHref: quiz.course_id
          ? `/student/courses/${quiz.course_id}/quizzes/${quiz.id}`
          : "#",
        dueTimestamp,
      });
    });

    return items.sort((a, b) => {
      if (a.isOverdue !== b.isOverdue) {
        return a.isOverdue ? -1 : 1;
      }
      return a.dueTimestamp - b.dueTimestamp;
    });
  }, [assignments, quizzes]);

  const dueThisWeekCount = useMemo(() => {
    const now = Date.now();
    const weekFromNow = now + 7 * 24 * 60 * 60 * 1000;
    return nextUpItems.filter(
      (item) =>
        item.dueTimestamp !== Number.POSITIVE_INFINITY &&
        item.dueTimestamp >= now &&
        item.dueTimestamp <= weekFromNow
    ).length;
  }, [nextUpItems]);

  const resumeItems = useMemo<ResumeItem[]>(() => {
    const items: ResumeItem[] = [];

    resumeAssignments.forEach((assignment) => {
      items.push({
        kind: "assignment",
        id: assignment.assignment_id,
        title: assignment.title,
        course_id: assignment.course_id ?? null,
        course_code: assignment.course_code ?? null,
        updated_at: assignment.updated_at ?? null,
        actionHref: assignment.course_id
          ? `/student/courses/${assignment.course_id}/assignments/${assignment.assignment_id}`
          : "#",
      });
    });

    resumeQuizzes.forEach((quiz) => {
      items.push({
        kind: "quiz",
        id: quiz.quiz_id,
        title: quiz.title,
        course_id: quiz.course_id ?? null,
        course_code: quiz.course_code ?? null,
        answered_count: quiz.answered_count ?? 0,
        question_count: quiz.question_count ?? 0,
        started_at: quiz.started_at ?? null,
        actionHref: quiz.course_id
          ? `/student/courses/${quiz.course_id}/quizzes/${quiz.quiz_id}`
          : "#",
      });
    });

    return items
      .sort((a, b) => {
        const aTime =
          a.kind === "assignment"
            ? new Date(a.updated_at ?? 0).getTime()
            : new Date(a.started_at ?? 0).getTime();
        const bTime =
          b.kind === "assignment"
            ? new Date(b.updated_at ?? 0).getTime()
            : new Date(b.started_at ?? 0).getTime();
        return bTime - aTime;
      })
      .slice(0, 4);
  }, [resumeAssignments, resumeQuizzes]);

  const hasOverdue = nextUpItems.some((item) => item.isOverdue);

  useEffect(() => {
    if (!studentId) return;

    const fetchData = async () => {
      try {
        setIsLoading(true);
        setErrorMessage(null);
        const response = await axios.get<StudentDashboardData>(
          "/api/student/dashboard",
          {
            params: { studentId },
          }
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
                  {hasOverdue && <span className={styles.alertDot} />}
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
                  {new Date().toLocaleDateString("en-US", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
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
                <div className={styles.skeletonCard}>
                  <div className={styles.skeletonStack}>
                    <div
                      className={`${styles.skeletonLine} ${styles.skeletonLineShort}`}
                    />
                    <div
                      className={`${styles.skeletonLine} ${styles.skeletonLineMedium}`}
                    />
                  </div>
                </div>
                <div className={styles.skeletonCard}>
                  <div className={styles.skeletonStack}>
                    <div
                      className={`${styles.skeletonLine} ${styles.skeletonLineShort}`}
                    />
                    <div
                      className={`${styles.skeletonLine} ${styles.skeletonLineMedium}`}
                    />
                  </div>
                </div>
                <div className={styles.skeletonCard}>
                  <div className={styles.skeletonStack}>
                    <div
                      className={`${styles.skeletonLine} ${styles.skeletonLineShort}`}
                    />
                    <div
                      className={`${styles.skeletonLine} ${styles.skeletonLineMedium}`}
                    />
                  </div>
                </div>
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
                    <span className={styles.statLabel}>Due This Week</span>
                    <span className={styles.statValue}>{dueThisWeekCount}</span>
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
                        <div className={styles.skeletonCard}>
                          <div className={styles.skeletonStack}>
                            <div
                              className={`${styles.skeletonLine} ${styles.skeletonLineMedium}`}
                            />
                            <div
                              className={`${styles.skeletonLine} ${styles.skeletonLineWide}`}
                            />
                          </div>
                        </div>
                        <div className={styles.skeletonCard}>
                          <div className={styles.skeletonStack}>
                            <div
                              className={`${styles.skeletonLine} ${styles.skeletonLineMedium}`}
                            />
                            <div
                              className={`${styles.skeletonLine} ${styles.skeletonLineWide}`}
                            />
                          </div>
                        </div>
                      </>
                    ) : nextUpItems.length > 0 ? (
                      nextUpItems.map((item) => {
                        const taskClass = item.isOverdue
                          ? styles.taskCardOverdue
                          : item.isDueSoon
                          ? styles.taskCardSoon
                          : item.isInProgress
                          ? styles.taskCardProgress
                          : "";
                        const timeClass = item.isOverdue
                          ? styles.taskTimeOverdue
                          : item.isDueSoon
                          ? styles.taskTimeSoon
                          : item.isInProgress
                          ? styles.taskTimeProgress
                          : "";

                        return (
                          <div
                            key={`${item.kind}-${item.id}`}
                            className={`${styles.taskCard} ${taskClass}`}
                          >
                            <div className={styles.taskIcon}>
                              {item.kind === "assignment" ? (
                                <LuFileText size={18} />
                              ) : (
                                <LuCheck size={18} />
                              )}
                            </div>
                            <div className={styles.taskContent}>
                              <div className={styles.taskTitle}>
                                {item.kind === "assignment"
                                  ? "Assignment"
                                  : "Quiz"}
                                : {item.title}
                              </div>
                              <div className={styles.taskCourse}>
                                {item.course_code ?? "Course"}{" "}
                                {item.course_name
                                  ? `- ${item.course_name}`
                                  : ""}
                              </div>
                              <div className={styles.taskMeta}>
                                <span className={styles.taskStatus}>
                                  Status: {item.statusLabel}
                                </span>
                                <span
                                  className={`${styles.taskTime} ${timeClass}`}
                                >
                                  {item.timeLabel}
                                </span>
                                <Link
                                  href={item.actionHref}
                                  className={styles.taskAction}
                                >
                                  {item.actionLabel} <LuArrowRight size={14} />
                                </Link>
                              </div>
                            </div>
                          </div>
                        );
                      })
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
                      <div className={styles.skeletonCard}>
                        <div className={styles.skeletonStack}>
                          <div
                            className={`${styles.skeletonLine} ${styles.skeletonLineShort}`}
                          />
                          <div
                            className={`${styles.skeletonLine} ${styles.skeletonLineWide}`}
                          />
                          <div
                            className={`${styles.skeletonLine} ${styles.skeletonLineMedium}`}
                          />
                        </div>
                      </div>
                      <div className={styles.skeletonCard}>
                        <div className={styles.skeletonStack}>
                          <div
                            className={`${styles.skeletonLine} ${styles.skeletonLineShort}`}
                          />
                          <div
                            className={`${styles.skeletonLine} ${styles.skeletonLineWide}`}
                          />
                          <div
                            className={`${styles.skeletonLine} ${styles.skeletonLineMedium}`}
                          />
                        </div>
                      </div>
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
                      <div className={styles.skeletonCard}>
                        <div className={styles.skeletonStack}>
                          <div
                            className={`${styles.skeletonLine} ${styles.skeletonLineMedium}`}
                          />
                          <div
                            className={`${styles.skeletonLine} ${styles.skeletonLineWide}`}
                          />
                        </div>
                      </div>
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
                                {item.course_code ?? "Course"}{" "}
                                {item.course_name
                                  ? `- ${item.course_name}`
                                  : ""}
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
                        <div
                          key={`${item.kind}-${item.id}`}
                          className={styles.resumeCard}
                        >
                          <div className={styles.resumeTitle}>{item.title}</div>
                          <div className={styles.resumeMeta}>
                            {item.kind === "assignment"
                              ? `Last edited ${formatTimeAgo(item.updated_at)}`
                              : `${item.answered_count}/${item.question_count} questions answered`}
                          </div>
                          <Link
                            href={item.actionHref}
                            className={styles.resumeAction}
                          >
                            {item.kind === "assignment" ? "Continue" : "Resume"}{" "}
                            <LuArrowRight size={14} />
                          </Link>
                        </div>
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
