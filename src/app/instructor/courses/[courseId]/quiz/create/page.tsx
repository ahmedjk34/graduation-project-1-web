"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  useParams,
  usePathname,
  useRouter,
  useSearchParams,
  type ReadonlyURLSearchParams,
} from "next/navigation";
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

import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import styles from "@/styles/instructor-quiz-create.module.css";
import { useAuth } from "@/context/AuthContext";
import type { ModuleStatus, QuestionType, SlideDeck } from "@/types";

type QuizCounts = Record<QuestionType, number>;

type QuizDetails = {
  title: string;
  status: ModuleStatus;
  startsAt: string;
  endsAt: string;
};

type QuestionDraft = {
  question_text: string;
  options: string[];
  correct_answer: string;
  points: number;
  explanation: string;
};

type DraftByType = Record<QuestionType, QuestionDraft[]>;

type GeneratedQuestionLike = {
  question_text?: unknown;
  questionText?: unknown;
  question_type?: unknown;
  questionType?: unknown;
  options?: unknown;
  correct_answer?: unknown;
  correctAnswer?: unknown;
  points?: unknown;
  explanation?: unknown;
};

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

function toNonNegativeInt(value: string | null, fallback: number = 0): number {
  if (value == null) return fallback;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || Number.isNaN(parsed)) return fallback;
  return Math.max(0, parsed);
}

function parseCountsFromSearchParams(
  params: ReadonlyURLSearchParams
): QuizCounts {
  return {
    multiple_choice: toNonNegativeInt(
      params.get("multiple_choice") ?? params.get("multiple_choice_count"),
      0
    ),
    true_false: toNonNegativeInt(
      params.get("true_false") ?? params.get("true_false_count"),
      0
    ),
    short_answer: toNonNegativeInt(
      params.get("short_answer") ?? params.get("short_answer_count"),
      0
    ),
  };
}

