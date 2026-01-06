"use client";

import Link from "next/link";
import axios from "axios";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { useParams } from "next/navigation";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { useAuth } from "@/context/AuthContext";
import styles from "@/styles/student-course-detail.module.css";
import { CourseDetailSidebar } from "./CourseDetailSidebar";
import {
  ModuleTimelineSection,
  type ModuleStatus,
  type ModuleTimelineItem,
} from "./ModuleTimelineSection";
import type {
  StudentAssignment,
  StudentCourseDetail,
  StudentQuiz,
} from "@/types/serviceTypes";
import {
  clampNumber,
  formatDate,
  formatNumericGrade,
  formatRelativeTime,
  parseDate,
} from "@/utils/generalUtils";
import {
  CourseModuleItem,
  getAssignmentAction,
  getAssignmentStatus,
  getModuleScheduleLabel,
  getQuizAction,
  getQuizEvent,
  getQuizStatus,
} from "@/utils/studentStatusHelpers";
import { numericToLetterGrade } from "@/utils/uiUtils";
import {
  LuArrowLeft,
  LuArrowRight,
  LuCalendarClock,
  LuMail,
} from "react-icons/lu";

type NextDueCandidate = {
  kind: "assignment" | "quiz";
  title: string;
  date: Date;
  label: "due" | "opens" | "closes";
};

function getModuleHref(courseId: string, type: string, moduleId: string) {
  if (type === "Quiz") {
    return `/student/courses/${courseId}/quizzes/${moduleId}`;
  }
  if (type === "Lab") {
    return `/student/courses/${courseId}/labs/${moduleId}`;
  }
  if (type === "Assignment") {
    return `/student/courses/${courseId}/assignments`;
  }
  return `/student/courses/${courseId}/modules/${moduleId}`;
}

function getAssignmentCandidate(
  assignment: StudentAssignment
): NextDueCandidate | null {
  const dueDate = parseDate(assignment.due_date);
  if (!dueDate) return null;
  if (
    assignment.submission_status === "submitted" ||
    assignment.submission_status === "graded"
  ) {
    return null;
  }

  return {
    kind: "assignment",
    title: assignment.title,
    date: dueDate,
    label: "due",
  };
}

function getQuizCandidate(
  quiz: StudentQuiz,
  now: Date
): NextDueCandidate | null {
  if (quiz.attempt?.completed_at) return null;
  const event = getQuizEvent(quiz, now);
  if (!event) return null;

  return {
    kind: "quiz",
    title: quiz.title,
    date: event.eventDate,
    label: event.label,
  };
}

function selectNextEvent<T>(items: T[], now: Date, getDate: (item: T) => Date) {
  if (items.length === 0) return null;
  const upcoming = items
    .filter((item) => getDate(item).getTime() >= now.getTime())
    .sort((a, b) => getDate(a).getTime() - getDate(b).getTime());

  if (upcoming.length > 0) {
    return upcoming[0];
  }

  return items
    .slice()
    .sort((a, b) => getDate(b).getTime() - getDate(a).getTime())[0];
}

function getAssignmentStatusLabel(
  status: string,
  submissionStatus: StudentAssignment["submission_status"]
) {
  if (submissionStatus === "submitted") return "Submitted";
  if (submissionStatus === "graded") return "Graded";
  if (submissionStatus === "in_progress") return "Draft saved";
  if (status === "overdue") return "Overdue";
  return "Not started";
}

function getModuleStatusMeta({
  quiz,
  quizStatus,
  startsAt,
  endsAt,
  now,
}: {
  quiz: StudentQuiz | null;
  quizStatus: ReturnType<typeof getQuizStatus> | null;
  startsAt: Date | null;
  endsAt: Date | null;
  now: Date;
}) {
  let status: ModuleStatus = "available";
  let statusLabel = "Available";
  let lockLabel: string | null = null;

  if (quiz && quizStatus) {
    if (quizStatus === "completed") {
      status = "completed";
      statusLabel = "Completed";
    } else if (quizStatus === "overdue") {
      status = "closed";
      statusLabel = "Closed";
    } else if (quiz.attempt && !quiz.attempt.completed_at) {
      status = "in_progress";
      statusLabel = "In progress";
    } else if (startsAt && now < startsAt) {
      status = "locked";
      statusLabel = "Locked";
    }
  } else if (startsAt && now < startsAt) {
    status = "locked";
    statusLabel = "Locked";
  } else if (endsAt && now > endsAt) {
    status = "closed";
    statusLabel = "Closed";
  }

  if (status === "locked" && startsAt) {
    const relative = formatRelativeTime(startsAt, now);
    lockLabel = `Opens in ${relative.label}`;
  }

  return { status, statusLabel, lockLabel };
}

