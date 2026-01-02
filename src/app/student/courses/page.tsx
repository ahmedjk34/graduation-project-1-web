"use client";

import Link from "next/link";
import axios from "axios";
import { useEffect, useMemo, useState } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { useAuth } from "@/context/AuthContext";
import styles from "@/styles/student-courses.module.css";
import type { StudentCourseOverview } from "@/types/serviceTypes";
import { formatDate, formatRelativeTime } from "@/utils/generalUtils";
import { numericToLetterGrade } from "@/utils/uiUtils";
import { LuBookOpen, LuChevronRight, LuSearch } from "react-icons/lu";

function formatNumericGrade(value: number) {
  const rounded = Math.round(value * 100) / 100;
  return rounded.toString();
}

export default function StudentCourses() {
  const [courses, setCourses] = useState<StudentCourseOverview[]>([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { user } = useAuth();
  const studentId = user?.id ?? null;

  useEffect(() => {
    if (!studentId) return;

    const fetchCourses = async () => {
      try {
        setIsLoading(true);
        setErrorMessage(null);
        const response = await axios.get<StudentCourseOverview[]>(
          "/api/student/courses",
          { params: { studentId } }
        );
        setCourses(response.data);
      } catch (error) {
        console.error("Error fetching student courses:", error);
        setErrorMessage("Failed to load courses.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchCourses();
  }, [studentId]);

  const filteredCourses = useMemo(() => {
    return courses.filter((item) => {
      const query = search.toLowerCase();
      return (
        item.name.toLowerCase().includes(query) ||
        item.code.toLowerCase().includes(query)
      );
    });
  }, [courses, search]);

  return (
    <div className={styles.page}>
      <Header />

      <main className={styles.main}>
        <div className={styles.container}>
          <div className={styles.header}>
            <div>
              <h1 className={styles.title}>My Courses</h1>
              <p className={styles.subtitle}>
                Track your progress, grades, and the next deadlines across your
                active courses.
              </p>
            </div>
            <div className={styles.headerActions}>
              <Link href="/student/courses/join" className={styles.joinButton}>
                Join Course
              </Link>
            </div>
          </div>

          <div className={styles.controls}>
            <div className={styles.searchWrapper}>
              <LuSearch className={styles.searchIcon} size={18} />
              <input
                type="text"
                placeholder="Search courses by name or code..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={styles.searchInput}
              />
            </div>
          </div>

          {errorMessage && (
            <div className={styles.emptyState}>{errorMessage}</div>
          )}

          {!isLoading && filteredCourses.length === 0 ? (
            <div className={styles.emptyState}>
              <h2 className={styles.emptyTitle}>No active courses</h2>
              <p className={styles.emptyTips}>
                Join a course to see assignments, quizzes, and progress
                tracking.
              </p>
              <Link href="/student/courses/join" className={styles.emptyButton}>
                Join a Course
              </Link>
            </div>
          ) : (
            <div className={styles.card}>
              <div className={styles.tableWrapper}>
                <table className={styles.table}>
                  <thead>
                    <tr className={styles.tableHeaderRow}>
                      <th
                        className={`${styles.tableHeader} ${styles.alignLeft}`}
                      >
                        Course
                      </th>
                      <th
                        className={`${styles.tableHeader} ${styles.alignCenter}`}
                      >
                        Semester
                      </th>
                      <th
                        className={`${styles.tableHeader} ${styles.alignCenter}`}
                      >
                        Instructor
                      </th>
                      <th
                        className={`${styles.tableHeader} ${styles.alignCenter}`}
                      >
                        Progress
                      </th>
                      <th
                        className={`${styles.tableHeader} ${styles.alignCenter}`}
                      >
                        Grade
                      </th>
                      <th
                        className={`${styles.tableHeader} ${styles.alignLeft}`}
                      >
                        Next Deadline
                      </th>
                      <th
                        className={`${styles.tableHeader} ${styles.alignRight}`}
                      >
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoading ? (
                      <tr className={styles.tableRow}>
                        <td className={styles.tableCell} colSpan={7}>
                          Loading courses...
                        </td>
                      </tr>
                    ) : (
                      filteredCourses.map((course) => {
                        const { next_event, has_overdue, is_new } = course;
                        const gradeLabel =
                          course.final_grade !== null
                            ? `${numericToLetterGrade(
                                course.final_grade
                              )} (${formatNumericGrade(course.final_grade)})`
                            : "—";
                        const deadlineLabel = next_event
                          ? `${
                              next_event.kind === "assignment"
                                ? "Assignment"
                                : "Quiz"
                            }: ${next_event.title}`
                          : has_overdue
                          ? "Overdue items"
                          : "No upcoming deadlines";
                        const deadlineMeta = next_event
                          ? `${
                              next_event.label === "due"
                                ? "Due"
                                : next_event.label === "opens"
                                ? "Opens"
                                : "Closes"
                            } ${
                              formatRelativeTime(
                                new Date(next_event.date),
                                new Date()
                              ).label
                            } • ${formatDate(next_event.date)}`
                          : has_overdue
                          ? "Past due tasks need attention"
                          : "";

                        return (
                          <tr key={course.id} className={styles.tableRow}>
                            <td
                              className={`${styles.tableCell} ${styles.alignLeft}`}
                            >
                              <div className={styles.courseCell}>
                                <div className={styles.courseIcon}>
                                  <LuBookOpen size={20} />
                                </div>
                                <div>
                                  <p className={styles.courseName}>
                                    {course.name}
                                  </p>
                                  <div className={styles.courseCode}>
                                    {course.code}
                                    {(is_new || has_overdue) && (
                                      <span className={styles.badgeRow}>
                                        {is_new && (
                                          <span
                                            className={`${styles.badge} ${styles.badgeNew}`}
                                          >
                                            New
                                          </span>
                                        )}
                                        {has_overdue && (
                                          <span
                                            className={`${styles.badge} ${styles.badgeOverdue}`}
                                          >
                                            Overdue
                                          </span>
                                        )}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td
                              className={`${styles.tableCell} ${styles.alignCenter}`}
                            >
                              <span className={styles.semesterBadge}>
                                {course.semester || "—"}
                              </span>
                            </td>
                            <td
                              className={`${styles.tableCell} ${styles.alignCenter}`}
                            >
                              <span className={styles.instructorName}>
                                {course.instructor_name || "Instructor TBD"}
                              </span>
                            </td>
                            <td
                              className={`${styles.tableCell} ${styles.alignCenter}`}
                            >
                              <div className={styles.progressCell}>
                                <div className={styles.progressBar}>
                                  <div
                                    className={styles.progressFill}
                                    style={{
                                      width: `${course.progress ?? 0}%`,
                                    }}
                                  />
                                </div>
                                <span className={styles.progressText}>
                                  {course.progress ?? 0}%
                                </span>
                              </div>
                            </td>
                            <td
                              className={`${styles.tableCell} ${styles.alignCenter}`}
                            >
                              <span
                                className={
                                  course.final_grade !== null
                                    ? styles.gradeValue
                                    : styles.gradeMuted
                                }
                              >
                                {gradeLabel}
                              </span>
                            </td>
                            <td
                              className={`${styles.tableCell} ${styles.alignLeft}`}
                            >
                              <div className={styles.deadlineCell}>
                                <span className={styles.deadlineTitle}>
                                  {deadlineLabel}
                                </span>
                                {deadlineMeta && (
                                  <span
                                    className={`${styles.deadlineMeta} ${
                                      has_overdue ? styles.deadlineOverdue : ""
                                    }`}
                                  >
                                    {deadlineMeta}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td
                              className={`${styles.tableCell} ${styles.alignRight}`}
                            >
                              <Link
                                href={`/student/courses/${course.id}`}
                                className={styles.actionButton}
                              >
                                <span>Open</span>
                                <LuChevronRight size={16} />
                              </Link>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
