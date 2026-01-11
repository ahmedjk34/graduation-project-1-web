"use client";
import { QuizQuestion } from "@/types";
import axios from "axios";
import { useParams, useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  LuFlag,
  LuCheck,
  LuArrowRight,
  LuBadgeAlert,
  LuChevronLeft,
} from "react-icons/lu";
import QuizSidebar from "../../components/QuizSidebar";
import { Header } from "@/components/layout/Header";
import styles from "@/styles/student-quiz.module.css";

type Props = {};

type QuestionStatus = {
  id: string;
  order_index: number;
  status: "answered" | "unanswered";
};

function page({}: Props) {
  const { courseId, quizId, index } = useParams();
  const currentIndex = parseInt(index as string);

  const router = useRouter();
  const { user } = useAuth();

  const [question, setQuestion] = useState<QuizQuestion | null>(null);
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<string>("");
  const [isLastQuestion, setIsLastQuestion] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Sidebar state
  const [questionStatuses, setQuestionStatuses] = useState<QuestionStatus[]>(
    []
  );
  const [flaggedQuestions, setFlaggedQuestions] = useState<Set<string>>(
    new Set()
  );

  // Restore flagged state from localStorage
  useEffect(() => {
    if (!quizId) return;
    const stored = localStorage.getItem(`quiz_flags_${quizId}`);
    if (stored) {
      try {
        setFlaggedQuestions(new Set(JSON.parse(stored)));
      } catch (e) {
        console.error("Failed to parse stored flags", e);
      }
    }
  }, [quizId]);

  // Persist flagged state
  useEffect(() => {
    if (!quizId) return;
    localStorage.setItem(
      `quiz_flags_${quizId}`,
      JSON.stringify(Array.from(flaggedQuestions))
    );
  }, [flaggedQuestions, quizId]);

  const toggleFlag = () => {
    if (!question) return;
    setFlaggedQuestions((prev) => {
      const next = new Set(prev);
      if (next.has(question.id)) {
        next.delete(question.id);
      } else {
        next.add(question.id);
      }
      return next;
    });
  };

  useEffect(() => {
    if (!user?.id || !quizId) return;

    (async function initializeAttempt() {
      try {
        const response = await axios.post(
          `/api/student/courses/${courseId}/modules/${quizId}/attempt`,
          { studentId: user.id }
        );

        const attempt = response.data;

        if (attempt.completed_at) {
          router.replace(`/student/courses/${courseId}/modules/${quizId}/quiz`);
          return;
        }

        setAttemptId(attempt.id);
      } catch (error) {
        console.error("Error initializing quiz attempt:", error);
      }
    })();
  }, [user?.id, quizId, courseId]);

  useEffect(() => {
    if (!attemptId) return;

    (async function getQuestionData() {
      try {
        setLoading(true);
        const response = await axios.get(
          `/api/student/courses/${courseId}/modules/${quizId}/questions/combined?orderIndex=${index}&attemptId=${attemptId}`
        );

        const data = response.data;

        if (!data.question) {
          setQuestion(null);
          setLoading(false);
          return;
        }

        setQuestion(data.question);
        setQuestionStatuses(data.status || []);
        setIsLastQuestion(data.isLast || false);

        setSelectedAnswer("");
        setSubmitted(false);
      } catch (error) {
        console.error("Error fetching question:", error);
      } finally {
        setLoading(false);
      }
    })();
  }, [courseId, quizId, index, attemptId]);

  const handleSubmitAnswer = async () => {
    if (!attemptId || !question || !selectedAnswer.trim()) return;

    try {
      setSubmitting(true);
      await axios.post(
        `/api/student/courses/${courseId}/modules/${quizId}/questions`,
        {
          attemptId,
          questionId: question.id,
          answer: selectedAnswer.trim(),
        }
      );
      setSubmitted(true);
      // Refresh question data (which includes status)
      const response = await axios.get(
        `/api/student/courses/${courseId}/modules/${quizId}/questions/combined?orderIndex=${index}&attemptId=${attemptId}`
      );
      const data = response.data;
      setQuestionStatuses(data.status || []);
    } catch (error) {
      console.error("Error submitting answer:", error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = () => {
    router.push(
      `/student/courses/${courseId}/modules/${quizId}/quiz/question/${
        parseInt(index as string) + 1
      }`
    );
  };

  const handleFinish = async () => {
    try {
      await axios.post(
        `/api/student/courses/${courseId}/modules/${quizId}/finish`,
        { attemptId }
      );
      router.push(`/student/courses/${courseId}/modules/${quizId}/quiz`);
    } catch (e) {
      console.error("Error finishing quiz:", e);
    }
  };

  const handleNavigate = (idx: number) => {
    router.push(
      `/student/courses/${courseId}/modules/${quizId}/quiz/question/${idx}`
    );
  };

  if (loading || !attemptId) {
    return (
      <div className={styles.page}>
        <div className={styles.loadingContainer}>
          <div className={styles.spinner}></div>
        </div>
      </div>
    );
  }

  if (!question) {
    return (
      <div className={styles.page}>
        <div className={styles.loadingContainer}>
          <div className={`${styles.statusCard} ${styles.errorCardContainer}`}>
            <LuBadgeAlert size={48} className={styles.iconMuted} />
            <h2 className={styles.statusTitle}>Question not found</h2>
            <button
              onClick={() =>
                router.push(
                  `/student/courses/${courseId}/modules/${quizId}/quiz`
                )
              }
              className={styles.primaryButton}
            >
              Back to Quiz Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isFlagged = flaggedQuestions.has(question.id);

  return (
    <div className={styles.page}>
      <Header />

      <main className={styles.main}>
        <div className={styles.container}>
          <div className={styles.quizLayout}>
            {/* Main Question Area */}
            <div className={styles.questionCard}>
              {/* Question Header */}
              <div className={styles.questionHeader}>
                <div className={styles.questionMeta}>
                  <div className={styles.badgeContainer}>
                    <span className={styles.questionBadge}>
                      Question {index}
                    </span>
                    {isLastQuestion && (
                      <span
                        className={`${styles.questionBadge} ${styles.questionBadgeLast}`}
                      >
                        Final Question
                      </span>
                    )}
                  </div>
                  <h1 className={styles.questionText}>
                    {question.question_text}
                  </h1>
                </div>
                <button
                  onClick={toggleFlag}
                  className={`${styles.flagButton} ${
                    isFlagged ? styles.flagButtonActive : ""
                  }`}
                  title={
                    isFlagged ? "Unflag question" : "Flag question for review"
                  }
                >
                  <LuFlag
                    size={20}
                    fill={isFlagged ? "currentColor" : "none"}
                  />
                </button>
              </div>

              {/* Question Body */}
              <div className={styles.questionBody}>
                {question.question_type === "multiple_choice" &&
                  question.options && (
                    <div className={styles.optionsGrid}>
                      {question.options.map((option, idx) => (
                        <label
                          key={idx}
                          className={`${styles.optionLabel} ${
                            selectedAnswer === option
                              ? styles.optionSelected
                              : ""
                          } ${submitted ? styles.optionDisabled : ""}`}
                        >
                          <div className={styles.radioIndicator}>
                            {selectedAnswer === option && (
                              <div className={styles.radioDot} />
                            )}
                          </div>
                          <span className={styles.optionText}>{option}</span>
                          <input
                            type="radio"
                            name="answer"
                            value={option}
                            checked={selectedAnswer === option}
                            onChange={(e) =>
                              !submitted && setSelectedAnswer(e.target.value)
                            }
                            disabled={submitted}
                            style={{ display: "none" }}
                          />
                        </label>
                      ))}
                    </div>
                  )}

                {question.question_type === "true_false" && (
                  <div className={styles.trueFalseGrid}>
                    {["true", "false"].map((val) => (
                      <label
                        key={val}
                        className={`${styles.optionLabel} ${
                          selectedAnswer === val ? styles.optionSelected : ""
                        } ${submitted ? styles.optionDisabled : ""} ${
                          styles.centerOption
                        }`}
                      >
                        <input
                          type="radio"
                          name="answer"
                          value={val}
                          checked={selectedAnswer === val}
                          onChange={(e) =>
                            !submitted && setSelectedAnswer(e.target.value)
                          }
                          disabled={submitted}
                          className={styles.hiddenInput}
                        />
                        <span
                          className={`${styles.optionText} ${styles.capitalizedText}`}
                        >
                          {val}
                        </span>
                      </label>
                    ))}
                  </div>
                )}

                {question.question_type === "short_answer" && (
                  <textarea
                    value={selectedAnswer}
                    onChange={(e) =>
                      !submitted && setSelectedAnswer(e.target.value)
                    }
                    disabled={submitted}
                    placeholder="Type your answer here..."
                    className={styles.textInput}
                  />
                )}
              </div>

              {/* Feedback Section */}
              {submitted && question.explanation && (
                <div className={styles.feedbackSection}>
                  <LuCheck className={styles.feedbackIcon} size={20} />
                  <div className={styles.feedbackContent}>
                    <h3>Answer Submitted</h3>
                    <p>{question.explanation}</p>
                  </div>
                </div>
              )}

              {/* Action Bar */}
              <div className={styles.actionBar}>
                <button
                  onClick={() => {
                    if (currentIndex > 1) {
                      handleNavigate(currentIndex - 1);
                    }
                  }}
                  disabled={currentIndex <= 1}
                  className={styles.navButton}
                >
                  <LuChevronLeft size={16} /> Previous
                </button>

                <div className={styles.actionButtonsContainer}>
                  {!submitted ? (
                    <button
                      onClick={handleSubmitAnswer}
                      disabled={!selectedAnswer.trim() || submitting}
                      className={styles.primaryButton}
                    >
                      {submitting ? "Submitting..." : "Submit Answer"}
                    </button>
                  ) : isLastQuestion ? (
                    <button
                      onClick={handleFinish}
                      className={`${styles.primaryButton} ${styles.finishButton}`}
                    >
                      Finish Quiz
                    </button>
                  ) : (
                    <button
                      onClick={handleNext}
                      className={styles.primaryButton}
                    >
                      Next Question <LuArrowRight size={16} />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Sidebar */}
            <div className={styles.sidebar}>
              <QuizSidebar
                questions={questionStatuses}
                currentIndex={currentIndex}
                flaggedQuestions={flaggedQuestions}
                onNavigate={handleNavigate}
              />

              <div className={styles.instructionCard}>
                <h4 className={styles.instructionTitle}>Quiz Instructions</h4>
                <p className={styles.instructionText}>
                  You can move between questions freely using the grid. Flag
                  questions to review them later. Your progress is saved
                  automatically.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default page;
