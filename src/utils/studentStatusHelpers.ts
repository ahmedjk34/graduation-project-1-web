// I spent 3 mins naming this file bc I am bad at naming things lol

import type { SubmissionStatus } from "@/types";
import type { StudentQuiz } from "@/types/serviceTypes";

// STATUS TYPES

export type ItemStatus = "overdue" | "upcoming" | "completed";

// ASSIGNMENT
export function getAssignmentStatus(
  dueDate: Date,
  submissionStatus: SubmissionStatus | null,
  now: Date
): ItemStatus {
  if (submissionStatus === "submitted" || submissionStatus === "graded") {
    return "completed";
  }
  if (dueDate.getTime() < now.getTime()) {
    return "overdue";
  }
  return "upcoming";
}

export function getAssignmentAction(
  status: ItemStatus,
  submissionStatus: SubmissionStatus | null
): string {
  if (status === "completed") return "View";
  if (submissionStatus === "in_progress") return "Continue";
  if (status === "overdue") return "Submit";
  return "Start";
}

// QUIZ
export function getQuizStatus(quiz: StudentQuiz, now: Date): ItemStatus {
  if (quiz.attempt?.completed_at) {
    return "completed";
  }
  const endsAt = quiz.ends_at ? new Date(quiz.ends_at) : null;
  if (endsAt && endsAt.getTime() < now.getTime()) {
    return "overdue";
  }
  return "upcoming";
}

export function getQuizAction(
  quiz: StudentQuiz,
  now: Date,
  status: ItemStatus
): string {
  if (status === "overdue") return "View Details";
  if (quiz.attempt?.completed_at) return "View Results";
  if (quiz.attempt && !quiz.attempt.completed_at) return "Resume";
  const startsAt = quiz.starts_at ? new Date(quiz.starts_at) : null;
  if (startsAt && now.getTime() < startsAt.getTime()) return "View Details";
  return "Start";
}