function parseDetailsFromSearchParams(
  params: ReadonlyURLSearchParams
): QuizDetails {
  return {
    title: (params.get("title") ?? "").toString(),
    status: normalizeModuleStatus(params.get("status")),
    startsAt: (
      params.get("starts_at") ??
      params.get("startsAt") ??
      ""
    ).toString(),
    endsAt: (params.get("ends_at") ?? params.get("endsAt") ?? "").toString(),
  };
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

function ensureLength<T>(values: T[], length: number, factory: () => T): T[] {
  if (values.length === length) return values;
  if (values.length > length) return values.slice(0, length);
  return [
    ...values,
    ...Array.from({ length: length - values.length }, () => factory()),
  ];
}

function isEmptyQuestion(question: QuestionDraft): boolean {
  return !question.question_text.trim();
}

function normalizeQuestionType(value: unknown): QuestionType | null {
  if (value === "multiple_choice") return "multiple_choice";
  if (value === "true_false") return "true_false";
  if (value === "short_answer") return "short_answer";
  return null;
}

function normalizeGeneratedQuestion(
  raw: GeneratedQuestionLike,
  type: QuestionType
): QuestionDraft {
  const questionText =
    typeof raw.question_text === "string"
      ? raw.question_text
      : typeof raw.questionText === "string"
      ? raw.questionText
      : "";

  const pointsValue =
    typeof raw.points === "number"
      ? raw.points
      : typeof raw.points === "string"
      ? Number(raw.points)
      : 1;

  const explanationValue =
    typeof raw.explanation === "string"
      ? raw.explanation
      : raw.explanation == null
      ? ""
      : String(raw.explanation);

  const correctAnswerRaw =
    typeof raw.correct_answer === "string"
      ? raw.correct_answer
      : typeof raw.correctAnswer === "string"
      ? raw.correctAnswer
      : "";

  if (type === "multiple_choice") {
    const rawOptions = Array.isArray(raw.options)
      ? raw.options
      : raw.options == null
      ? []
      : [];

    const options = rawOptions.map((opt) => String(opt)).slice(0, 4);
    while (options.length < 4) options.push("");

    const correctAnswer = correctAnswerRaw.trim().toUpperCase();
    const normalizedCorrect =
      correctAnswer === "A" ||
      correctAnswer === "B" ||
      correctAnswer === "C" ||
      correctAnswer === "D"
        ? correctAnswer
        : "A";

    return {
      question_text: questionText,
      options,
      correct_answer: normalizedCorrect,
      points: Number.isFinite(pointsValue) && pointsValue > 0 ? pointsValue : 1,
      explanation: explanationValue,
    };
  }

  if (type === "true_false") {
    const normalized = correctAnswerRaw.trim().toLowerCase();
    const correctAnswer = normalized === "false" ? "false" : "true";
    return {
      question_text: questionText,
      options: [],
      correct_answer: correctAnswer,
      points: Number.isFinite(pointsValue) && pointsValue > 0 ? pointsValue : 1,
      explanation: explanationValue,
    };
  }

  return {
    question_text: questionText,
    options: [],
    correct_answer: correctAnswerRaw,
    points: Number.isFinite(pointsValue) && pointsValue > 0 ? pointsValue : 1,
    explanation: explanationValue,
  };
}

function getDecksFromQuizBootstrapResponse(payload: any): SlideDeck[] {
  const candidate =
    payload?.slideDecks ??
    payload?.slide_decks ??
    payload?.decks ??
    payload?.data?.slideDecks ??
    payload?.data?.slide_decks ??
    payload?.data?.decks ??
    (Array.isArray(payload) ? payload : null);

  return Array.isArray(candidate) ? (candidate as SlideDeck[]) : [];
}

export default function InstructorQuizCreatePage() {
  const params = useParams();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const courseId = params.courseId as string;
  const { user } = useAuth();
  const instructorId = user?.id ?? null;

  const urlCounts = useMemo(
    () => parseCountsFromSearchParams(searchParams),
    [searchParams]
  );

  const urlDetails = useMemo(
    () => parseDetailsFromSearchParams(searchParams),
    [searchParams]
  );

  const [countsLocked, setCountsLocked] = useState(true);
  const [counts, setCounts] = useState<QuizCounts>(urlCounts);
  const [draftCounts, setDraftCounts] = useState<QuizCounts>(urlCounts);
  const [detailsLocked, setDetailsLocked] = useState(true);
  const [details, setDetails] = useState<QuizDetails>(urlDetails);
  const [draftDetails, setDraftDetails] = useState<QuizDetails>(urlDetails);
  const [questions, setQuestions] = useState<DraftByType>(() => ({
    multiple_choice: Array.from({ length: urlCounts.multiple_choice }, () =>
      createEmptyQuestion("multiple_choice")
    ),
    true_false: Array.from({ length: urlCounts.true_false }, () =>
      createEmptyQuestion("true_false")
    ),
    short_answer: Array.from({ length: urlCounts.short_answer }, () =>
      createEmptyQuestion("short_answer")
    ),
  }));

  const [slideDecks, setSlideDecks] = useState<SlideDeck[]>([]);
  const [selectedDeckIds, setSelectedDeckIds] = useState<string[]>([]);
  const [manualDeckId, setManualDeckId] = useState("");
  const [quizDescription, setQuizDescription] = useState("");

  const [bootstrapLoading, setBootstrapLoading] = useState(false);
  const [autofillLoading, setAutofillLoading] = useState<
    "all" | QuestionType | null
  >(null);
  const [saveLoading, setSaveLoading] = useState(false);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const selectedDeckSet = useMemo(
    () => new Set(selectedDeckIds),
    [selectedDeckIds]
  );

  const effectiveDetails = detailsLocked ? details : draftDetails;

  // Keep state in sync with the URL when the counts section is locked.
  useEffect(() => {
    if (!countsLocked) return;

    setCounts(urlCounts);
    setDraftCounts(urlCounts);
    setQuestions((prev) => ({
      multiple_choice: ensureLength(
        prev.multiple_choice,
        urlCounts.multiple_choice,
        () => createEmptyQuestion("multiple_choice")
      ),
      true_false: ensureLength(prev.true_false, urlCounts.true_false, () =>
        createEmptyQuestion("true_false")
      ),
      short_answer: ensureLength(
        prev.short_answer,
        urlCounts.short_answer,
        () => createEmptyQuestion("short_answer")
      ),
    }));
  }, [countsLocked, urlCounts]);

  // Keep quiz details in sync with the URL when the details section is locked.
  useEffect(() => {
    if (!detailsLocked) return;

    setDetails(urlDetails);
    setDraftDetails(urlDetails);
  }, [detailsLocked, urlDetails]);

  // Bootstrap: fetch slide deck IDs tied to the course for manual selection.
  useEffect(() => {
    if (!courseId) return;

    (async function () {
      setBootstrapLoading(true);
      setErrorMessage(null);
      try {
        const response = await fetch(
          `/api/instructor/courses/${courseId}/decks`
        ); 
        if (!response.ok) {
          console.log("Response not ok:", response.status, response.statusText);
          const body = await response.json().catch(() => null);
          throw new Error(
            body?.error || body?.message || "Failed to load deck IDs"
          );
        }
        const payload = await response.json();
        const deckIds = payload?.deckIds ?? [];
        // Convert deck IDs to SlideDeck objects for display
        const decks = deckIds.map((id: string) => ({
          id,
          name: id,
        }));
        setSlideDecks(decks);
      } catch (err) {
        console.error("Failed to bootstrap quiz page:", err);
        setSlideDecks([]);
      } finally {
        setBootstrapLoading(false);
      }
    })();
  }, [courseId]);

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

  function toggleDeckSelection(deckId: string) {
    setSelectedDeckIds((prev) => {
      if (prev.includes(deckId)) return prev.filter((id) => id !== deckId);
      return [...prev, deckId];
    });
  }

  function handleAddManualDeckId() {
    const value = manualDeckId.trim();
    if (!value) return;
    setSelectedDeckIds((prev) =>
      prev.includes(value) ? prev : [...prev, value]
    );
    setManualDeckId("");
  }

  function handleRemoveDeckId(deckId: string) {
    setSelectedDeckIds((prev) => prev.filter((id) => id !== deckId));
  }

  function handleUnlockCounts() {
    setSuccessMessage(null);
    setErrorMessage(null);
    setDraftCounts(counts);
    setCountsLocked(false);
  }

  function handleUnlockDetails() {
    setSuccessMessage(null);
    setErrorMessage(null);
    setDraftDetails(details);
    setDetailsLocked(false);
  }

  async function handleSaveCounts() {
    setSuccessMessage(null);
    setErrorMessage(null);

    const nextCounts: QuizCounts = {
      multiple_choice: Math.max(0, Number(draftCounts.multiple_choice) || 0),
      true_false: Math.max(0, Number(draftCounts.true_false) || 0),
      short_answer: Math.max(0, Number(draftCounts.short_answer) || 0),
    };

    // Warn if this will drop filled questions.
    const willDropFilled = QUESTION_TYPES.some((type) => {
      const nextLen = nextCounts[type];
      const current = questions[type];
      if (nextLen >= current.length) return false;
      return current.slice(nextLen).some((q) => !isEmptyQuestion(q));
    });

    if (willDropFilled) {
      const ok = window.confirm(
        "Reducing counts will remove some filled questions. Continue?"
      );
      if (!ok) return;
    }

    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.set("multiple_choice", String(nextCounts.multiple_choice));
    nextParams.set("true_false", String(nextCounts.true_false));
    nextParams.set("short_answer", String(nextCounts.short_answer));

    router.replace(`${pathname}?${nextParams.toString()}`);

    setCounts(nextCounts);
    setQuestions((prev) => ({
      multiple_choice: ensureLength(
        prev.multiple_choice,
        nextCounts.multiple_choice,
        () => createEmptyQuestion("multiple_choice")
      ),
      true_false: ensureLength(prev.true_false, nextCounts.true_false, () =>
        createEmptyQuestion("true_false")
      ),
      short_answer: ensureLength(
        prev.short_answer,
        nextCounts.short_answer,
        () => createEmptyQuestion("short_answer")
      ),
    }));
    setCountsLocked(true);
    setSuccessMessage("Question counts saved.");
  }

  async function handleSaveDetails() {
    setSuccessMessage(null);
    setErrorMessage(null);

    const nextDetails: QuizDetails = {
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

    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.set("title", nextDetails.title.trim());
    nextParams.set("status", nextDetails.status);
    nextParams.set("starts_at", nextDetails.startsAt);
    nextParams.set("ends_at", nextDetails.endsAt);
    router.replace(`${pathname}?${nextParams.toString()}`);

    setDetails({
      ...nextDetails,
      title: nextDetails.title.trim(),
    });
    setDetailsLocked(true);
    setSuccessMessage("Quiz details saved.");
  }

  function getEmptyCounts(scope: "all" | QuestionType): QuizCounts {
    const emptyAll: QuizCounts = {
      multiple_choice: questions.multiple_choice.filter(isEmptyQuestion).length,
      true_false: questions.true_false.filter(isEmptyQuestion).length,
      short_answer: questions.short_answer.filter(isEmptyQuestion).length,
    };

    if (scope === "all") return emptyAll;
    return {
      multiple_choice:
        scope === "multiple_choice" ? emptyAll.multiple_choice : 0,
      true_false: scope === "true_false" ? emptyAll.true_false : 0,
      short_answer: scope === "short_answer" ? emptyAll.short_answer : 0,
    };
  }

  async function handleAutofill(scope: "all" | QuestionType) {
    setSuccessMessage(null);
    setErrorMessage(null);

    if (selectedDeckIds.length === 0) {
      setErrorMessage("Select at least one slide deck to use Auto-Fill.");
      return;
    }

    const countsToFill = getEmptyCounts(scope);
    const totalToFill =
      countsToFill.multiple_choice +
      countsToFill.true_false +
      countsToFill.short_answer;
    if (totalToFill === 0) {
      setSuccessMessage("No empty questions to fill.");
      return;
    }

    setAutofillLoading(scope);
    try {
      const response = await fetch(
        `/api/instructor/courses/${courseId}/quizes/auto-fill`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            deckIds: selectedDeckIds,
            questionCounts: countsToFill,
            quizDescription: quizDescription,
          }),
        }
      );

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          payload?.error || payload?.message || "Auto-fill request failed"
        );
      }

      // The response is the GeneratedRAGQuiz with questions array
      const generated = payload?.questions ?? payload ?? [];
      if (!Array.isArray(generated) || generated.length === 0) {
        throw new Error("Auto-fill returned no questions.");
      }

      setQuestions((prev) => {
        const next: DraftByType = {
          multiple_choice: [...prev.multiple_choice],
          true_false: [...prev.true_false],
          short_answer: [...prev.short_answer],
        };

        for (const raw of generated as GeneratedQuestionLike[]) {
          const type =
            normalizeQuestionType(raw.question_type) ??
            normalizeQuestionType(raw.questionType);
          if (!type) continue;

          const target = next[type];
          const emptyIndex = target.findIndex(isEmptyQuestion);
          if (emptyIndex === -1) continue;

          target[emptyIndex] = normalizeGeneratedQuestion(raw, type);
        }

        return next;
      });

      setSuccessMessage("Auto-fill completed.");
    } catch (err) {
      console.error("Auto-fill failed:", err);
      setErrorMessage(err instanceof Error ? err.message : "Auto-fill failed");
    } finally {
      setAutofillLoading(null);
    }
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

  async function handleCreateQuiz() {
    setSuccessMessage(null);
    setErrorMessage(null);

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
          const question = {
            question_text: q.question_text.trim(),
            question_type: type,
            options:
              type === "multiple_choice"
                ? q.options.map((o) => o.trim())
                : type === "true_false"
                ? ["True", "False"]
                : null,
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

      const response = await fetch(
        `/api/instructor/courses/${courseId}/quizes`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            instructorId,
            courseId,
            moduleTitle: effectiveDetails.title.trim(),
            status: effectiveDetails.status,
            quizDescription: quizDescription,
            questions: flattened,
          }),
        }
      );

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.error || payload?.message || "Save failed");
      }

      setSuccessMessage("Quiz created successfully.");
      router.push(`/instructor/courses/${courseId}`);
    } catch (err) {
      console.error("Failed to create quiz:", err);
      setErrorMessage(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaveLoading(false);
    }
  }

  function renderCountField(
    type: QuestionType,
    label: string,
    value: number,
    onChange: (value: number) => void
  ) {
    return (
      <div className={styles.countItem}>
        <label className={styles.countLabel}>{label}</label>
        {countsLocked ? (
          <div className={styles.countValue}>{value}</div>
        ) : (
          <input
            type="number"
            min={0}
            className={styles.input}
            value={value}
            onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))}
          />
        )}
      </div>
    );
  }

  function QuestionSection({
    type,
    title,
  }: {
    type: QuestionType;
    title: string;
  }) {
    const list = questions[type];
    const emptyCount = list.filter(isEmptyQuestion).length;
    const sectionAutofillBusy =
      autofillLoading === type || autofillLoading === "all";

    return (
      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <div className={styles.cardHeaderMain}>
            <h2 className={styles.cardTitle}>
              {title} <span className={styles.cardCount}>{list.length}</span>
            </h2>
            <p className={styles.cardSubtitle}>
              {emptyCount > 0
                ? `${emptyCount} empty question${emptyCount === 1 ? "" : "s"}`
                : "All questions filled"}
            </p>
          </div>
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() => handleAutofill(type)}
            disabled={sectionAutofillBusy || list.length === 0}
          >
            {sectionAutofillBusy ? (
              <>
                <LuLoader className={styles.spin} size={16} />
                <span>Auto-filling...</span>
              </>
            ) : (
              <>
                <LuWand size={16} />
                <span>Auto-fill Empty</span>
              </>
            )}
          </button>
        </div>

        {list.length === 0 ? (
          <div className={styles.emptyState}>
            No questions requested for this section. Edit counts to add some.
          </div>
        ) : (
          <div className={styles.questionList}>
            {list.map((q, index) => (
              <div key={`${type}-${index}`} className={styles.questionCard}>
                <div className={styles.questionHeader}>
                  <div className={styles.questionHeaderLeft}>
                    <h3 className={styles.questionTitle}>
                      {title} #{index + 1}
                    </h3>
                    {isEmptyQuestion(q) ? (
                      <span className={styles.badgeMuted}>Empty</span>
                    ) : (
                      <span className={styles.badgeSuccess}>
                        <LuCheck size={14} /> Filled
                      </span>
                    )}
                  </div>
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
                    />
                  </div>

                  {type === "multiple_choice" && (
                    <>
                      <div className={styles.formGroupFull}>
                        <label className={styles.label}>Options</label>
                        <div className={styles.optionsGrid}>
                          {(["A", "B", "C", "D"] as const).map((letter, i) => (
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
                              />
                            </div>
                          ))}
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
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }

  return (
    <div className={styles.page}>
      <Header />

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
            <span className={styles.breadcrumbCurrent}>Create Quiz</span>
          </nav>

          <header className={styles.header}>
            <div>
              <h1 className={styles.title}>Create Quiz</h1>
              <p className={styles.subtitle}>
                Build questions manually, or auto-fill empty slots from your
                course slide decks.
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
                onClick={handleCreateQuiz}
                disabled={saveLoading}
              >
                {saveLoading ? (
                  <>
                    <LuLoader className={styles.spin} size={16} />
                    <span>Saving...</span>
                  </>
                ) : (
                  "Create Quiz"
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
                  <div className={styles.input}>
                    {details.title || (
                      <span className={styles.placeholderDash}>—</span>
                    )}
                  </div>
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
                    {toDatetimeLocalValue(details.startsAt) || (
                      <span className={styles.placeholderDash}>—</span>
                    )}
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
                    {toDatetimeLocalValue(details.endsAt) || (
                      <span className={styles.placeholderDash}>—</span>
                    )}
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

          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <div className={styles.cardHeaderMain}>
                <h2 className={styles.cardTitle}>Question Counts</h2>
                <p className={styles.cardSubtitle}>
                  Counts are read from the URL and control how many question
                  forms render.
                </p>
              </div>
              {countsLocked ? (
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={handleUnlockCounts}
                >
                  <LuLockOpen size={16} />
                  <span>Edit</span>
                </button>
              ) : (
                <button
                  type="button"
                  className={styles.primaryButton}
                  onClick={handleSaveCounts}
                >
                  <LuLock size={16} />
                  <span>Save</span>
                </button>
              )}
            </div>

            <div className={styles.countGrid}>
              {renderCountField(
                "multiple_choice",
                "Multiple Choice",
                draftCounts.multiple_choice,
                (val) =>
                  setDraftCounts((prev) => ({ ...prev, multiple_choice: val }))
              )}
              {renderCountField(
                "true_false",
                "True/False",
                draftCounts.true_false,
                (val) =>
                  setDraftCounts((prev) => ({ ...prev, true_false: val }))
              )}
              {renderCountField(
                "short_answer",
                "Short Answer",
                draftCounts.short_answer,
                (val) =>
                  setDraftCounts((prev) => ({ ...prev, short_answer: val }))
              )}
            </div>
          </section>

          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <div className={styles.cardHeaderMain}>
                <h2 className={styles.cardTitle}>Auto-Fill With AI</h2>
                <p className={styles.cardSubtitle}>
                  Select deck IDs tied to this course, then auto-fill any empty
                  question slots.
                </p>
              </div>

              <button
                type="button"
                className={styles.secondaryButton}
                onClick={() => handleAutofill("all")}
                disabled={autofillLoading !== null}
              >
                {autofillLoading === "all" ? (
                  <>
                    <LuLoader className={styles.spin} size={16} />
                    <span>Auto-filling...</span>
                  </>
                ) : (
                  <>
                    <LuWand size={16} />
                    <span>Auto-fill All Empty</span>
                  </>
                )}
              </button>
            </div>

            <div className={styles.deckControls}>
              <div className={styles.manualDeckRow}>
                <input
                  className={styles.input}
                  value={manualDeckId}
                  onChange={(e) => setManualDeckId(e.target.value)}
                  placeholder="Add deck_id manually (e.g., pptx_deck_abc123)"
                />
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={handleAddManualDeckId}
                >
                  <LuPlus size={16} />
                  <span>Add</span>
                </button>
              </div>

              {selectedDeckIds.length > 0 && (
                <div className={styles.chips}>
                  {selectedDeckIds.map((id) => (
                    <span key={id} className={styles.chip}>
                      <span className={styles.chipText}>{id}</span>
                      <button
                        type="button"
                        className={styles.chipRemove}
                        onClick={() => handleRemoveDeckId(id)}
                        aria-label={`Remove ${id}`}
                      >
                        <LuX size={14} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className={styles.deckTableWrapper}>
              {bootstrapLoading ? (
                <div className={styles.loadingInline}>
                  <LuLoader className={styles.spin} size={18} />
                  <span>Loading slide decks...</span>
                </div>
              ) : slideDecks.length === 0 ? (
                <div className={styles.emptyState}>
                  No slide decks found for this course (or the endpoint hasn’t
                  been implemented yet). You can still paste `deck_id`s above.
                </div>
              ) : (
                <table className={styles.table}>
                  <thead>
                    <tr className={styles.tableHeaderRow}>
                      <th className={styles.tableHeader}></th>
                      <th className={styles.tableHeader}>Deck ID</th>
                      <th className={styles.tableHeader}>File</th>
                      <th className={styles.tableHeader}>Type</th>
                      <th className={styles.tableHeader}>Slides</th>
                    </tr>
                  </thead>
                  <tbody>
                    {slideDecks.map((deck) => (
                      <tr key={deck.id} className={styles.tableRow}>
                        <td className={styles.tableCell}>
                          <input
                            type="checkbox"
                            checked={selectedDeckSet.has(deck.deck_id)}
                            onChange={() => toggleDeckSelection(deck.deck_id)}
                          />
                        </td>
                        <td className={styles.tableCell}>
                          <code className={styles.mono}>{deck.deck_id}</code>
                        </td>
                        <td className={styles.tableCell}>{deck.filename}</td>
                        <td className={styles.tableCell}>{deck.file_type}</td>
                        <td className={styles.tableCell}>
                          {deck.total_slides ?? "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className={styles.formGrid}>
              <div className={styles.formGroupFull}>
                <label className={styles.label}>
                  AI Instructions (Optional)
                </label>
                <textarea
                  className={styles.textarea}
                  value={quizDescription}
                  onChange={(e) => setQuizDescription(e.target.value)}
                  rows={3}
                  placeholder="e.g. Focus on slides 1-10, emphasize practical applications..."
                />
              </div>
            </div>
          </section>

          <QuestionSection type="multiple_choice" title="Multiple Choice" />
          <QuestionSection type="true_false" title="True / False" />
          <QuestionSection type="short_answer" title="Short Answer" />

          <div className={styles.footerActions}>
            <button
              type="button"
              className={styles.primaryButton}
              onClick={handleCreateQuiz}
              disabled={saveLoading}
            >
              {saveLoading ? (
                <>
                  <LuLoader className={styles.spin} size={16} />
                  <span>Saving...</span>
                </>
              ) : (
                "Create Quiz"
              )}
            </button>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
