"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import styles from "@/styles/instructor-submission-detail.module.css";
import {
  LuArrowLeft,
  LuSave,
  LuCheck,
  LuX,
  LuUser,
  LuCalendar,
} from "react-icons/lu";
import { useAuth } from "@/context/AuthContext";
import { formatDate } from "@/utils/generalUtils";
import axios from "axios";

type QuestionWithAnswer = {
  id: string;
  question_text: string;
  question_type: "multiple_choice" | "true_false" | "short_answer";
  options: string[] | null;
  correct_answer: string;
  points: number;
  explanation: string | null;
  order_index: number;
  answer: {
    id: string;
    student_answer: string;
    is_correct: boolean | null;
    points_earned: number | null;
  } | null;
};

type AttemptData = {
  module: any;
  attempt: {
    id: string;
    student_id: string;
    started_at: string;
    completed_at: string | null;
    score: number | null;
    max_score: number | null;
    show_results: boolean;
    student: {
      id: string;
      full_name: string;
      email: string;
    };
  };
  questions: QuestionWithAnswer[];
};

export default function InstructorQuizAttemptGradingPage() {
  const params = useParams();
  const router = useRouter();
  const courseId = params.courseId as string;
  const quizId = params.quizId as string;
  const attemptId = params.attemptId as string;
  const { user } = useAuth();
  const instructorId = user?.id ?? null;

  const [data, setData] = useState<AttemptData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [grades, setGrades] = useState<
    Record<
      string,
      { points_earned: number | null; is_correct: boolean | null }
    >
  >({});
  const [questionWeights, setQuestionWeights] = useState<
    Record<string, number>
  >({});
  const [showResults, setShowResults] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!instructorId) return;

    (async function loadAttempt() {
      try {
        setLoading(true);
        const response = await axios.get(
          `/api/instructor/courses/${courseId}/quiz/${quizId}/attempt/${attemptId}?instructorId=${instructorId}`
        );

        const attemptData = response.data;
        setData(attemptData);
        setShowResults(attemptData.attempt.show_results || false);

        // Initialize grades from existing answers
        const initialGrades: Record<
          string,
          { points_earned: number | null; is_correct: boolean | null }
        > = {};
        const initialWeights: Record<string, number> = {};

        for (const q of attemptData.questions) {
          initialWeights[q.id] = q.points;
          if (q.answer) {
            initialGrades[q.id] = {
              points_earned: q.answer.points_earned,
              is_correct: q.answer.is_correct,
            };
          } else {
            initialGrades[q.id] = {
              points_earned: null,
              is_correct: null,
            };
          }
        }

        setGrades(initialGrades);
        setQuestionWeights(initialWeights);
      } catch (error) {
        console.error("Error loading attempt:", error);
        setErrorMessage("Failed to load quiz attempt");
      } finally {
        setLoading(false);
      }
    })();
  }, [courseId, quizId, attemptId, instructorId]);

  const updateGrade = (
    questionId: string,
    field: "points_earned" | "is_correct",
    value: number | boolean | null
  ) => {
    setGrades((prev) => ({
      ...prev,
      [questionId]: {
        ...prev[questionId],
        [field]: value,
      },
    }));
  };

  const updateWeight = (questionId: string, weight: number) => {
    setQuestionWeights((prev) => ({
      ...prev,
      [questionId]: weight,
    }));
  };

  const calculateTotalScore = () => {
    return Object.values(grades).reduce(
      (sum, g) => sum + (g.points_earned || 0),
      0
    );
  };

  const calculateMaxScore = () => {
    return Object.values(questionWeights).reduce((sum, w) => sum + w, 0);
  };

  const formatScore = (score: number) => {
    return score % 1 === 0 ? score.toString() : score.toFixed(1);
  };

  const handleSave = async () => {
    if (!data || !instructorId) return;

    setSaving(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const gradesArray = data.questions.map((q) => ({
        question_id: q.id,
        points_earned: grades[q.id]?.points_earned ?? null,
        is_correct: grades[q.id]?.is_correct ?? null,
      }));

      const weightsChanged = data.questions.some(
        (q) => questionWeights[q.id] !== q.points
      );

      const weightsArray = weightsChanged
        ? data.questions
            .filter((q) => questionWeights[q.id] !== q.points)
            .map((q) => ({
              question_id: q.id,
              points: questionWeights[q.id],
            }))
        : undefined;

      await axios.patch(
        `/api/instructor/courses/${courseId}/quiz/${quizId}/attempt/${attemptId}`,
        {
          instructorId,
          grades: gradesArray,
          questionWeights: weightsArray,
          showResults,
        }
      );

      setSuccessMessage("Grades saved successfully!");
      // Reload data
      const response = await axios.get(
        `/api/instructor/courses/${courseId}/quiz/${quizId}/attempt/${attemptId}?instructorId=${instructorId}`
      );
      setData(response.data);
    } catch (error: any) {
      console.error("Error saving grades:", error);
      setErrorMessage(
        error?.response?.data?.message || "Failed to save grades"
      );
    } finally {
      setSaving(false);
    }
  };

  const getAnswerStatus = (question: QuestionWithAnswer) => {
    if (!question.answer) return null;
    if (question.answer.is_correct === null) return null;
    return question.answer.is_correct ? "correct" : "incorrect";
  };

  if (loading) {
    return (
      <div className={styles.page}>
        <main className={styles.main}>
          <div className={styles.container}>Loading...</div>
        </main>
      </div>
    );
  }

  if (!data) {
    return (
      <div className={styles.page}>
        <main className={styles.main}>
          <div className={styles.container}>
            <div className={styles.errorText}>Failed to load quiz attempt</div>
          </div>
        </main>
      </div>
    );
  }

  const totalScore = calculateTotalScore();
  const maxScore = calculateMaxScore();

  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <div className={styles.container}>
          <div className={styles.topNav}>
            <Link
              href={`/instructor/courses/${courseId}/quiz/${quizId}/submissions`}
              className={styles.backLink}
            >
              <LuArrowLeft size={16} />
              Back to Submissions
            </Link>
          </div>

          <div className={styles.header}>
            <div className={styles.headerLeft}>
              <h1 className={styles.title}>
                {data.attempt.student.full_name}&apos;s Quiz Attempt
              </h1>
              <div className={styles.subtitle}>
                <span>{data.module.title}</span>
                <span>•</span>
                <span>{data.module.course_code || courseId}</span>
              </div>
              {successMessage && (
                <p className={styles.helperText}>{successMessage}</p>
              )}
              {errorMessage && (
                <p className={styles.errorText}>{errorMessage}</p>
              )}
            </div>
            <div className={styles.headerActions}>
              <button
                className={`${styles.actionButton} ${styles.primaryButton}`}
                onClick={handleSave}
                disabled={saving}
              >
                {saving ? (
                  <>
                    <LuCalendar className={styles.loadingSpinner} />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <LuSave />
                    <span>Save Grades</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className={styles.grid}>
            <div className={styles.leftColumn}>
              {/* Score Summary */}
              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <h2 className={styles.cardTitle}>Score Summary</h2>
                </div>
                <div className={styles.cardContent}>
                  <div style={{ display: "flex", gap: "2rem", alignItems: "center" }}>
                    <div>
                      <div style={{ fontSize: "0.875rem", color: "var(--muted-foreground)", marginBottom: "0.5rem" }}>
                        Current Score
                      </div>
                      <div style={{ fontSize: "2rem", fontWeight: 700, color: "var(--foreground)" }}>
                        {formatScore(totalScore)} / {formatScore(maxScore)}
                      </div>
                      {data.attempt.score !== null && data.attempt.max_score !== null && (
                        <div style={{ fontSize: "0.75rem", color: "var(--muted-foreground)", marginTop: "0.25rem" }}>
                          Saved: {formatScore(data.attempt.score)} / {formatScore(data.attempt.max_score)}
                        </div>
                      )}
                    </div>
                    <div>
                      <label
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.75rem",
                          cursor: "pointer",
                          padding: "0.75rem 1rem",
                          borderRadius: "0.5rem",
                          border: "1px solid var(--border)",
                          backgroundColor: showResults
                            ? "rgba(34, 197, 94, 0.1)"
                            : "var(--card)",
                          transition: "all 0.2s ease",
                          userSelect: "none",
                        }}
                        onMouseEnter={(e) => {
                          if (!showResults) {
                            e.currentTarget.style.backgroundColor = "var(--muted)";
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (!showResults) {
                            e.currentTarget.style.backgroundColor = "var(--card)";
                          }
                        }}
                      >
                        <div
                          style={{
                            position: "relative",
                            width: "20px",
                            height: "20px",
                            flexShrink: 0,
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={showResults}
                            onChange={(e) => setShowResults(e.target.checked)}
                            style={{
                              position: "absolute",
                              opacity: 0,
                              width: "100%",
                              height: "100%",
                              margin: 0,
                              cursor: "pointer",
                            }}
                          />
                          <div
                            style={{
                              width: "20px",
                              height: "20px",
                              border: "2px solid",
                              borderColor: showResults
                                ? "#22c55e"
                                : "var(--border)",
                              borderRadius: "4px",
                              backgroundColor: showResults
                                ? "#22c55e"
                                : "transparent",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              transition: "all 0.2s ease",
                              pointerEvents: "none",
                            }}
                          >
                            {showResults && (
                              <svg
                                width="12"
                                height="12"
                                viewBox="0 0 12 12"
                                fill="none"
                                xmlns="http://www.w3.org/2000/svg"
                              >
                                <path
                                  d="M10 3L4.5 8.5L2 6"
                                  stroke="white"
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                            )}
                          </div>
                        </div>
                        <span
                          style={{
                            fontSize: "0.875rem",
                            fontWeight: 500,
                            color: showResults
                              ? "#22c55e"
                              : "var(--foreground)",
                            transition: "color 0.2s ease",
                          }}
                        >
                          Show results to student
                        </span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              {/* Questions */}
              {data.questions.map((question, index) => {
                const status = getAnswerStatus(question);
                const answer = question.answer;
                const grade = grades[question.id] || {
                  points_earned: null,
                  is_correct: null,
                };
                const weight = questionWeights[question.id] || question.points;

                return (
                  <div
                    key={question.id}
                    className={styles.card}
                    style={{
                      borderLeft:
                        status === "correct"
                          ? "4px solid var(--success-color)"
                          : status === "incorrect"
                          ? "4px solid var(--danger-color)"
                          : "4px solid transparent",
                    }}
                  >
                    <div className={styles.cardHeader}>
                      <h2 className={styles.cardTitle}>
                        Question {index + 1} ({question.question_type.replace("_", " ")})
                      </h2>
                      <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
                        <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                          <label style={{ fontSize: "0.75rem", color: "var(--muted-foreground)" }}>
                            Weight
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={weight}
                            onChange={(e) =>
                              updateWeight(
                                question.id,
                                Math.max(1, Number(e.target.value) || 1)
                              )
                            }
                            style={{
                              width: "80px",
                              padding: "0.5rem",
                              borderRadius: "0.25rem",
                              border: "1px solid var(--border)",
                            }}
                          />
                        </div>
                      </div>
                    </div>
                    <div className={styles.cardContent}>
                      <div style={{ marginBottom: "1.5rem" }}>
                        <div
                          style={{
                            fontSize: "1.125rem",
                            fontWeight: 600,
                            marginBottom: "1rem",
                          }}
                        >
                          {question.question_text}
                        </div>

                        {question.question_type === "multiple_choice" &&
                          question.options && (
                            <div style={{ marginBottom: "1rem" }}>
                              <div
                                style={{
                                  fontSize: "0.875rem",
                                  color: "var(--muted-foreground)",
                                  marginBottom: "0.5rem",
                                }}
                              >
                                Options:
                              </div>
                              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                                {question.options.map((opt, i) => {
                                  const letter = String.fromCharCode(65 + i);
                                  const isCorrect = question.correct_answer.toUpperCase() === letter;
                                  const isSelected = answer?.student_answer === opt;
                                  return (
                                    <div
                                      key={i}
                                      style={{
                                        padding: "0.75rem",
                                        borderRadius: "0.25rem",
                                        border: "1px solid var(--border)",
                                        backgroundColor:
                                          isCorrect
                                            ? "var(--success-color)"
                                            : isSelected && !isCorrect
                                            ? "var(--danger-color)"
                                            : "transparent",
                                        color:
                                          isCorrect || (isSelected && !isCorrect)
                                            ? "white"
                                            : "var(--foreground)",
                                      }}
                                    >
                                      <strong>{letter}:</strong> {opt}
                                      {isCorrect && " (Correct)"}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                        {question.question_type === "true_false" && (
                          <div style={{ marginBottom: "1rem" }}>
                            <div
                              style={{
                                padding: "0.75rem",
                                borderRadius: "0.25rem",
                                border: "1px solid var(--border)",
                                backgroundColor:
                                  answer?.student_answer.toLowerCase() ===
                                  question.correct_answer.toLowerCase()
                                    ? "var(--success-color)"
                                    : answer?.student_answer.toLowerCase() !==
                                      question.correct_answer.toLowerCase() &&
                                      answer
                                    ? "var(--danger-color)"
                                    : "transparent",
                                color:
                                  answer?.student_answer.toLowerCase() ===
                                  question.correct_answer.toLowerCase() ||
                                  (answer?.student_answer.toLowerCase() !==
                                    question.correct_answer.toLowerCase() &&
                                    answer)
                                    ? "white"
                                    : "var(--foreground)",
                              }}
                            >
                              Student answered: <strong>{answer?.student_answer || "—"}</strong>
                              <br />
                              Correct answer: <strong>{question.correct_answer}</strong>
                            </div>
                          </div>
                        )}

                        {question.question_type === "short_answer" && (
                          <div style={{ marginBottom: "1rem" }}>
                            <div
                              style={{
                                marginBottom: "0.5rem",
                                padding: "0.75rem",
                                backgroundColor: "var(--muted)",
                                borderRadius: "0.25rem",
                                border: "1px solid var(--border)",
                              }}
                            >
                              <div
                                style={{
                                  fontSize: "0.875rem",
                                  color: "var(--muted-foreground)",
                                  marginBottom: "0.25rem",
                                  fontWeight: 500,
                                }}
                              >
                                Student Answer:
                              </div>
                              <div style={{ color: "var(--foreground)", fontWeight: 500 }}>
                                {answer?.student_answer || "—"}
                              </div>
                            </div>
                            <div
                              style={{
                                padding: "0.75rem",
                                backgroundColor: "var(--muted)",
                                borderRadius: "0.25rem",
                                border: "1px solid var(--border)",
                              }}
                            >
                              <div
                                style={{
                                  fontSize: "0.875rem",
                                  color: "var(--muted-foreground)",
                                  marginBottom: "0.25rem",
                                  fontWeight: 500,
                                }}
                              >
                                Correct Answer:
                              </div>
                              <div style={{ color: "var(--foreground)", fontWeight: 500 }}>
                                {question.correct_answer}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Grading Controls */}
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr",
                          gap: "1rem",
                          padding: "1rem",
                          backgroundColor: "var(--muted)",
                          borderRadius: "0.25rem",
                          border: "1px solid var(--border)",
                        }}
                      >
                        <div>
                          <label
                            style={{
                              display: "block",
                              fontSize: "0.875rem",
                              marginBottom: "0.5rem",
                              color: "var(--foreground)",
                              fontWeight: 500,
                            }}
                          >
                            Points Earned (0 - {weight})
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={weight}
                            value={grade.points_earned ?? ""}
                            onChange={(e) =>
                              updateGrade(
                                question.id,
                                "points_earned",
                                e.target.value === ""
                                  ? null
                                  : Math.max(
                                      0,
                                      Math.min(weight, Number(e.target.value) || 0)
                                    )
                              )
                            }
                            style={{
                              width: "100%",
                              padding: "0.5rem",
                              borderRadius: "0.25rem",
                              border: "1px solid var(--border)",
                              backgroundColor: "var(--background)",
                              color: "var(--foreground)",
                              fontSize: "0.9375rem",
                            }}
                          />
                          {grade.points_earned !== null && (
                            <div
                              style={{
                                marginTop: "0.25rem",
                                fontSize: "0.75rem",
                                color: "var(--muted-foreground)",
                              }}
                            >
                              {grade.points_earned} / {weight} points
                            </div>
                          )}
                        </div>
                        <div>
                          <label
                            style={{
                              display: "block",
                              fontSize: "0.875rem",
                              marginBottom: "0.5rem",
                              color: "var(--foreground)",
                              fontWeight: 500,
                            }}
                          >
                            Correct?
                          </label>
                          <select
                            value={
                              grade.is_correct === null
                                ? ""
                                : grade.is_correct
                                ? "true"
                                : "false"
                            }
                            onChange={(e) =>
                              updateGrade(
                                question.id,
                                "is_correct",
                                e.target.value === ""
                                  ? null
                                  : e.target.value === "true"
                              )
                            }
                            style={{
                              width: "100%",
                              padding: "0.5rem",
                              borderRadius: "0.25rem",
                              border: "1px solid var(--border)",
                              backgroundColor:
                                grade.is_correct === true
                                  ? "rgba(34, 197, 94, 0.1)"
                                  : grade.is_correct === false
                                  ? "rgba(239, 68, 68, 0.1)"
                                  : "var(--background)",
                              color: "var(--foreground)",
                              fontSize: "0.9375rem",
                            }}
                          >
                            <option value="">Not graded</option>
                            <option value="true">Correct</option>
                            <option value="false">Incorrect</option>
                          </select>
                          {grade.is_correct !== null && (
                            <div
                              style={{
                                marginTop: "0.25rem",
                                fontSize: "0.75rem",
                                color:
                                  grade.is_correct === true
                                    ? "#22c55e"
                                    : "#ef4444",
                                fontWeight: 500,
                              }}
                            >
                              {grade.is_correct ? "✓ Correct" : "✗ Incorrect"}
                            </div>
                          )}
                        </div>
                      </div>

                      {question.explanation && (
                        <div
                          style={{
                            marginTop: "1rem",
                            padding: "0.75rem",
                            backgroundColor: "var(--muted)",
                            borderRadius: "0.25rem",
                            fontSize: "0.875rem",
                          }}
                        >
                          <strong>Explanation:</strong> {question.explanation}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className={styles.rightColumn}>
              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <h2 className={styles.cardTitle}>Attempt Details</h2>
                </div>
                <div className={styles.cardContent}>
                  <div className={styles.infoList}>
                    <div className={styles.infoItem}>
                      <span className={styles.infoLabel}>Student</span>
                      <div className={styles.studentProfile}>
                        <div className={styles.studentAvatar}>
                          {data.attempt.student.full_name.charAt(0)}
                        </div>
                        <div className={styles.studentInfo}>
                          <span className={styles.infoValue}>
                            {data.attempt.student.full_name}
                          </span>
                          <span className={styles.studentEmail}>
                            {data.attempt.student.email}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className={styles.infoItem}>
                      <span className={styles.infoLabel}>Started At</span>
                      <span className={styles.infoValue}>
                        {formatDate(data.attempt.started_at)}
                      </span>
                    </div>

                    {data.attempt.completed_at && (
                      <div className={styles.infoItem}>
                        <span className={styles.infoLabel}>Completed At</span>
                        <span className={styles.infoValue}>
                          {formatDate(data.attempt.completed_at)}
                        </span>
                      </div>
                    )}

                    {data.attempt.score !== null &&
                      data.attempt.max_score !== null && (
                        <div className={styles.infoItem}>
                          <span className={styles.infoLabel}>Current Score</span>
                          <span className={styles.infoValue}>
                            {data.attempt.score} / {data.attempt.max_score}
                          </span>
                        </div>
                      )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
