"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import styles from "@/styles/instructor-submissions.module.css";
import {
  LuSearch,
  LuFileText,
  LuCheck,
  LuClock,
  LuChevronRight,
  LuUser,
  LuBookOpen,
} from "react-icons/lu";
import { useAuth } from "@/context/AuthContext";
import { formatDate, formatTimeAgo } from "@/utils/generalUtils";
import type { InstructorSubmissionItem } from "@/types/serviceTypes";

type FilterType = "all" | "assignments" | "quizzes";

export default function InstructorSubmissions() {
  const [submissions, setSubmissions] = useState<InstructorSubmissionItem[]>(
    []
  );
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterType>("all");
  const [isLoading, setIsLoading] = useState(true);

  const { user } = useAuth();
  const instructorId = user?.id || null;

  useEffect(() => {
    if (!instructorId) return;
    (async function () {
      try {
        setIsLoading(true);
        const response = await fetch(
          `/api/instructor/submissions?instructorId=${instructorId}`
        );
        const data = await response.json();

        if (response.status !== 200) {
          throw new Error("Failed to fetch submissions");
        }
        setSubmissions(data);
      } catch (error) {
        console.error("Error fetching submissions:", error);
      } finally {
        setIsLoading(false);
      }
    })();
  }, [instructorId]);

  // Slightly more complex filter logic, will need a function for it, useMemo might not be good here but I just want to use this hook I never do ;)
  const filteredSubmissions = useMemo(() => {
    let filtered = submissions;

    if (filter === "assignments") {
      filtered = filtered.filter((item) => item.type === "assignment");
    } else if (filter === "quizzes") {
      filtered = filtered.filter((item) => item.type === "quiz");
    }

    if (search) {
      const query = search.toLowerCase();
      filtered = filtered.filter(
        (item) =>
          item.student_name?.toLowerCase().includes(query) ||
          item.course_code?.toLowerCase().includes(query) ||
          item.course_name?.toLowerCase().includes(query) ||
          item.assignment_title?.toLowerCase().includes(query) ||
          item.quiz_title?.toLowerCase().includes(query)
      );
    }

    return filtered;
  }, [submissions, search, filter]);

  const getActionHref = (item: InstructorSubmissionItem) => {
    if (item.type === "assignment" && item.assignment_id) {
      return `/instructor/submissions/${item.id}`;
    }
    if (item.type === "quiz" && item.quiz_module_id) {
      return `/instructor/courses/${item.course_id}/quiz/${item.quiz_module_id}/submissions`;
    }
    return "#";
  };

  const getTitle = (item: InstructorSubmissionItem) => {
    return item.type === "assignment" ? item.assignment_title : item.quiz_title;
  };

  const getDateDisplay = (item: InstructorSubmissionItem) => {
    const date = item.submitted_at || item.completed_at;
    if (!date) return "—";
    return formatDate(date);
  };

  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <div className={styles.container}>
          <div className={styles.header}>
            <div>
              <h1 className={styles.title}>Submissions & Quiz Attempts</h1>
              <p className={styles.subtitle}>
                Review and grade student submissions and quiz attempts across
                all your courses.
              </p>
            </div>
          </div>

          <div className={styles.controls}>
            <div className={styles.filterGroup}>
              <button
                className={`${styles.filterButton} ${
                  filter === "all" ? styles.filterButtonActive : ""
                }`}
                onClick={() => setFilter("all")}
              >
                All
              </button>
              <button
                className={`${styles.filterButton} ${
                  filter === "assignments" ? styles.filterButtonActive : ""
                }`}
                onClick={() => setFilter("assignments")}
              >
                Assignments
              </button>
              <button
                className={`${styles.filterButton} ${
                  filter === "quizzes" ? styles.filterButtonActive : ""
                }`}
                onClick={() => setFilter("quizzes")}
              >
                Quizzes
              </button>
            </div>
            <div className={styles.searchWrapper}>
              <LuSearch className={styles.searchIcon} size={18} />
              <input
                type="text"
                placeholder="Search by student, course, or title..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={styles.searchInput}
              />
            </div>
          </div>

          <div className={styles.card}>
            {isLoading ? (
              <div className={styles.loadingState}>
                <p>Loading submissions...</p>
              </div>
            ) : filteredSubmissions.length === 0 ? (
              <div className={styles.emptyState}>
                <LuFileText size={48} />
                <h2 className={styles.emptyTitle}>No submissions found</h2>
                <p className={styles.emptyText}>
                  {search || filter !== "all"
                    ? "Try adjusting your search or filters."
                    : "No submissions or quiz attempts yet."}
                </p>
              </div>
            ) : (
              <div className={styles.tableWrapper}>
                <table className={styles.table}>
                  <thead>
                    <tr className={styles.tableHeaderRow}>
                      <th
                        className={`${styles.tableHeader} ${styles.alignLeft}`}
                      >
                        Type
                      </th>
                      <th
                        className={`${styles.tableHeader} ${styles.alignLeft}`}
                      >
                        Title
                      </th>
                      <th
                        className={`${styles.tableHeader} ${styles.alignLeft}`}
                      >
                        Student
                      </th>
                      <th
                        className={`${styles.tableHeader} ${styles.alignLeft}`}
                      >
                        Course
                      </th>
                      <th
                        className={`${styles.tableHeader} ${styles.alignLeft}`}
                      >
                        Submitted
                      </th>
                      <th
                        className={`${styles.tableHeader} ${styles.alignRight}`}
                      ></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSubmissions.map((item) => (
                      <tr
                        key={`${item.type}-${item.id}`}
                        className={styles.tableRow}
                      >
                        <td
                          className={`${styles.tableCell} ${styles.alignLeft}`}
                        >
                          <div className={styles.typeCell}>
                            {item.type === "assignment" ? (
                              <LuFileText
                                className={styles.typeIcon}
                                size={18}
                              />
                            ) : (
                              <LuCheck className={styles.typeIcon} size={18} />
                            )}
                            <span className={styles.typeLabel}>
                              {item.type === "assignment"
                                ? "Assignment"
                                : "Quiz"}
                            </span>
                          </div>
                        </td>
                        <td
                          className={`${styles.tableCell} ${styles.alignLeft}`}
                        >
                          <div className={styles.titleCell}>
                            <p className={styles.titleText}>
                              {getTitle(item) || "Untitled"}
                            </p>
                            {item.type === "assignment" &&
                              item.assignment_due_date && (
                                <span className={styles.dueDate}>
                                  Due {formatDate(item.assignment_due_date)}
                                </span>
                              )}
                          </div>
                        </td>
                        <td
                          className={`${styles.tableCell} ${styles.alignLeft}`}
                        >
                          <div className={styles.studentCell}>
                            <LuUser size={16} />
                            <span>
                              {item.student_name || "Unknown Student"}
                            </span>
                          </div>
                        </td>
                        <td
                          className={`${styles.tableCell} ${styles.alignLeft}`}
                        >
                          <div className={styles.courseCell}>
                            <LuBookOpen size={16} />
                            <div>
                              <span className={styles.courseCode}>
                                {item.course_code || "—"}
                              </span>
                              {item.course_name && (
                                <span className={styles.courseName}>
                                  {item.course_name}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td
                          className={`${styles.tableCell} ${styles.alignLeft}`}
                        >
                          <div className={styles.dateCell}>
                            <LuClock size={14} />
                            <span>{getDateDisplay(item)}</span>
                            {(item.submitted_at || item.completed_at) && (
                              <span className={styles.timeAgo}>
                                {formatTimeAgo(
                                  item.submitted_at || item.completed_at || null
                                )}
                              </span>
                            )}
                          </div>
                        </td>
                        <td
                          className={`${styles.tableCell} ${styles.alignRight}`}
                        >
                          <Link
                            href={getActionHref(item)}
                            className={styles.actionButton}
                          >
                            <span>
                              {item.type === "assignment" ? "Review" : "View"}
                            </span>
                            <LuChevronRight size={16} />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
