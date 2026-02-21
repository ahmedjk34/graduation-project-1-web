"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import styles from "@/styles/student-quiz.module.css";
import {
  LuArrowLeft,
  LuCheck,
  LuX,
  LuCalendar,
  LuTrophy,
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

type ReviewData = {
  module: any;
  attempt: {
    id: string;
    score: number | null;
    max_score: number | null;
    completed_at: string | null;
  };
  questions: QuestionWithAnswer[];
};

export default function StudentQuizReviewPage() {
  const params = useParams();
  const router = useRouter();
  const courseId = params.courseId as string;
  const quizId = params.quizId as string;
  const { user } = useAuth();
  const studentId = user?.id ?? null;

  const [data, setData] = useState<ReviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!studentId) return;

    (async function loadReview() {
      try {
        setLoading(true);
        setError(null);
        const response = await axios.get(
          `/api/student/courses/${courseId}/modules/${quizId}/review?studentId=${studentId}`
        );

        setData(response.data);
      } catch (err: any) {
        console.error("Error loading review:", err);
        if (err?.response?.status === 403) {
          setError("Quiz results are not yet available. Please check back later.");
        } else {
          setError("Failed to load quiz review");
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [courseId, quizId, studentId]);

  const getAnswerStatus = (question: QuestionWithAnswer) => {
    if (!question.answer) return null;
    if (question.answer.is_correct === null) return null;
    return question.answer.is_correct ? "correct" : "incorrect";
  };

  if (loading) {
    return (
      <div className={styles.page}>
        <div className={styles.loadingContainer}>
          <div className={styles.spinner}></div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className={styles.page}>
        <main className={styles.statusContainer}>
          <div className={styles.statusCard}>
            <div className={styles.statusBody}>
              <h2 className={styles.statusTitle}>Review Not Available</h2>
              <p className={styles.statusDescription}>
                {error ||
                  "This quiz review is not currently available."}
              </p>
              <Link
                href={`/student/courses/${courseId}/modules`}
                className={styles.primaryButton}
              >
                Back to Modules
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const percentage =
    data.attempt.score !== null && data.attempt.max_score !== null && data.attempt.max_score > 0
      ? Math.round((data.attempt.score / data.attempt.max_score) * 100)
      : 0;

  let scoreColor = "var(--text-main)";
  if (percentage >= 80) scoreColor = "var(--success-color)";
  else if (percentage >= 60) scoreColor = "var(--warning-color)";
  else scoreColor = "var(--danger-color)";

  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <div className={styles.container}>
          <div style={{ marginBottom: "2rem" }}>
            <Link
              href={`/student/courses/${courseId}/modules`}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem",
                color: "var(--muted-foreground)",
                textDecoration: "none",
              }}
            >
              <LuArrowLeft size={16} />
              Back to Modules
            </Link>
          </div>

          {/* Score Summary */}
          <div
            style={{
              padding: "2rem",
              backgroundColor: "var(--card)",
              borderRadius: "0.5rem",
              border: "1px solid var(--border)",
              marginBottom: "2rem",
              textAlign: "center",
            }}
          >
            <h1 style={{ fontSize: "1.5rem", marginBottom: "1rem" }}>
              {data.module.title}
            </h1>
            {data.attempt.score !== null && data.attempt.max_score !== null && (
              <>
                <div style={{ marginBottom: "1rem" }}>
                  <div style={{ fontSize: "0.875rem", color: "var(--muted-foreground)", marginBottom: "0.5rem" }}>
                    Your Score
                  </div>
                  <div style={{ display: "flex", alignItems: "baseline", justifyContent: "center", gap: "0.5rem" }}>
                    <span style={{ fontSize: "3rem", fontWeight: 700, color: scoreColor }}>
                      {data.attempt.score}
                    </span>
                    <span style={{ fontSize: "1.5rem", color: "var(--muted-foreground)" }}>
                      / {data.attempt.max_score}
                    </span>
                  </div>
                  <div style={{ fontSize: "1.25rem", color: scoreColor, marginTop: "0.5rem", fontWeight: 600 }}>
                    {percentage}%
                  </div>
                </div>
                {percentage >= 90 && (
                  <div style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", color: "var(--success-color)" }}>
                    <LuTrophy size={20} />
                    <span>Excellent work!</span>
                  </div>
                )}
              </>
            )}
            {data.attempt.completed_at && (
              <div style={{ marginTop: "1rem", fontSize: "0.875rem", color: "var(--muted-foreground)" }}>
                Completed on {formatDate(data.attempt.completed_at)}
              </div>
            )}
          </div>

          {/* Questions */}
          {data.questions.map((question, index) => {
            const status = getAnswerStatus(question);
            const answer = question.answer;

            return (
              <div
                key={question.id}
                style={{
                  padding: "1.5rem",
                  backgroundColor: "var(--card)",
                  borderRadius: "0.5rem",
                  border: "1px solid var(--border)",
                  marginBottom: "1.5rem",
                  borderLeft:
                    status === "correct"
                      ? "4px solid var(--success-color)"
                      : status === "incorrect"
                      ? "4px solid var(--danger-color)"
                      : "4px solid transparent",
                }}
              >
                <div style={{ marginBottom: "1rem" }}>
                  <div
                    style={{
                      fontSize: "0.875rem",
                      color: "var(--muted-foreground)",
                      marginBottom: "0.5rem",
                    }}
                  >
                    Question {index + 1} ({question.question_type.replace("_", " ")}) • {question.points} point{question.points !== 1 ? "s" : ""}
                  </div>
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
                                marginBottom: "0.5rem",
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
                                display: "flex",
                                alignItems: "center",
                                gap: "0.5rem",
                              }}
                            >
                              <strong>{letter}:</strong> {opt}
                              {isCorrect && (
                                <LuCheck size={16} style={{ marginLeft: "auto" }} />
                              )}
                              {isSelected && !isCorrect && (
                                <LuX size={16} style={{ marginLeft: "auto" }} />
                              )}
                            </div>
                          );
                        })}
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
                        Your answer: <strong>{answer?.student_answer || "—"}</strong>
                        <br />
                        Correct answer: <strong>{question.correct_answer}</strong>
                        {answer?.student_answer.toLowerCase() ===
                        question.correct_answer.toLowerCase() ? (
                          <LuCheck size={16} style={{ marginLeft: "0.5rem", display: "inline" }} />
                        ) : answer ? (
                          <LuX size={16} style={{ marginLeft: "0.5rem", display: "inline" }} />
                        ) : null}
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
                        }}
                      >
                        <div
                          style={{
                            fontSize: "0.875rem",
                            color: "var(--muted-foreground)",
                            marginBottom: "0.25rem",
                          }}
                        >
                          Your Answer:
                        </div>
                        <div>{answer?.student_answer || "—"}</div>
                      </div>
                      <div
                        style={{
                          padding: "0.75rem",
                          backgroundColor: "var(--muted)",
                          borderRadius: "0.25rem",
                        }}
                      >
                        <div
                          style={{
                            fontSize: "0.875rem",
                            color: "var(--muted-foreground)",
                            marginBottom: "0.25rem",
                          }}
                        >
                          Correct Answer:
                        </div>
                        <div>{question.correct_answer}</div>
                      </div>
                      {answer && (
                        <div style={{ marginTop: "0.5rem", fontSize: "0.875rem" }}>
                          Points earned: <strong>{answer.points_earned ?? 0}</strong> / {question.points}
                        </div>
                      )}
                    </div>
                  )}

                  {answer && (
                    <div
                      style={{
                        marginTop: "1rem",
                        padding: "0.75rem",
                        backgroundColor: "var(--muted)",
                        borderRadius: "0.25rem",
                        fontSize: "0.875rem",
                      }}
                    >
                      <strong>Points earned:</strong> {answer.points_earned ?? 0} / {question.points}
                    </div>
                  )}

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
      </main>
    </div>
  );
}
