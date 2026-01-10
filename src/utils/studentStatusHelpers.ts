// I spent 3 mins naming this file bc I am bad at naming things lol

import type { SubmissionStatus } from "@/types";
import type {
  StudentAssignment,
  StudentCourseDetail,
  StudentQuiz,
  StudentCourseOverview,
} from "@/types/serviceTypes";
import { formatRelativeTime, formatDate, parseDate } from "./generalUtils";
import { formatGradeLabel } from "./uiUtils";

// STATUS TYPES

export type ItemStatus = "overdue" | "upcoming" | "completed";
export type ModuleStatus =
  | "available"
  | "locked"
  | "closed"
  | "completed"
  | "in_progress";
export type CourseModuleItem = StudentCourseDetail["modules"][number];

export type NextDueCandidate = {
  id: string;
  kind: "assignment" | "quiz";
  title: string;
  date: Date;
  label: "due" | "opens" | "closes";
};

export type ModuleTimelineData = {
  id: string;
  title: string;
  type: string;
  status: ModuleStatus;
  statusLabel: string;
  scheduleLabel: string;
  actionLabel: string;
  actionHref: string;
  lockLabel: string | null;
};

export type AssignmentCardData = {
  status: ItemStatus;
  statusClass: string;
  statusLabel: string;
  actionLabel: string;
  actionHref: string;
  timeLabel: string;
  dateLabel: string;
};

export type QuizSummaryData = {
  total: number;
  completed: number;
  inProgress: number;
  nextQuiz: {
    title: string;
    status: ItemStatus;
    timeLabel: string;
    dateLabel: string;
    actionLabel: string;
    actionHref: string;
    progressLabel: string;
  } | null;
};

// CORE STATUS FUNCTIONS