function getModuleActionMeta({
  module,
  quiz,
  quizStatus,
  courseId,
  now,
}: {
  module: CourseModuleItem;
  quiz: StudentQuiz | null;
  quizStatus: ReturnType<typeof getQuizStatus> | null;
  courseId: string;
  now: Date;
}) {
  let actionLabel = "Open";
  let actionHref = getModuleHref(courseId, module.type, module.id);

  if (module.type === "Assignment") {
    actionLabel = "View assignments";
    actionHref = `/student/courses/${courseId}/assignments`;
  } else if (quiz) {
    const resolvedStatus = quizStatus ?? getQuizStatus(quiz, now);
    actionLabel = getQuizAction(quiz, now, resolvedStatus);
    actionHref =
      resolvedStatus === "completed"
        ? `/student/courses/${courseId}/quizzes/${module.id}/results`
        : `/student/courses/${courseId}/quizzes/${module.id}`;
  }

  return { actionLabel, actionHref };
}

function getAssignmentCardMeta(
  assignment: StudentAssignment,
  now: Date,
  courseId: string
) {
  const dueDate = parseDate(assignment.due_date);
  const hasDueDate = Boolean(dueDate);
  const submissionStatus = assignment.submission_status ?? null;
  const status = hasDueDate
    ? getAssignmentStatus(dueDate as Date, submissionStatus, now)
    : submissionStatus === "submitted" || submissionStatus === "graded"
    ? "completed"
    : "upcoming";

  const statusClass =
    status === "completed"
      ? styles.statusCompleted
      : status === "overdue"
      ? styles.statusOverdue
      : styles.statusUpcoming;

  const statusLabel = getAssignmentStatusLabel(status, submissionStatus);
  const actionLabel = getAssignmentAction(status, submissionStatus);
  const actionHref =
    status === "completed" && assignment.submission_id
      ? `/student/submissions/${assignment.submission_id}`
      : `/student/courses/${courseId}/assignments/${assignment.id}`;
  const relative = dueDate ? formatRelativeTime(dueDate, now) : null;
  const timeLabel = relative
    ? relative.isOverdue
      ? `Overdue by ${relative.label}`
      : `Due in ${relative.label}`
    : "No due date";
  const dateLabel = hasDueDate
    ? formatDate(assignment.due_date ?? "")
    : "Self-paced";

  return {
    status,
    statusClass,
    statusLabel,
    actionLabel,
    actionHref,
    timeLabel,
    dateLabel,
  };
}

