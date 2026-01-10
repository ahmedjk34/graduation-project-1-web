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
import { ModuleTimelineSection } from "./ModuleTimelineSection";
import type { StudentCourseDetail } from "@/types/serviceTypes";
import { clampNumber } from "@/utils/generalUtils";
import {
  buildModuleTimeline,
  buildAssignmentCard,
  buildQuizSummary,
  getNextDueItems,
  selectNextEvent,
  getNextDueContent,
} from "@/utils/studentStatusHelpers";
import { formatGradeLabel } from "@/utils/uiUtils";
import {
  LuArrowLeft,
  LuArrowRight,
  LuCalendarClock,
  LuMail,
} from "react-icons/lu";

const STATUS_CLASSES = {
  completed: styles.statusCompleted,
  overdue: styles.statusOverdue,
  upcoming: styles.statusUpcoming,
};

export default function StudentCourseDetailPage() {
  const params = useParams();
  const courseId = params.courseId as string;
  const { user } = useAuth();
  const studentId = user?.id ?? null;

  const [courseData, setCourseData] = useState<StudentCourseDetail | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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

  // Destructure with defaults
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

  // Derived data
  const progressValue = clampNumber(Math.round(rawProgress ?? 0), 0, 100);
  const moduleItems = useMemo(
    () => buildModuleTimeline(modules, quizzes, courseId),
    [modules, quizzes, courseId]
  );
  const quizSummary = useMemo(
    () => buildQuizSummary(quizzes, courseId),
    [quizzes, courseId]
  );

  const nextDueContent = useMemo(() => {
    const now = new Date();
    const candidates = getNextDueItems(assignments, quizzes, now);
    const nextDue = selectNextEvent(candidates, now, (i) => i.date);
    return getNextDueContent(nextDue);
  }, [assignments, quizzes]);

  const assignmentsSorted = useMemo(() => {
    return [...assignments].sort((a, b) => {
      const aTime = a.due_date ? new Date(a.due_date).getTime() : Infinity;
      const bTime = b.due_date ? new Date(b.due_date).getTime() : Infinity;
      return aTime - bTime;
    });
  }, [assignments]);

  const ringStyle = { "--progress": progressValue } as CSSProperties;

  return (
    <div className={styles.page}>
      <Header />
      <main className={styles.main}>
        <div className={styles.container}>
          {/* Breadcrumb */}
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
              {/* Header Section */}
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
                      {formatGradeLabel(finalGrade)}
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

              {/* Content Layout */}
              <div className={styles.contentLayout}>
                <div className={styles.mainColumn}>
                  <ModuleTimelineSection
                    moduleItems={moduleItems}
                    moduleCount={modules.length}
                  />

                  {/* Assignments Section */}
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
                          const card = buildAssignmentCard(
                            assignment,
                            courseId,
                            STATUS_CLASSES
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
                                    <span>{card.timeLabel}</span>
                                    <span className={styles.assignmentDate}>
                                      {card.dateLabel}
                                    </span>
                                  </div>
                                </div>
                                <span
                                  className={`${styles.statusBadge} ${card.statusClass}`}
                                >
                                  {card.statusLabel}
                                </span>
                              </div>
                              <div className={styles.assignmentFooter}>
                                <span className={styles.assignmentStatus}>
                                  Status: {card.statusLabel}
                                </span>
                                <Link
                                  href={card.actionHref}
                                  className={styles.actionButton}
                                >
                                  {card.actionLabel}
                                  <LuArrowRight size={14} />
                                </Link>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </section>

                  {/* Quizzes Section */}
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
                  quizzes={quizzes}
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