export function getAssignmentStatus(
  dueDate: Date,
  submissionStatus: SubmissionStatus | null,
  now: Date
): ItemStatus {
  if (submissionStatus === "submitted" || submissionStatus === "graded") {
    return "completed";
  }
  return dueDate.getTime() < now.getTime() ? "overdue" : "upcoming";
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

export function getQuizStatus(quiz: StudentQuiz, now: Date): ItemStatus {
  if (quiz.attempt?.completed_at) return "completed";
  const endsAt = quiz.ends_at ? new Date(quiz.ends_at) : null;
  if (endsAt && endsAt.getTime() < now.getTime()) return "overdue";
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

export function getQuizEvent(quiz: StudentQuiz, now: Date) {
  const startsAt = parseDate(quiz.starts_at);
  const endsAt = parseDate(quiz.ends_at);

  if (startsAt && now < startsAt)
    return { eventDate: startsAt, label: "opens" as const };
  if (endsAt) return { eventDate: endsAt, label: "closes" as const };
  if (startsAt) return { eventDate: startsAt, label: "opens" as const };
  return null;
}

export function getModuleScheduleLabel(module: CourseModuleItem): string {
  const parts: string[] = [];
  if (module.starts_at) parts.push(`Opens ${formatDate(module.starts_at)}`);
  if (module.ends_at) parts.push(`Closes ${formatDate(module.ends_at)}`);
  return parts.length > 0 ? parts.join(" | ") : "Self-paced";
}

// COURSE OVERVIEW HELPERS

export function getCourseGradeLabel(course: StudentCourseOverview): string {
  return course.final_grade !== null
    ? formatGradeLabel(course.final_grade)
    : "—";
}

export function getCourseDeadlineLabel(course: StudentCourseOverview): string {
  const { next_event, has_overdue } = course;
  if (next_event) {
    const prefix = next_event.kind === "assignment" ? "Assignment" : "Quiz";
    return `${prefix}: ${next_event.title}`;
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

// NEXT DUE HELPERS

export function getAssignmentCandidate(
  assignment: StudentAssignment
): NextDueCandidate | null {
  const dueDate = parseDate(assignment.due_date);
  if (!dueDate) return null;
  if (
    assignment.submission_status === "submitted" ||
    assignment.submission_status === "graded"
  ) {
    return null;
  }
  return {
    id: assignment.id,
    kind: "assignment",
    title: assignment.title,
    date: dueDate,
    label: "due",
  };
}

export function getQuizCandidate(
  quiz: StudentQuiz,
  now: Date
): NextDueCandidate | null {
  if (quiz.attempt?.completed_at) return null;
  const event = getQuizEvent(quiz, now);
  if (!event) return null;
  return {
    id: quiz.id,
    kind: "quiz",
    title: quiz.title,
    date: event.eventDate,
    label: event.label,
  };
}

export function selectNextEvent<T>(
  items: T[],
  now: Date,
  getDate: (item: T) => Date
): T | null {
  if (items.length === 0) return null;
  const upcoming = items.filter((i) => getDate(i).getTime() >= now.getTime());
  if (upcoming.length > 0) {
    return upcoming.sort(
      (a, b) => getDate(a).getTime() - getDate(b).getTime()
    )[0];
  }
  return items
    .slice()
    .sort((a, b) => getDate(b).getTime() - getDate(a).getTime())[0];
}

export function getNextDueItems(
  assignments: StudentAssignment[],
  quizzes: StudentQuiz[],
  now: Date
): NextDueCandidate[] {
  const assignmentCandidates = assignments
    .map(getAssignmentCandidate)
    .filter((x): x is NextDueCandidate => Boolean(x));
  const quizCandidates = quizzes
    .map((q) => getQuizCandidate(q, now))
    .filter((x): x is NextDueCandidate => Boolean(x));
  return [...assignmentCandidates, ...quizCandidates];
}

export function getNextDueContent(nextDue: NextDueCandidate | null) {
  if (!nextDue) {
    return {
      title: "No upcoming deadlines",
      meta: "You are all caught up.",
      isOverdue: false,
    };
  }
  const now = new Date();
  const relative = formatRelativeTime(nextDue.date, now);
  const prefix =
    nextDue.label === "due"
      ? "Due"
      : nextDue.label === "opens"
      ? "Opens"
      : "Closes";
  const timeLabel = relative.isOverdue
    ? nextDue.label === "due"
      ? `Overdue by ${relative.label}`
      : `${prefix} ${relative.label} ago`
    : `${prefix} in ${relative.label}`;

  return {
    title: `${nextDue.kind === "assignment" ? "Assignment" : "Quiz"}: ${
      nextDue.title
    }`,
    meta: `${timeLabel} - ${formatDate(nextDue.date.toISOString())}`,
    isOverdue: relative.isOverdue,
  };
}

// MODULE TIMELINE BUILDER

export function buildModuleTimeline(
  modules: CourseModuleItem[],
  quizzes: StudentQuiz[],
  courseId: string
): ModuleTimelineData[] {
  const now = new Date();
  const quizMap = new Map(quizzes.map((q) => [q.id, q]));

  return modules.map((module) => {
    const quiz = module.type === "Quiz" ? quizMap.get(module.id) ?? null : null;
    const startsAt = parseDate(module.starts_at);
    const endsAt = parseDate(module.ends_at);
    const quizStatus = quiz ? getQuizStatus(quiz, now) : null;

    // Compute status
    let status: ModuleStatus = "available";
    let statusLabel = "Available";
    let lockLabel: string | null = null;

    if (quiz && quizStatus) {
      if (quizStatus === "completed") {
        status = "completed";
        statusLabel = "Completed";
      } else if (quizStatus === "overdue") {
        status = "closed";
        statusLabel = "Closed";
      } else if (quiz.attempt && !quiz.attempt.completed_at) {
        status = "in_progress";
        statusLabel = "In progress";
      } else if (startsAt && now < startsAt) {
        status = "locked";
        statusLabel = "Locked";
      }
    } else if (startsAt && now < startsAt) {
      status = "locked";
      statusLabel = "Locked";
    } else if (endsAt && now > endsAt) {
      status = "closed";
      statusLabel = "Closed";
    }

    if (status === "locked" && startsAt) {
      lockLabel = `Opens in ${formatRelativeTime(startsAt, now).label}`;
    }

    // Compute action
    let actionLabel = "Open";
    let actionHref = getModuleHref(courseId, module.type, module.id);

    if (module.type === "Assignment") {
      actionLabel = "View assignments";
      actionHref = `/student/courses/${courseId}/assignments`;
    } else if (quiz) {
      const resolvedStatus = quizStatus ?? getQuizStatus(quiz, now);
      actionLabel = getQuizAction(quiz, now, resolvedStatus);
      actionHref =
        resolvedStatus === "completed"
          ? `/student/courses/${courseId}/quizzes/${module.id}/results`
          : `/student/courses/${courseId}/quizzes/${module.id}`;
    }

    return {
      id: module.id,
      title: module.title,
      type: module.type,
      status,
      statusLabel,
      scheduleLabel: getModuleScheduleLabel(module),
      actionLabel,
      actionHref,
      lockLabel,
    };
  });
}

function getModuleHref(
  courseId: string,
  type: string,
  moduleId: string
): string {
  if (type === "Quiz")
    return `/student/courses/${courseId}/quizzes/${moduleId}`;
  if (type === "Lab") return `/student/courses/${courseId}/labs/${moduleId}`;
  if (type === "Assignment") return `/student/courses/${courseId}/assignments`;
  return `/student/courses/${courseId}/modules/${moduleId}`;
}

// ASSIGNMENT CARD BUILDER

export function buildAssignmentCard(
  assignment: StudentAssignment,
  courseId: string,
  statusClasses: { completed: string; overdue: string; upcoming: string }
): AssignmentCardData {
  const now = new Date();
  const dueDate = parseDate(assignment.due_date);
  const submissionStatus = assignment.submission_status ?? null;

  const status = dueDate
    ? getAssignmentStatus(dueDate, submissionStatus, now)
    : submissionStatus === "submitted" || submissionStatus === "graded"
    ? "completed"
    : "upcoming";

  const statusClass =
    status === "completed"
      ? statusClasses.completed
      : status === "overdue"
      ? statusClasses.overdue
      : statusClasses.upcoming;

  const statusLabel =
    submissionStatus === "submitted"
      ? "Submitted"
      : submissionStatus === "graded"
      ? "Graded"
      : submissionStatus === "in_progress"
      ? "Draft saved"
      : status === "overdue"
      ? "Overdue"
      : "Not started";

  const actionLabel = getAssignmentAction(status, submissionStatus);
  const actionHref =
    status === "completed" && assignment.submission_id
      ? `/student/submissions/${assignment.submission_id}`
      : `/student/courses/${courseId}/assignments/${assignment.id}`;

  const relative = dueDate ? formatRelativeTime(dueDate, now) : null;
  const timeLabel = relative
    ? relative.isOverdue
      ? `Overdue by ${relative.label}`
      : `Due in ${relative.label}`
    : "No due date";
  const dateLabel = dueDate
    ? formatDate(assignment.due_date ?? "")
    : "Self-paced";

  return {
    status,
    statusClass,
    statusLabel,
    actionLabel,
    actionHref,
    timeLabel,
    dateLabel,
  };
}

// QUIZ SUMMARY BUILDER

export function buildQuizSummary(
  quizzes: StudentQuiz[],
  courseId: string
): QuizSummaryData {
  const now = new Date();
  const total = quizzes.length;
  const completed = quizzes.filter((q) => q.attempt?.completed_at).length;
  const inProgress = quizzes.filter(
    (q) => q.attempt && !q.attempt.completed_at
  ).length;

  // Find next quiz
  const candidates = quizzes
    .filter((q) => !q.attempt?.completed_at)
    .map((quiz) => {
      const event = getQuizEvent(quiz, now);
      return event
        ? { quiz, eventDate: event.eventDate, label: event.label }
        : null;
    })
    .filter(
      (
        x
      ): x is {
        quiz: StudentQuiz;
        eventDate: Date;
        label: "opens" | "closes";
      } => Boolean(x)
    );

  const nextQuizData = selectNextEvent(candidates, now, (i) => i.eventDate);

  if (!nextQuizData) {
    return { total, completed, inProgress, nextQuiz: null };
  }

  const { quiz, eventDate, label } = nextQuizData;
  const quizStatus = getQuizStatus(quiz, now);
  const actionLabel = getQuizAction(quiz, now, quizStatus);
  const actionHref =
    quizStatus === "completed"
      ? `/student/courses/${courseId}/quizzes/${quiz.id}/results`
      : `/student/courses/${courseId}/quizzes/${quiz.id}`;

  const relative = formatRelativeTime(eventDate, now);
  const timeLabel = relative.isOverdue
    ? label === "opens"
      ? `Opened ${relative.label} ago`
      : `Closed ${relative.label} ago`
    : label === "opens"
    ? `Opens in ${relative.label}`
    : `Closes in ${relative.label}`;

  return {
    total,
    completed,
    inProgress,
    nextQuiz: {
      title: quiz.title,
      status: quizStatus,
      timeLabel,
      dateLabel: formatDate(eventDate.toISOString()),
      actionLabel,
      actionHref,
      progressLabel:
        quiz.question_count > 0
          ? `${quiz.answered_count}/${quiz.question_count} answered`
          : "Questions TBD",
    },
  };
}

// SIDEBAR NEXT ITEM LOGIC

export type NextItemData = {
  type: "due-item" | "module";
  title: string;
  actionHref: string;
  isLocked: boolean;
  status: ModuleStatus | "overdue";
};

export function getNextItem(
  assignments: StudentAssignment[],
  quizzes: StudentQuiz[],
  moduleItems: ModuleTimelineData[],
  courseId: string
): NextItemData | null {
  const now = new Date();
  const candidates = getNextDueItems(assignments, quizzes, now);

  // First priority: urgent items due in < 24 hours
  const urgentItems = candidates.filter((item) => {
    const hoursUntilDue =
      (item.date.getTime() - now.getTime()) / (1000 * 60 * 60);
    return hoursUntilDue < 24;
  });

  if (urgentItems.length > 0) {
    const nextUrgent = selectNextEvent(urgentItems, now, (i) => i.date);
    if (nextUrgent) {
      const prefix = nextUrgent.kind === "assignment" ? "Assignment" : "Quiz";
      const href =
        nextUrgent.kind === "assignment"
          ? `/student/courses/${courseId}/assignments/${nextUrgent.id}`
          : `/student/courses/${courseId}/quizzes/${nextUrgent.id}`;
      const isOverdue =
        nextUrgent.label === "due" && nextUrgent.date.getTime() < now.getTime();

      return {
        type: "due-item",
        title: `${prefix}: ${nextUrgent.title}`,
        actionHref: href,
        isLocked: false,
        status: isOverdue ? "overdue" : "available",
      };
    }
  }

  // Second priority: available or in-progress modules
  const available = moduleItems.find(
    (i) => i.status === "available" || i.status === "in_progress"
  );
  if (available) {
    return {
      type: "module",
      title: available.title,
      actionHref: available.actionHref,
      isLocked: available.status === "locked",
      status: available.status,
    };
  }

  // Fallback: any incomplete module
  const anyIncomplete = moduleItems.find((i) => i.status !== "completed");
  if (anyIncomplete) {
    return {
      type: "module",
      title: anyIncomplete.title,
      actionHref: anyIncomplete.actionHref,
      isLocked: anyIncomplete.status === "locked",
      status: anyIncomplete.status,
    };
  }

  return null;
}

// SIDEBAR ATTACHMENTS

export type ResourceAttachment = {
  id: string;
  title: string;
  url: string;
  source: string;
  fileName: string;
};

export function buildAttachments(
  assignments: StudentAssignment[],
  modules: CourseModuleItem[]
): ResourceAttachment[] {
  const seen = new Set<string>();
  const items: ResourceAttachment[] = [];

  const add = (
    title: string,
    url: string | null | undefined,
    source: string
  ) => {
    if (!url || seen.has(url)) return;
    seen.add(url);
    const fileName = decodeURIComponent(
      url.split("?")[0].split("/").pop() || "attachment"
    );
    items.push({
      id: `${source}-${title}-${url}`,
      title,
      url,
      source,
      fileName,
    });
  };

  assignments.forEach((a) => add(a.title, a.attachment_url, "Assignment"));
  modules.forEach((m) => add(m.title, m.attachment_url, m.type));

  return items;
}
