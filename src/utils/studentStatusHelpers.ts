// I spent 3 mins naming this file bc I am bad at naming things lol

import type { SubmissionStatus } from "@/types";
import type {
  StudentCourseDetail,
  StudentQuiz,
  StudentCourseOverview,
} from "@/types/serviceTypes";
import {
  formatRelativeTime,
  formatNumericGrade,
  formatDate,
  parseDate,
} from "./generalUtils";
import { numericToLetterGrade } from "./uiUtils";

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

// More student stuff

export type CourseModuleItem = StudentCourseDetail["modules"][number];

type QuizEvent = {
  eventDate: Date;
  label: "opens" | "closes";
};

export function getModuleScheduleLabel(module: CourseModuleItem) {
  const scheduleParts: string[] = [];
  if (module.starts_at) {
    scheduleParts.push(`Opens ${formatDate(module.starts_at)}`);
  }
  if (module.ends_at) {
    scheduleParts.push(`Closes ${formatDate(module.ends_at)}`);
  }
  return scheduleParts.length > 0 ? scheduleParts.join(" | ") : "Self-paced";
}

export function getQuizEvent(quiz: StudentQuiz, now: Date): QuizEvent | null {
  const startsAt = parseDate(quiz.starts_at);
  const endsAt = parseDate(quiz.ends_at);

  if (startsAt && now < startsAt) {
    return { eventDate: startsAt, label: "opens" };
  }
  if (endsAt) {
    return { eventDate: endsAt, label: "closes" };
  }
  if (startsAt) {
    return { eventDate: startsAt, label: "opens" };
  }

  return null;
}

// COURSE OVERVIEW HELPERS

export function getCourseGradeLabel(course: StudentCourseOverview): string {
  return course.final_grade !== null
    ? `${numericToLetterGrade(course.final_grade)} (${formatNumericGrade(
        course.final_grade
      )})`
    : "—";
}

export function getCourseDeadlineLabel(course: StudentCourseOverview): string {
  const { next_event, has_overdue } = course;

  if (next_event) {
    return `${next_event.kind === "assignment" ? "Assignment" : "Quiz"}: ${
      next_event.title
    }`;
  }

  return has_overdue ? "Overdue items" : "No upcoming deadlines";
}

export function getCourseDeadlineMeta(course: StudentCourseOverview): string {
  const { next_event, has_overdue } = course;

  if (next_event) {
    const timeInfo = formatRelativeTime(new Date(next_event.date), new Date());
    const actionLabel =
      next_event.label === "due"
        ? "Due"
        : next_event.label === "opens"
        ? "Opens"
        : "Closes";

    return `${actionLabel} ${timeInfo.label} • ${formatDate(next_event.date)}`;
  }

  return has_overdue ? "Past due tasks need attention" : "";
}