export default function StudentCourseDetailPage() {
  const params = useParams();
  const courseId = params.courseId as string;

  const [courseData, setCourseData] = useState<StudentCourseDetail | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { user } = useAuth();
  const studentId = user?.id ?? null;

  useEffect(() => {
    if (!studentId || !courseId) return;

    const fetchCourseDetail = async () => {
      try {
        setIsLoading(true);
        setErrorMessage(null);
        const response = await axios.get<StudentCourseDetail>(
          `/api/student/courses/${courseId}`,
          { params: { studentId } }
        );
        setCourseData(response.data);
      } catch (error) {
        console.error("Error fetching student course detail:", error);
        setErrorMessage("Failed to load course details.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchCourseDetail();
  }, [studentId, courseId]);

  const {
    course,
    instructor,
    modules,
    assignments,
    quizzes,
    slide_decks: slideDecks,
    progress: rawProgress,
    final_grade: finalGrade,
  } = courseData ?? {
    course: null,
    instructor: null,
    modules: [],
    assignments: [],
    quizzes: [],
    slide_decks: [],
    progress: 0,
    final_grade: null,
  };

  const progressValue = clampNumber(Math.round(rawProgress ?? 0), 0, 100);

  const assignmentsSorted = useMemo(() => {
    return [...assignments].sort((a, b) => {
      const aTime = a.due_date ? new Date(a.due_date).getTime() : Infinity;
      const bTime = b.due_date ? new Date(b.due_date).getTime() : Infinity;
      return aTime - bTime;
    });
  }, [assignments]);

  const quizMap = useMemo(() => {
    return new Map(quizzes.map((quiz) => [quiz.id, quiz]));
  }, [quizzes]);

  const moduleItems = useMemo<ModuleTimelineItem[]>(() => {
    const now = new Date();
    return modules.map((module) => {
      const quiz =
        module.type === "Quiz" ? quizMap.get(module.id) ?? null : null;
      const startsAt = parseDate(module.starts_at);
      const endsAt = parseDate(module.ends_at);
      const scheduleLabel = getModuleScheduleLabel(module);
      const quizStatus = quiz ? getQuizStatus(quiz, now) : null;
      const { status, statusLabel, lockLabel } = getModuleStatusMeta({
        quiz,
        quizStatus,
        startsAt,
        endsAt,
        now,
      });
      const { actionLabel, actionHref } = getModuleActionMeta({
        module,
        quiz,
        quizStatus,
        courseId,
        now,
      });

      return {
        id: module.id,
        title: module.title,
        type: module.type,
        status,
        statusLabel,
        scheduleLabel,
        actionLabel,
        actionHref,
        lockLabel,
      };
    });
  }, [modules, quizMap, courseId]);

  const nextDue = useMemo(() => {
    const now = new Date();
    const assignmentCandidates = assignments
      .map((assignment) => getAssignmentCandidate(assignment))
      .filter((item): item is NextDueCandidate => Boolean(item));
    const quizCandidates = quizzes
      .map((quiz) => getQuizCandidate(quiz, now))
      .filter((item): item is NextDueCandidate => Boolean(item));
    const candidates = [...assignmentCandidates, ...quizCandidates];

    return selectNextEvent(candidates, now, (item) => item.date);
  }, [assignments, quizzes]);

  const quizSummary = useMemo(() => {
    const now = new Date();
    const total = quizzes.length;
    const completed = quizzes.filter(
      (quiz) => quiz.attempt?.completed_at
    ).length;
    const inProgress = quizzes.filter(
      (quiz) => quiz.attempt && !quiz.attempt.completed_at
    ).length;

    const candidates = quizzes
      .filter((quiz) => !quiz.attempt?.completed_at)
      .map((quiz) => {
        const event = getQuizEvent(quiz, now);
        if (!event) return null;
        return { quiz, eventDate: event.eventDate, label: event.label };
      })
      .filter(
        (
          value
        ): value is {
          quiz: StudentQuiz;
          eventDate: Date;
          label: "opens" | "closes";
        } => Boolean(value)
      );

    const nextQuiz = selectNextEvent(candidates, now, (item) => item.eventDate);

    if (!nextQuiz) {
      return {
        total,
        completed,
        inProgress,
        nextQuiz: null,
      };
    }

    const quizStatus = getQuizStatus(nextQuiz.quiz, now);
    const actionLabel = getQuizAction(nextQuiz.quiz, now, quizStatus);
    const actionHref =
      quizStatus === "completed"
        ? `/student/courses/${courseId}/quizzes/${nextQuiz.quiz.id}/results`
        : `/student/courses/${courseId}/quizzes/${nextQuiz.quiz.id}`;

    const relative = formatRelativeTime(nextQuiz.eventDate, now);
    const timeLabel = relative.isOverdue
      ? nextQuiz.label === "opens"
        ? `Opened ${relative.label} ago`
        : `Closed ${relative.label} ago`
      : nextQuiz.label === "opens"
      ? `Opens in ${relative.label}`
      : `Closes in ${relative.label}`;

    return {
      total,
      completed,
      inProgress,
      nextQuiz: {
        title: nextQuiz.quiz.title,
        status: quizStatus,
        timeLabel,
        dateLabel: formatDate(nextQuiz.eventDate.toISOString()),
        actionLabel,
        actionHref,
        progressLabel:
          nextQuiz.quiz.question_count > 0
            ? `${nextQuiz.quiz.answered_count}/${nextQuiz.quiz.question_count} answered`
            : "Questions TBD",
      },
    };
  }, [quizzes, courseId]);

  const nextDueContent = useMemo(() => {
    if (!nextDue) {
      return {
        title: "No upcoming deadlines",
        meta: "You are all caught up.",
        isOverdue: false,
      };
    }

    const now = new Date();
    const relative = formatRelativeTime(nextDue.date, now);
    const prefix =
      nextDue.label === "due"
        ? "Due"
        : nextDue.label === "opens"
        ? "Opens"
        : "Closes";
    const timeLabel = relative.isOverdue
      ? nextDue.label === "due"
        ? `Overdue by ${relative.label}`
        : `${prefix} ${relative.label} ago`
      : `${prefix} in ${relative.label}`;

    return {
      title: `${nextDue.kind === "assignment" ? "Assignment" : "Quiz"}: ${
        nextDue.title
      }`,
      meta: `${timeLabel} - ${formatDate(nextDue.date.toISOString())}`,
      isOverdue: relative.isOverdue,
    };
  }, [nextDue]);

  const ringStyle = {
    "--progress": progressValue,
  } as CSSProperties;

  const assignmentNow = new Date();

  return (
    <div className={styles.page}>
      <Header />
      <main className={styles.main}>
        <div className={styles.container}>
          <nav className={styles.breadcrumb}>
            <Link href="/student/courses" className={styles.breadcrumbLink}>
              <LuArrowLeft size={18} />
              <span>Courses</span>
            </Link>
            <span className={styles.breadcrumbSeparator}>/</span>
            <span className={styles.breadcrumbCurrent}>
              {course?.code ?? "Course"}
            </span>
          </nav>

          {errorMessage && <div className={styles.alert}>{errorMessage}</div>}

          {isLoading ? (
            <div className={styles.loadingState}>Loading course...</div>
          ) : !courseData || !course ? (
            <div className={styles.emptyState}>Course not found.</div>
          ) : (
            <>
              <section className={styles.header}>
                <div className={styles.headerMain}>
                  <div className={styles.badges}>
                    <span className={styles.code}>{course.code}</span>
                    <span className={styles.semester}>
                      {course.semester ?? "Semester TBD"}
                    </span>
                  </div>
                  <h1 className={styles.title}>{course.name}</h1>
                  {course.description && (
                    <p className={styles.description}>{course.description}</p>
                  )}
                  <div className={styles.instructorInfo}>
                    <span className={styles.instructorLabel}>Instructor</span>
                    <div className={styles.instructorDetails}>
                      <span className={styles.instructorName}>
                        {instructor?.full_name ?? "Instructor TBD"}
                      </span>
                      {instructor?.email && (
                        <a
                          className={styles.instructorEmail}
                          href={`mailto:${instructor.email}`}
                        >
                          <LuMail size={14} />
                          {instructor.email}
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                <div className={styles.headerStats}>
                  <div className={styles.progressCard}>
                    <div className={styles.progressRing} style={ringStyle}>
                      <div className={styles.progressInner}>
                        <span className={styles.progressValue}>
                          {progressValue}%
                        </span>
                      </div>
                    </div>
                    <div className={styles.progressLabel}>Completion</div>
                  </div>

                  <div className={styles.statCard}>
                    <span className={styles.statLabel}>Grade to date</span>
                    <span className={styles.statValue}>
                      {finalGrade !== null
                        ? `${numericToLetterGrade(
                            finalGrade
                          )} (${formatNumericGrade(finalGrade)})`
                        : "No grade yet"}
                    </span>
                    <span className={styles.statMeta}>
                      Based on completed work
                    </span>
                  </div>

                  <div className={styles.statCard}>
                    <span className={styles.statLabel}>
                      <LuCalendarClock size={16} />
                      Next due
                    </span>
                    <span
                      className={`${styles.statValue} ${
                        nextDueContent.isOverdue ? styles.statValueOverdue : ""
                      }`}
                    >
                      {nextDueContent.title}
                    </span>
                    <span className={styles.statMeta}>
                      {nextDueContent.meta}
                    </span>
                  </div>
                </div>
              </section>

              <div className={styles.contentLayout}>
                <div className={styles.mainColumn}>
                  <ModuleTimelineSection
                    moduleItems={moduleItems}
                    moduleCount={modules.length}
                  />

                  <section className={styles.section}>
                    <div className={styles.sectionHeader}>
                      <div className={styles.sectionTitleRow}>
                        <h2 className={styles.sectionTitle}>Assignments</h2>
                        <span className={styles.sectionCount}>
                          {assignments.length}
                        </span>
                      </div>
                      <Link
                        href={`/student/courses/${courseId}/assignments`}
                        className={styles.sectionAction}
                      >
                        View all
                        <LuArrowRight size={16} />
                      </Link>
                    </div>

                    <div className={styles.assignmentList}>
                      {assignmentsSorted.length === 0 ? (
                        <div className={styles.sectionEmpty}>
                          No assignments published yet.
                        </div>
                      ) : (
                        assignmentsSorted.slice(0, 4).map((assignment) => {
                          const {
                            statusClass,
                            statusLabel,
                            actionLabel,
                            actionHref,
                            timeLabel,
                            dateLabel,
                          } = getAssignmentCardMeta(
                            assignment,
                            assignmentNow,
                            courseId
                          );

                          return (
                            <div
                              key={assignment.id}
                              className={styles.assignmentCard}
                            >
                              <div className={styles.assignmentHeader}>
                                <div className={styles.assignmentInfo}>
                                  <h3 className={styles.assignmentTitle}>
                                    {assignment.title}
                                  </h3>
                                  <div className={styles.assignmentMeta}>
                                    <span>{timeLabel}</span>
                                    <span className={styles.assignmentDate}>
                                      {dateLabel}
                                    </span>
                                  </div>
                                </div>
                                <span
                                  className={`${styles.statusBadge} ${statusClass}`}
                                >
                                  {statusLabel}
                                </span>
                              </div>
                              <div className={styles.assignmentFooter}>
                                <span className={styles.assignmentStatus}>
                                  Status: {statusLabel}
                                </span>
                                <Link
                                  href={actionHref}
                                  className={styles.actionButton}
                                >
                                  {actionLabel}
                                  <LuArrowRight size={14} />
                                </Link>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </section>

                  <section className={styles.section}>
                    <div className={styles.sectionHeader}>
                      <div className={styles.sectionTitleRow}>
                        <h2 className={styles.sectionTitle}>Quizzes</h2>
                        <span className={styles.sectionCount}>
                          {quizzes.length}
                        </span>
                      </div>
                      <Link
                        href={`/student/courses/${courseId}/quizzes`}
                        className={styles.sectionAction}
                      >
                        View all
                        <LuArrowRight size={16} />
                      </Link>
                    </div>

                    <div className={styles.quizCard}>
                      <div className={styles.quizStatsRow}>
                        <div className={styles.quizStat}>
                          <span className={styles.quizStatLabel}>
                            Completed
                          </span>
                          <span className={styles.quizStatValue}>
                            {quizSummary.completed}/{quizSummary.total}
                          </span>
                        </div>
                        <div className={styles.quizStat}>
                          <span className={styles.quizStatLabel}>
                            In progress
                          </span>
                          <span className={styles.quizStatValue}>
                            {quizSummary.inProgress}
                          </span>
                        </div>
                      </div>

                      {quizSummary.nextQuiz ? (
                        <div className={styles.quizNext}>
                          <div className={styles.quizNextInfo}>
                            <h3 className={styles.quizNextTitle}>
                              {quizSummary.nextQuiz.title}
                            </h3>
                            <div className={styles.quizNextMeta}>
                              <span
                                className={`${styles.statusBadge} ${
                                  quizSummary.nextQuiz.status === "completed"
                                    ? styles.statusCompleted
                                    : quizSummary.nextQuiz.status === "overdue"
                                    ? styles.statusOverdue
                                    : styles.statusUpcoming
                                }`}
                              >
                                {quizSummary.nextQuiz.status === "completed"
                                  ? "Completed"
                                  : quizSummary.nextQuiz.status === "overdue"
                                  ? "Closed"
                                  : "Upcoming"}
                              </span>
                              <span>{quizSummary.nextQuiz.timeLabel}</span>
                              <span className={styles.quizNextDate}>
                                {quizSummary.nextQuiz.dateLabel}
                              </span>
                              <span className={styles.quizNextProgress}>
                                {quizSummary.nextQuiz.progressLabel}
                              </span>
                            </div>
                          </div>
                          <Link
                            href={quizSummary.nextQuiz.actionHref}
                            className={styles.actionButton}
                          >
                            {quizSummary.nextQuiz.actionLabel}
                            <LuArrowRight size={14} />
                          </Link>
                        </div>
                      ) : (
                        <div className={styles.sectionEmpty}>
                          No upcoming quizzes.
                        </div>
                      )}
                    </div>
                  </section>
                </div>

                <CourseDetailSidebar
                  courseId={courseId}
                  moduleItems={moduleItems}
                  slideDecks={slideDecks}
                  assignments={assignments}
                  modules={modules}
                />
              </div>
            </>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
