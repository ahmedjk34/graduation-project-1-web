"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import styles from "@/styles/instructor-submissions.module.css";
import {
  LuArrowLeft,
  LuCheck,
  LuClock,
  LuUser,
  LuChevronRight,
  LuSparkles,
  LuEye,
} from "react-icons/lu";
import { useAuth } from "@/context/AuthContext";
import { formatDate } from "@/utils/generalUtils";
import axios from "axios";

type Submission = {
  id: string;
  student_id: string;
  student_name: string | null;
  student_email: string | null;
  started_at: string;
  completed_at: string | null;
  score: number | null;
  max_score: number | null;
  show_results: boolean;
  status: "in_progress" | "needs_grading" | "graded";
};

export default function InstructorQuizSubmissionsPage() {
  const params = useParams();
  const router = useRouter();
  const courseId = params.courseId as string;
  const quizId = params.quizId as string;
  const { user } = useAuth();
  const instructorId = user?.id ?? null;

  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [quizTitle, setQuizTitle] = useState<string>("");
  const [autoGrading, setAutoGrading] = useState(false);
  const [showingAll, setShowingAll] = useState(false);

  useEffect(() => {
    if (!instructorId) return;

    (async function loadSubmissions() {
      try {
        setLoading(true);
        const [submissionsRes, quizRes] = await Promise.all([
          axios.get(
            `/api/instructor/courses/${courseId}/quiz/${quizId}/submissions?instructorId=${instructorId}`
          ),
          axios.get(
            `/api/instructor/courses/${courseId}/quiz/${quizId}?instructorId=${instructorId}`
          ),
        ]);

        setSubmissions(submissionsRes.data);
        setQuizTitle(quizRes.data.module?.title || "Quiz");
      } catch (error) {
        console.error("Error loading submissions:", error);
      } finally {
        setLoading(false);
      }
    })();
  }, [courseId, quizId, instructorId]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "graded":
        return (
          <span className={`${styles.statusTag} ${styles.tagSuccess}`}>
            Graded
          </span>
        );
      case "needs_grading":
        return (
          <span className={`${styles.statusTag} ${styles.tagWarning}`}>
            Needs Grading
          </span>
        );
      case "in_progress":
        return (
          <span className={`${styles.statusTag} ${styles.tagMuted}`}>
            In Progress
          </span>
        );
      default:
        return null;
    }
  };

  const gradedCount = submissions.filter((s) => s.status === "graded").length;
  const needsGradingCount = submissions.filter(
    (s) => s.status === "needs_grading"
  ).length;
  const inProgressCount = submissions.filter(
    (s) => s.status === "in_progress"
  ).length;

  const handleAutoGrade = async () => {
    if (!instructorId) return;

    const submissionsToGrade = submissions.filter(
      (s) => s.status === "needs_grading" && s.completed_at !== null
    );

    if (submissionsToGrade.length === 0) {
      alert("No submissions need grading.");
      return;
    }

    setAutoGrading(true);

    try {
      // Mock API call with delay
      await new Promise((resolve) => setTimeout(resolve, 1500));

      // Process each submission
      const updatedSubmissions = [...submissions];

      for (const submission of submissionsToGrade) {
        try {
          // Fetch attempt details
          const attemptResponse = await axios.get(
            `/api/instructor/courses/${courseId}/quiz/${quizId}/attempt/${submission.id}?instructorId=${instructorId}`
          );

          const attemptData = attemptResponse.data;
          const shortAnswerQuestions = attemptData.questions.filter(
            (q: any) => q.question_type === "short_answer" && q.answer
          );

          if (shortAnswerQuestions.length === 0) continue;

          // Generate random grades for short answer questions
          const shortAnswerGrades = shortAnswerQuestions.map((q: any) => {
            const maxPoints = q.points;
            // Generate random grade that is a multiple of 0.5, between 0 and maxPoints
            const possibleGrades = [];
            for (let i = 0; i <= maxPoints * 2; i++) {
              possibleGrades.push(i * 0.5);
            }
            const randomGrade =
              possibleGrades[Math.floor(Math.random() * possibleGrades.length)];

            return {
              question_id: q.id,
              points_earned: randomGrade,
              is_correct: randomGrade === maxPoints ? true : randomGrade === 0 ? false : null,
            };
          });

          // Calculate total score including all questions
          let totalPoints = 0;
          let maxScore = 0;
          
          for (const question of attemptData.questions) {
            maxScore += question.points;
            
            if (question.question_type === "short_answer") {
              // Use the newly generated grade for short answer questions
              const grade = shortAnswerGrades.find(
                (g: any) => g.question_id === question.id
              );
              totalPoints += grade?.points_earned || 0;
            } else {
              // Use existing points for auto-graded questions
              totalPoints += question.answer?.points_earned || 0;
            }
          }

          // Update local state (no DB persistence)
          const submissionIndex = updatedSubmissions.findIndex(
            (s) => s.id === submission.id
          );
          if (submissionIndex !== -1) {
            updatedSubmissions[submissionIndex] = {
              ...updatedSubmissions[submissionIndex],
              score: totalPoints,
              max_score: maxScore,
              status: "graded" as const,
            };
          }
        } catch (error) {
          console.error(
            `Error auto-grading submission ${submission.id}:`,
            error
          );
        }
      }

      setSubmissions(updatedSubmissions);
    } catch (error) {
      console.error("Error during auto-grading:", error);
      alert("An error occurred during auto-grading.");
    } finally {
      setAutoGrading(false);
    }
  };

  const handleShowAll = async () => {
    if (!instructorId) return;

    const submissionsToUpdate = submissions.filter(
      (s) => s.completed_at !== null && !s.show_results
    );

    if (submissionsToUpdate.length === 0) {
      alert("All submissions already have results shown to students.");
      return;
    }

    setShowingAll(true);

    try {
      // Update each submission's show_results flag
      const updatePromises = submissionsToUpdate.map(async (submission) => {
        try {
          // Fetch attempt details to get current grades
          const attemptResponse = await axios.get(
            `/api/instructor/courses/${courseId}/quiz/${quizId}/attempt/${submission.id}?instructorId=${instructorId}`
          );

          const attemptData = attemptResponse.data;
          
          // Prepare grades array (required for the PATCH endpoint)
          const grades = attemptData.questions.map((q: any) => ({
            question_id: q.id,
            points_earned: q.answer?.points_earned ?? null,
            is_correct: q.answer?.is_correct ?? null,
          }));

          // Update show_results to true
          await axios.patch(
            `/api/instructor/courses/${courseId}/quiz/${quizId}/attempt/${submission.id}`,
            {
              instructorId,
              grades,
              showResults: true,
            }
          );

          return submission.id;
        } catch (error) {
          console.error(
            `Error updating show_results for submission ${submission.id}:`,
            error
          );
          return null;
        }
      });

      await Promise.all(updatePromises);

      // Update local state
      const updatedSubmissions = submissions.map((s) => ({
        ...s,
        show_results: s.completed_at !== null ? true : s.show_results,
      }));

      setSubmissions(updatedSubmissions);
    } catch (error) {
      console.error("Error during show all:", error);
      alert("An error occurred while showing results to all students.");
    } finally {
      setShowingAll(false);
    }
  };

  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <div className={styles.container}>
          <div style={{ marginBottom: "2rem" }}>
            <Link
              href={`/instructor/courses/${courseId}`}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem",
                color: "var(--muted-foreground)",
                textDecoration: "none",
                marginBottom: "1rem",
              }}
            >
              <LuArrowLeft size={16} />
              Back to Course
            </Link>
          </div>

          <div className={styles.header}>
            <div>
              <h1 className={styles.title}>{quizTitle} - Submissions</h1>
              <p className={styles.subtitle}>
                Review and grade student quiz attempts. {needsGradingCount > 0 && (
                  <span style={{ color: "var(--warning-color)", fontWeight: 500 }}>
                    {needsGradingCount} attempt{needsGradingCount !== 1 ? "s" : ""} need{needsGradingCount === 1 ? "s" : ""} grading.
                  </span>
                )}
              </p>
            </div>
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
              {needsGradingCount > 0 && (
                <button
                  onClick={handleAutoGrade}
                  disabled={autoGrading}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.5rem",
                    padding: "0.625rem 1.25rem",
                    borderRadius: "0.5rem",
                    backgroundColor: "var(--primary)",
                    color: "var(--primary-foreground)",
                    border: "none",
                    fontSize: "0.875rem",
                    fontWeight: 500,
                    cursor: autoGrading ? "not-allowed" : "pointer",
                    opacity: autoGrading ? 0.7 : 1,
                    transition: "all 0.2s ease",
                  }}
                >
                  {autoGrading ? (
                    <>
                      <LuClock className={styles.loadingSpinner} size={16} />
                      <span>Auto-Grading...</span>
                    </>
                  ) : (
                    <>
                      <LuSparkles size={16} />
                      <span>Auto-Grade All</span>
                    </>
                  )}
                </button>
              )}
              {submissions.filter((s) => s.completed_at !== null && !s.show_results).length > 0 && (
                <button
                  onClick={handleShowAll}
                  disabled={showingAll}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.5rem",
                    padding: "0.625rem 1.25rem",
                    borderRadius: "0.5rem",
                    backgroundColor: "var(--card)",
                    color: "var(--foreground)",
                    border: "1px solid var(--border)",
                    fontSize: "0.875rem",
                    fontWeight: 500,
                    cursor: showingAll ? "not-allowed" : "pointer",
                    opacity: showingAll ? 0.7 : 1,
                    transition: "all 0.2s ease",
                  }}
                >
                  {showingAll ? (
                    <>
                      <LuClock className={styles.loadingSpinner} size={16} />
                      <span>Updating...</span>
                    </>
                  ) : (
                    <>
                      <LuEye size={16} />
                      <span>Show All</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          <div style={{ 
            display: "grid", 
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", 
            gap: "1.5rem", 
            marginBottom: "2rem" 
          }}>
            <div style={{ 
              padding: "1.5rem", 
              backgroundColor: "var(--card)", 
              borderRadius: "0.5rem", 
              border: "1px solid var(--border)" 
            }}>
              <div style={{ fontSize: "2rem", fontWeight: 700, marginBottom: "0.5rem" }}>
                {submissions.length}
              </div>
              <div style={{ color: "var(--muted-foreground)", fontSize: "0.875rem" }}>
                Total Attempts
              </div>
            </div>
            <div style={{ 
              padding: "1.5rem", 
              backgroundColor: "var(--card)", 
              borderRadius: "0.5rem", 
              border: "1px solid var(--border)" 
            }}>
              <div style={{ fontSize: "2rem", fontWeight: 700, marginBottom: "0.5rem" }}>
                {gradedCount}
              </div>
              <div style={{ color: "var(--muted-foreground)", fontSize: "0.875rem" }}>
                Graded
              </div>
            </div>
            <div style={{ 
              padding: "1.5rem", 
              backgroundColor: "var(--card)", 
              borderRadius: "0.5rem", 
              border: "1px solid var(--border)" 
            }}>
              <div style={{ fontSize: "2rem", fontWeight: 700, marginBottom: "0.5rem" }}>
                {needsGradingCount}
              </div>
              <div style={{ color: "var(--muted-foreground)", fontSize: "0.875rem" }}>
                Needs Grading
              </div>
            </div>
            <div style={{ 
              padding: "1.5rem", 
              backgroundColor: "var(--card)", 
              borderRadius: "0.5rem", 
              border: "1px solid var(--border)" 
            }}>
              <div style={{ fontSize: "2rem", fontWeight: 700, marginBottom: "0.5rem" }}>
                {inProgressCount}
              </div>
              <div style={{ color: "var(--muted-foreground)", fontSize: "0.875rem" }}>
                In Progress
              </div>
            </div>
          </div>

          <div className={styles.card}>
            {loading ? (
              <div className={styles.loadingState}>
                <p>Loading submissions...</p>
              </div>
            ) : submissions.length === 0 ? (
              <div className={styles.emptyState}>
                <LuCheck size={48} />
                <h2 className={styles.emptyTitle}>No submissions yet</h2>
                <p className={styles.emptyText}>
                  Students haven't started this quiz yet.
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
                        Student
                      </th>
                      <th
                        className={`${styles.tableHeader} ${styles.alignLeft}`}
                      >
                        Started At
                      </th>
                      <th
                        className={`${styles.tableHeader} ${styles.alignLeft}`}
                      >
                        Completed At
                      </th>
                      <th
                        className={`${styles.tableHeader} ${styles.alignLeft}`}
                      >
                        Score
                      </th>
                      <th
                        className={`${styles.tableHeader} ${styles.alignLeft}`}
                      >
                        Status
                      </th>
                      <th
                        className={`${styles.tableHeader} ${styles.alignRight}`}
                      ></th>
                    </tr>
                  </thead>
                  <tbody>
                    {submissions.map((submission) => (
                      <tr
                        key={submission.id}
                        className={styles.tableRow}
                        onClick={() =>
                          router.push(
                            `/instructor/courses/${courseId}/quiz/${quizId}/attempt/${submission.id}`
                          )
                        }
                        style={{ cursor: "pointer" }}
                      >
                        <td
                          className={`${styles.tableCell} ${styles.alignLeft}`}
                        >
                          <div className={styles.studentCell}>
                            <LuUser size={16} />
                            <span>
                              {submission.student_name || "Unknown Student"}
                            </span>
                          </div>
                        </td>
                        <td
                          className={`${styles.tableCell} ${styles.alignLeft}`}
                        >
                          <span className={styles.muted}>
                            {formatDate(submission.started_at)}
                          </span>
                        </td>
                        <td
                          className={`${styles.tableCell} ${styles.alignLeft}`}
                        >
                          <span className={styles.muted}>
                            {submission.completed_at
                              ? formatDate(submission.completed_at)
                              : "—"}
                          </span>
                        </td>
                        <td
                          className={`${styles.tableCell} ${styles.alignLeft}`}
                        >
                          {submission.score !== null &&
                          submission.max_score !== null ? (
                            <span className={styles.gradeText}>
                              {submission.score} / {submission.max_score}
                            </span>
                          ) : (
                            <span className={styles.muted}>—</span>
                          )}
                        </td>
                        <td
                          className={`${styles.tableCell} ${styles.alignLeft}`}
                        >
                          {getStatusBadge(submission.status)}
                        </td>
                        <td
                          className={`${styles.tableCell} ${styles.alignRight}`}
                        >
                          <LuChevronRight size={18} className={styles.muted} />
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
