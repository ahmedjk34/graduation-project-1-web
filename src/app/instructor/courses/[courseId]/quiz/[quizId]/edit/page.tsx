"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  LuArrowLeft,
  LuCheck,
  LuLoader,
  LuLock,
  LuLockOpen,
  LuPlus,
  LuWand,
  LuX,
} from "react-icons/lu";
import styles from "@/styles/instructor-quiz-create.module.css";
import { useAuth } from "@/context/AuthContext";
import type { ModuleStatus, QuestionType, QuizQuestion } from "@/types";
import axios from "axios";

type QuestionDraft = {
  id?: string;
  question_text: string;
  options: string[];
  correct_answer: string;
  points: number;
  explanation: string;
};

type DraftByType = Record<QuestionType, QuestionDraft[]>;

const QUESTION_TYPES: QuestionType[] = [
  "multiple_choice",
  "true_false",
  "short_answer",
];

function normalizeModuleStatus(value: string | null): ModuleStatus {
  return value === "Published" ? "Published" : "Draft";
}

function toDatetimeLocalValue(isoString: string | null): string {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";

  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function fromDatetimeLocalValue(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

function createEmptyQuestion(type: QuestionType): QuestionDraft {
  switch (type) {
    case "multiple_choice":
      return {
        question_text: "",
        options: ["", "", "", ""],
        correct_answer: "A",
        points: 1,
        explanation: "",
      };
    case "true_false":
      return {
        question_text: "",
        options: [],
        correct_answer: "true",
        points: 1,
        explanation: "",
      };
    case "short_answer":
      return {
        question_text: "",
        options: [],
        correct_answer: "",
        points: 1,
        explanation: "",
      };
  }
}

function convertQuestionToDraft(q: QuizQuestion): QuestionDraft {
  return {
    id: q.id,
    question_text: q.question_text,
    options: (q.options as string[]) || [],
    correct_answer: q.correct_answer,
    points: q.points,
    explanation: q.explanation || "",
  };
}

export default function InstructorQuizEditPage() {
  const params = useParams();
  const router = useRouter();
  const courseId = params.courseId as string;
  const quizId = params.quizId as string;
  const { user } = useAuth();
  const instructorId = user?.id ?? null;

  const [loading, setLoading] = useState(true);
  const [detailsLocked, setDetailsLocked] = useState(true);
  const [details, setDetails] = useState({
    title: "",
    status: "Draft" as ModuleStatus,
    startsAt: "",
    endsAt: "",
    content: "",
  });
  const [draftDetails, setDraftDetails] = useState(details);
  const [questions, setQuestions] = useState<DraftByType>({
    multiple_choice: [],
    true_false: [],
    short_answer: [],
  });
  const [saveLoading, setSaveLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [canEdit, setCanEdit] = useState(true);

  const effectiveDetails = detailsLocked ? details : draftDetails;

  useEffect(() => {
    if (!instructorId || !quizId) return;

    (async function loadQuiz() {
      try {
        setLoading(true);
        const response = await axios.get(
          `/api/instructor/courses/${courseId}/quiz/${quizId}?instructorId=${instructorId}`
        );

        const data = response.data;
        const module = data.module;
        const questionsData = data.questions || [];

        // Check if quiz has started
        if (module.starts_at) {
          const startsAt = new Date(module.starts_at);
          if (startsAt <= new Date()) {
            setCanEdit(false);
          }
        }

        setDetails({
          title: module.title || "",
          status: module.status || "Draft",
          startsAt: module.starts_at || "",
          endsAt: module.ends_at || "",
          content: module.content || "",
        });
        setDraftDetails({
          title: module.title || "",
          status: module.status || "Draft",
          startsAt: module.starts_at || "",
          endsAt: module.ends_at || "",
          content: module.content || "",
        });

        // Group questions by type
        const grouped: DraftByType = {
          multiple_choice: [],
          true_false: [],
          short_answer: [],
        };

        for (const q of questionsData) {
          const draft = convertQuestionToDraft(q);
          if (q.question_type === "multiple_choice") {
            // Ensure 4 options
            while (draft.options.length < 4) {
              draft.options.push("");
            }
            grouped.multiple_choice.push(draft);
          } else if (q.question_type === "true_false") {
            grouped.true_false.push(draft);
          } else {
            grouped.short_answer.push(draft);
          }
        }

        setQuestions(grouped);
      } catch (error) {
        console.error("Error loading quiz:", error);
        setErrorMessage("Failed to load quiz");
      } finally {
        setLoading(false);
      }
    })();
  }, [courseId, quizId, instructorId]);

  const updateQuestion = useCallback(
    (
      type: QuestionType,
      index: number,
      updater: (prev: QuestionDraft) => QuestionDraft
    ) => {
      setQuestions((prev) => {
        const updatedSection = prev[type].map((q, i) =>
          i === index ? updater(q) : q
        );
        return { ...prev, [type]: updatedSection };
      });
    },
    []
  );

  function handleUnlockDetails() {
    setSuccessMessage(null);
    setErrorMessage(null);
    setDraftDetails(details);
    setDetailsLocked(false);
  }

  async function handleSaveDetails() {
    setSuccessMessage(null);
    setErrorMessage(null);

    const nextDetails = {
      title: draftDetails.title,
      status: draftDetails.status,
      startsAt: draftDetails.startsAt,
      endsAt: draftDetails.endsAt,
    };

    if (nextDetails.title.trim().length < 3) {
      setErrorMessage("Quiz title must be at least 3 characters.");
      return;
    }
    if (!nextDetails.startsAt) {
      setErrorMessage("Quiz start date is required.");
      return;
    }
    if (!nextDetails.endsAt) {
      setErrorMessage("Quiz end date is required.");
      return;
    }
    if (
      new Date(nextDetails.endsAt).getTime() <=
      new Date(nextDetails.startsAt).getTime()
    ) {
      setErrorMessage("Quiz end date must be after the start date.");
      return;
    }

    setDetails({
      ...nextDetails,
      title: nextDetails.title.trim(),
    });
    setDetailsLocked(true);
    setSuccessMessage("Quiz details saved.");
  }

  function validateBeforeSave(): string | null {
    if (effectiveDetails.title.trim().length < 3) {
      return "Quiz title must be at least 3 characters.";
    }

    if (!effectiveDetails.startsAt) return "Quiz start date is required.";
    if (!effectiveDetails.endsAt) return "Quiz end date is required.";
    if (
      new Date(effectiveDetails.endsAt).getTime() <=
      new Date(effectiveDetails.startsAt).getTime()
    ) {
      return "Quiz end date must be after the start date.";
    }

    const allQuestions = [
      ...questions.multiple_choice,
      ...questions.true_false,
      ...questions.short_answer,
    ];

    if (allQuestions.length === 0) {
      return "At least one question is required.";
    }

    for (const type of QUESTION_TYPES) {
      for (const [index, q] of questions[type].entries()) {
        if (!q.question_text.trim()) {
          return `Question text is required (${type.replace("_", "/")} #${
            index + 1
          }).`;
        }
        if (type === "multiple_choice") {
          const options = q.options.map((o) => o.trim());
          if (options.some((o) => !o)) {
            return `All multiple choice options are required (#${index + 1}).`;
          }
          const answer = q.correct_answer.trim().toUpperCase();
          if (!["A", "B", "C", "D"].includes(answer)) {
            return `Multiple choice correct answer must be A, B, C, or D (#${
              index + 1
            }).`;
          }
        }
        if (type === "true_false") {
          const answer = q.correct_answer.trim().toLowerCase();
          if (!["true", "false"].includes(answer)) {
            return `True/False correct answer must be true or false (#${
              index + 1
            }).`;
          }
        }
        if (type === "short_answer") {
          if (!q.correct_answer.trim()) {
            return `Short answer correct answer is required (#${index + 1}).`;
          }
        }
      }
    }
    return null;
  }

  async function handleUpdateQuiz() {
    setSuccessMessage(null);
    setErrorMessage(null);

    if (!canEdit) {
      setErrorMessage("Cannot edit quiz after it has started.");
      return;
    }

    const validationError = validateBeforeSave();
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setSaveLoading(true);
    try {
      const flattened: any[] = [];
      let orderIndex = 1;

      for (const type of QUESTION_TYPES) {
        for (const q of questions[type]) {
          let options: string[];
          if (type === "multiple_choice") {
            options = q.options.map((o) => o.trim()).filter((o) => o);
          } else if (type === "true_false") {
            options = ["True", "False"];
          } else {
            options = [];
          }

          const question = {
            id: q.id,
            question_text: q.question_text.trim(),
            question_type: type,
            options,
            correct_answer:
              type === "multiple_choice"
                ? q.correct_answer.trim().toUpperCase()
                : type === "true_false"
                ? q.correct_answer.trim().toLowerCase()
                : q.correct_answer.trim(),
            points: Number.isFinite(q.points) && q.points > 0 ? q.points : 1,
            order_index: orderIndex++,
            explanation: q.explanation.trim() || null,
          };
          flattened.push(question);
        }
      }

      const response = await axios.patch(
        `/api/instructor/courses/${courseId}/quiz/${quizId}`,
        {
          instructorId,
          title: effectiveDetails.title.trim(),
          status: effectiveDetails.status,
          starts_at: effectiveDetails.startsAt,
          ends_at: effectiveDetails.endsAt,
          content: effectiveDetails.content,
          questions: flattened,
        }
      );

      setSuccessMessage("Quiz updated successfully.");
      router.push(`/instructor/courses/${courseId}`);
    } catch (err: any) {
      console.error("Failed to update quiz:", err);
      setErrorMessage(
        err?.response?.data?.message || err?.message || "Update failed"
      );
    } finally {
      setSaveLoading(false);
    }
  }

  function addQuestion(type: QuestionType) {
    setQuestions((prev) => ({
      ...prev,
      [type]: [...prev[type], createEmptyQuestion(type)],
    }));
  }

  function removeQuestion(type: QuestionType, index: number) {
    setQuestions((prev) => ({
      ...prev,
      [type]: prev[type].filter((_, i) => i !== index),
    }));
  }

  if (loading) {
    return (
      <div className={styles.page}>
        <main className={styles.main}>
          <div className={styles.container}>
            <div className={styles.loadingInline}>
              <LuLoader className={styles.spin} size={18} />
              <span>Loading quiz...</span>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <div className={styles.container}>
          <nav className={styles.breadcrumb}>
            <Link href="/instructor/courses" className={styles.breadcrumbLink}>
              <LuArrowLeft size={16} />
              Courses
            </Link>
            <span className={styles.breadcrumbSeparator}>/</span>
            <Link
              href={`/instructor/courses/${courseId}`}
              className={styles.breadcrumbLink}
            >
              Course
            </Link>
            <span className={styles.breadcrumbSeparator}>/</span>
            <span className={styles.breadcrumbCurrent}>Edit Quiz</span>
          </nav>

          <header className={styles.header}>
            <div>
              <h1 className={styles.title}>Edit Quiz</h1>
              <p className={styles.subtitle}>
                Update quiz details and questions. Quiz cannot be edited after
                it starts.
              </p>
            </div>

            <div className={styles.headerActions}>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={() => router.push(`/instructor/courses/${courseId}`)}
                disabled={saveLoading}
              >
                Back
              </button>
              <button
                type="button"
                className={styles.primaryButton}
                onClick={handleUpdateQuiz}
                disabled={saveLoading || !canEdit}
              >
                {saveLoading ? (
                  <>
                    <LuLoader className={styles.spin} size={16} />
                    <span>Saving...</span>
                  </>
                ) : (
                  "Update Quiz"
                )}
              </button>
            </div>
          </header>

          {errorMessage && (
            <div className={styles.errorMessage} role="alert">
              {errorMessage}
            </div>
          )}
          {successMessage && (
            <div className={styles.successMessage} role="status">
              {successMessage}
            </div>
          )}

          {!canEdit && (
            <div className={styles.errorMessage} role="alert">
              This quiz has already started and cannot be edited.
            </div>
          )}

          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <div className={styles.cardHeaderMain}>
                <h2 className={styles.cardTitle}>Quiz Details</h2>
                <p className={styles.cardSubtitle}>
                  These values will be used when saving the quiz module.
                </p>
              </div>
              {detailsLocked ? (
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={handleUnlockDetails}
                  disabled={!canEdit}
                >
                  <LuLockOpen size={16} />
                  <span>Edit</span>
                </button>
              ) : (
                <button
                  type="button"
                  className={styles.primaryButton}
                  onClick={handleSaveDetails}
                >
                  <LuLock size={16} />
                  <span>Save</span>
                </button>
              )}
            </div>

            <div className={styles.formGrid}>
              <div className={styles.formGroupFull}>
                <label className={styles.label}>Title</label>
                {detailsLocked ? (
                  <div className={styles.input}>{details.title || "—"}</div>
                ) : (
                  <input
                    className={styles.input}
                    value={draftDetails.title}
                    onChange={(e) =>
                      setDraftDetails((prev) => ({
                        ...prev,
                        title: e.target.value,
                      }))
                    }
                    placeholder="e.g. Quiz 1 - Introduction"
                  />
                )}
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label}>Status</label>
                {detailsLocked ? (
                  <div className={styles.input}>{details.status}</div>
                ) : (
                  <select
                    className={styles.select}
                    value={draftDetails.status}
                    onChange={(e) =>
                      setDraftDetails((prev) => ({
                        ...prev,
                        status: normalizeModuleStatus(e.target.value),
                      }))
                    }
                  >
                    <option value="Draft">Draft</option>
                    <option value="Published">Published</option>
                  </select>
                )}
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label}>Start Date</label>
                {detailsLocked ? (
                  <div className={styles.input}>
                    {toDatetimeLocalValue(details.startsAt) || "—"}
                  </div>
                ) : (
                  <input
                    className={styles.input}
                    type="datetime-local"
                    value={toDatetimeLocalValue(draftDetails.startsAt)}
                    onChange={(e) =>
                      setDraftDetails((prev) => ({
                        ...prev,
                        startsAt: fromDatetimeLocalValue(e.target.value) ?? "",
                      }))
                    }
                  />
                )}
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label}>End Date</label>
                {detailsLocked ? (
                  <div className={styles.input}>
                    {toDatetimeLocalValue(details.endsAt) || "—"}
                  </div>
                ) : (
                  <input
                    className={styles.input}
                    type="datetime-local"
                    value={toDatetimeLocalValue(draftDetails.endsAt)}
                    onChange={(e) =>
                      setDraftDetails((prev) => ({
                        ...prev,
                        endsAt: fromDatetimeLocalValue(e.target.value) ?? "",
                      }))
                    }
                  />
                )}
              </div>
            </div>
          </section>

          {QUESTION_TYPES.map((type) => (
            <section key={type} className={styles.card}>
              <div className={styles.cardHeader}>
                <div className={styles.cardHeaderMain}>
                  <h2 className={styles.cardTitle}>
                    {type === "multiple_choice"
                      ? "Multiple Choice"
                      : type === "true_false"
                      ? "True / False"
                      : "Short Answer"}{" "}
                    <span className={styles.cardCount}>
                      {questions[type].length}
                    </span>
                  </h2>
                </div>
                {canEdit && (
                  <button
                    type="button"
                    className={styles.secondaryButton}
                    onClick={() => addQuestion(type)}
                  >
                    <LuPlus size={16} />
                    <span>Add Question</span>
                  </button>
                )}
              </div>

              {questions[type].length === 0 ? (
                <div className={styles.emptyState}>
                  No questions. Click "Add Question" to add one.
                </div>
              ) : (
                <div className={styles.questionList}>
                  {questions[type].map((q, index) => (
                    <div key={`${type}-${index}`} className={styles.questionCard}>
                      <div className={styles.questionHeader}>
                        <div className={styles.questionHeaderLeft}>
                          <h3 className={styles.questionTitle}>
                            {type === "multiple_choice"
                              ? "Multiple Choice"
                              : type === "true_false"
                              ? "True / False"
                              : "Short Answer"}{" "}
                            #{index + 1}
                          </h3>
                        </div>
                        {canEdit && (
                          <button
                            type="button"
                            className={styles.secondaryButton}
                            onClick={() => removeQuestion(type, index)}
                          >
                            <LuX size={16} />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>

                      <div className={styles.formGrid}>
                        <div className={styles.formGroupFull}>
                          <label className={styles.label}>Question</label>
                          <textarea
                            className={styles.textarea}
                            value={q.question_text}
                            onChange={(e) =>
                              updateQuestion(type, index, (prev) => ({
                                ...prev,
                                question_text: e.target.value,
                              }))
                            }
                            rows={3}
                            placeholder="Write the question text..."
                            disabled={!canEdit}
                          />
                        </div>

                        {type === "multiple_choice" && (
                          <>
                            <div className={styles.formGroupFull}>
                              <label className={styles.label}>Options</label>
                              <div className={styles.optionsGrid}>
                                {(["A", "B", "C", "D"] as const).map(
                                  (letter, i) => (
                                    <div key={letter} className={styles.optionRow}>
                                      <span className={styles.optionLabel}>
                                        {letter}
                                      </span>
                                      <input
                                        className={styles.input}
                                        value={q.options[i] ?? ""}
                                        onChange={(e) =>
                                          updateQuestion(type, index, (prev) => {
                                            const nextOptions = [...prev.options];
                                            while (nextOptions.length < 4)
                                              nextOptions.push("");
                                            nextOptions[i] = e.target.value;
                                            return { ...prev, options: nextOptions };
                                          })
                                        }
                                        placeholder={`Option ${letter}`}
                                        disabled={!canEdit}
                                      />
                                    </div>
                                  )
                                )}
                              </div>
                            </div>

                            <div className={styles.formGroup}>
                              <label className={styles.label}>Correct Answer</label>
                              <select
                                className={styles.select}
                                value={q.correct_answer}
                                onChange={(e) =>
                                  updateQuestion(type, index, (prev) => ({
                                    ...prev,
                                    correct_answer: e.target.value,
                                  }))
                                }
                                disabled={!canEdit}
                              >
                                <option value="A">A</option>
                                <option value="B">B</option>
                                <option value="C">C</option>
                                <option value="D">D</option>
                              </select>
                            </div>
                          </>
                        )}

                        {type === "true_false" && (
                          <div className={styles.formGroup}>
                            <label className={styles.label}>Correct Answer</label>
                            <select
                              className={styles.select}
                              value={q.correct_answer}
                              onChange={(e) =>
                                updateQuestion(type, index, (prev) => ({
                                  ...prev,
                                  correct_answer: e.target.value,
                                }))
                              }
                              disabled={!canEdit}
                            >
                              <option value="true">True</option>
                              <option value="false">False</option>
                            </select>
                          </div>
                        )}

                        {type === "short_answer" && (
                          <div className={styles.formGroupFull}>
                            <label className={styles.label}>Correct Answer</label>
                            <input
                              className={styles.input}
                              value={q.correct_answer}
                              onChange={(e) =>
                                updateQuestion(type, index, (prev) => ({
                                  ...prev,
                                  correct_answer: e.target.value,
                                }))
                              }
                              placeholder="Write the expected answer..."
                              disabled={!canEdit}
                            />
                          </div>
                        )}

                        <div className={styles.formGroup}>
                          <label className={styles.label}>Points</label>
                          <input
                            className={styles.input}
                            type="number"
                            min={1}
                            value={q.points}
                            onChange={(e) =>
                              updateQuestion(type, index, (prev) => ({
                                ...prev,
                                points: Math.max(1, Number(e.target.value) || 1),
                              }))
                            }
                            disabled={!canEdit}
                          />
                        </div>

                        <div className={styles.formGroupFull}>
                          <label className={styles.label}>
                            Explanation (Optional)
                          </label>
                          <textarea
                            className={styles.textarea}
                            value={q.explanation}
                            onChange={(e) =>
                              updateQuestion(type, index, (prev) => ({
                                ...prev,
                                explanation: e.target.value,
                              }))
                            }
                            rows={2}
                            placeholder="Shown to students after answering..."
                            disabled={!canEdit}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          ))}

          <div className={styles.footerActions}>
            <button
              type="button"
              className={styles.primaryButton}
              onClick={handleUpdateQuiz}
              disabled={saveLoading || !canEdit}
            >
              {saveLoading ? (
                <>
                  <LuLoader className={styles.spin} size={16} />
                  <span>Saving...</span>
                </>
              ) : (
                "Update Quiz"
              )}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
