"use client";

import Link from "next/link";
import axios from "axios";
import { useEffect, useMemo, useState } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { useAuth } from "@/context/AuthContext";
import styles from "@/styles/student-calendar.module.css";
import type {
  StudentAssignment,
  StudentCalendarData,
  StudentQuiz,
} from "@/types/serviceTypes";
import { formatDate } from "@/utils/generalUtils";
import { formatCourseName } from "@/utils/uiUtils";
import {
  LuArrowRight,
  LuCalendar,
  LuChevronLeft,
  LuChevronRight,
  LuClock,
} from "react-icons/lu";
import {
  CalendarEvent,
  ViewMode,
  WEEKDAYS,
  startOfDay,
  addDays,
  formatDayKey,
  getStartOfWeek,
  getMonthGridDates,
  getWeekDates,
  getCourseColor,
  getAssignmentStatus,
  getQuizStatus,
  getAssignmentAction,
  getQuizAction,
  getEventLabel,
} from "./calendarUtils";

export default function StudentCalendar() {
  const [calendarData, setCalendarData] = useState<StudentCalendarData | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // either month or week
  const [viewMode, setViewMode] = useState<ViewMode>("month");

  // the date that is currently focused on the calendar
  // for now, it's the current date
  const [focusedDate, setFocusedDate] = useState<Date>(new Date());

  const { user } = useAuth();
  const studentId = user?.id ?? null;

  const assignments = calendarData?.assignments ?? [];
  const quizzes = calendarData?.quizzes ?? [];

  useEffect(() => {
    if (!studentId) return;

    const fetchCalendar = async () => {
      try {
        setIsLoading(true);
        setErrorMessage(null);
        const response = await axios.get<StudentCalendarData>(
          "/api/student/calendar",
          { params: { studentId } }
        );
        setCalendarData(response.data);
      } catch (error) {
        console.error("Error fetching student calendar:", error);
        setErrorMessage("Failed to load calendar data.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchCalendar();
  }, [studentId]);

  const events = useMemo<CalendarEvent[]>(() => {
    const now = new Date();
    const items: CalendarEvent[] = [];

    assignments.forEach((assignment: StudentAssignment) => {
      if (!assignment.due_date) return;
      const dueDate = new Date(assignment.due_date);
      if (Number.isNaN(dueDate.getTime())) return;

      const status = getAssignmentStatus(
        dueDate,
        assignment.submission_status,
        now
      );
      const actionLabel = getAssignmentAction(
        status,
        assignment.submission_status
      );

      const actionHref =
        status === "completed" && assignment.submission_id
          ? `/student/submissions/${assignment.submission_id}`
          : assignment.course_id
          ? `/student/courses/${assignment.course_id}/assignments/${assignment.id}`
          : "#";

      items.push({
        id: assignment.id,
        kind: "assignment",
        title: assignment.title,
        course_id: assignment.course_id ?? null,
        course_code: assignment.course_code ?? null,
        course_name: assignment.course_name ?? null,
        due_at: assignment.due_date ?? null,
        starts_at: null,
        ends_at: null,
        status,
        actionLabel,
        actionHref,
        eventDate: dueDate,
      });
    });

    quizzes.forEach((quiz: StudentQuiz) => {
      const startsAt = quiz.starts_at ? new Date(quiz.starts_at) : null;
      const endsAt = quiz.ends_at ? new Date(quiz.ends_at) : null;
      const status = getQuizStatus(quiz, now);

      let eventDate = startsAt ?? endsAt;
      if (startsAt && now.getTime() >= startsAt.getTime() && endsAt) {
        eventDate = endsAt;
      }

      if (!eventDate || Number.isNaN(eventDate.getTime())) return;

      const actionLabel = getQuizAction(quiz, now, status);
      const actionHref =
        quiz.course_id && status === "completed"
          ? `/student/courses/${quiz.course_id}/quizzes/${quiz.id}/results`
          : quiz.course_id
          ? `/student/courses/${quiz.course_id}/quizzes/${quiz.id}`
          : "#";

      items.push({
        id: quiz.id,
        kind: "quiz",
        title: quiz.title,
        course_id: quiz.course_id ?? null,
        course_code: quiz.course_code ?? null,
        course_name: quiz.course_name ?? null,
        due_at: null,
        starts_at: quiz.starts_at ?? null,
        ends_at: quiz.ends_at ?? null,
        status,
        actionLabel,
        actionHref,
        eventDate,
      });
    });

    return items.sort((a, b) => a.eventDate.getTime() - b.eventDate.getTime());
  }, [assignments, quizzes]);

  const calendarDates = useMemo(() => {
    return viewMode === "month"
      ? getMonthGridDates(focusedDate)
      : getWeekDates(focusedDate);
  }, [focusedDate, viewMode]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    events.forEach((event) => {
      const key = formatDayKey(event.eventDate);
      const list = map.get(key) ?? [];
      list.push(event);
      map.set(key, list);
    });
    map.forEach((list) => {
      list.sort((a, b) => a.eventDate.getTime() - b.eventDate.getTime());
    });
    return map;
  }, [events]);

  const visibleRange = useMemo(() => {
    if (calendarDates.length === 0) {
      return { start: new Date(), end: new Date() };
    }
    const start = startOfDay(calendarDates[0]);
    const end = addDays(startOfDay(calendarDates[calendarDates.length - 1]), 1);
    return { start, end };
  }, [calendarDates]);

  const visibleEvents = useMemo(() => {
    return events.filter(
      (event) =>
        event.eventDate.getTime() >= visibleRange.start.getTime() &&
        event.eventDate.getTime() < visibleRange.end.getTime()
    );
  }, [events, visibleRange]);

  const todayItems = useMemo(() => {
    const now = new Date();
    const todayKey = formatDayKey(now);
    return events.filter((event) => {
      if (formatDayKey(event.eventDate) === todayKey) return true;
      if (event.kind === "quiz" && event.starts_at && event.ends_at) {
        const start = new Date(event.starts_at);
        const end = new Date(event.ends_at);
        return (
          now.getTime() >= start.getTime() && now.getTime() <= end.getTime()
        );
      }
      return false;
    });
  }, [events]);

  const monthLabel = focusedDate.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const weekStart = getStartOfWeek(focusedDate);
  const weekEnd = addDays(weekStart, 6);
  const weekLabel = `${weekStart.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  })} - ${weekEnd.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  })}`;

  const handlePrev = () => {
    setFocusedDate((prev) =>
      viewMode === "month"
        ? new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
        : addDays(prev, -7)
    );
  };

  const handleNext = () => {
    setFocusedDate((prev) =>
      viewMode === "month"
        ? new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
        : addDays(prev, 7)
    );
  };

  const handleToday = () => {
    setFocusedDate(new Date());
  };

  return (
    <div className={styles.page}>
      <Header />
      <main className={styles.main}>
        <div className={styles.container}>
          <header className={styles.header}>
            <div className={styles.headerContent}>
              <div className={styles.greetingWrapper}>
                <div className={styles.iconBox}>
                  <LuCalendar size={28} />
                </div>
                <div>
                  <h1 className={styles.title}>Student Calendar</h1>
                  <p className={styles.subtitle}>
                    Track deadlines, quiz windows, and what is happening this
                    week.
                  </p>
                </div>
              </div>
              <div className={styles.headerActions}>
                <span className={styles.dateBadge}>
                  <LuCalendar size={14} />
                  {new Date().toLocaleDateString("en-US", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </span>
              </div>
            </div>
          </header>

          {errorMessage && (
            <div className={styles.emptyState}>{errorMessage}</div>
          )}

          <div className={styles.contentLayout}>
            <div className={styles.mainColumn}>
              <section className={styles.calendarCard}>
                <div className={styles.calendarHeader}>
                  <div className={styles.calendarTitle}>
                    {viewMode === "month" ? monthLabel : weekLabel}
                  </div>
                  <div className={styles.calendarControls}>
                    <div className={styles.viewToggle}>
                      <button
                        type="button"
                        className={`${styles.toggleButton} ${
                          viewMode === "month" ? styles.toggleButtonActive : ""
                        }`}
                        aria-pressed={viewMode === "month"}
                        onClick={() => setViewMode("month")}
                      >
                        Month
                      </button>
                      <button
                        type="button"
                        className={`${styles.toggleButton} ${
                          viewMode === "week" ? styles.toggleButtonActive : ""
                        }`}
                        aria-pressed={viewMode === "week"}
                        onClick={() => setViewMode("week")}
                      >
                        Week
                      </button>
                    </div>
                    <div className={styles.navGroup}>
                      <button
                        type="button"
                        className={styles.navButton}
                        onClick={handlePrev}
                        aria-label="Previous"
                      >
                        <LuChevronLeft size={18} />
                      </button>
                      <button
                        type="button"
                        className={styles.navButton}
                        onClick={handleNext}
                        aria-label="Next"
                      >
                        <LuChevronRight size={18} />
                      </button>
                    </div>
                    <button
                      type="button"
                      className={styles.todayButton}
                      onClick={handleToday}
                    >
                      Today
                    </button>
                  </div>
                </div>

                <div className={styles.weekdayRow}>
                  {WEEKDAYS.map((day) => (
                    <div key={day} className={styles.weekdayCell}>
                      {day}
                    </div>
                  ))}
                </div>

                <div className={styles.calendarGrid}>
                  {calendarDates.map((date) => {
                    const dayKey = formatDayKey(date);
                    const dayEvents = eventsByDate.get(dayKey) ?? [];
                    const isToday = formatDayKey(new Date()) === dayKey;
                    const isOutside =
                      viewMode === "month" &&
                      date.getMonth() !== focusedDate.getMonth();
                    const displayEvents = dayEvents.slice(0, 3);
                    const overflowCount =
                      dayEvents.length > displayEvents.length
                        ? dayEvents.length - displayEvents.length
                        : 0;

                    return (
                      <div
                        key={dayKey}
                        className={`${styles.dayCell} ${
                          isToday ? styles.dayToday : ""
                        } ${isOutside ? styles.dayOutside : ""}`}
                      >
                        <div className={styles.dayNumber}>{date.getDate()}</div>
                        <div className={styles.eventList}>
                          {displayEvents.map((event) => {
                            const courseKey =
                              event.course_code || event.course_id || event.id;
                            const courseColor = getCourseColor(courseKey);
                            return (
                              <Link
                                key={`${event.kind}-${event.id}`}
                                href={event.actionHref}
                                className={styles.eventChip}
                                style={{
                                  ["--course-color" as any]: courseColor,
                                }}
                                title={`${
                                  event.title
                                } - Click to ${event.actionLabel.toLowerCase()}`}
                              >
                                {event.kind === "assignment" ? "A:" : "Q:"}{" "}
                                {event.title}
                              </Link>
                            );
                          })}
                          {overflowCount > 0 && (
                            <div className={styles.eventMore}>
                              +{overflowCount} more
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section>
                <div className={styles.sectionHeader}>
                  <h2 className={styles.sectionTitle}>Upcoming Items</h2>
                </div>
                <div className={styles.upcomingList}>
                  {isLoading ? (
                    <div className={styles.skeletonCard}>
                      <div className={styles.skeletonStack}>
                        <div className={styles.skeletonLine} />
                        <div className={styles.skeletonLine} />
                      </div>
                    </div>
                  ) : visibleEvents.length > 0 ? (
                    visibleEvents.map((event) => {
                      const courseKey =
                        event.course_code || event.course_id || event.id;
                      const courseColor = getCourseColor(courseKey);
                      const statusClass =
                        event.status === "overdue"
                          ? styles.statusOverdue
                          : event.status === "completed"
                          ? styles.statusCompleted
                          : styles.statusUpcoming;

                      const statusLabel =
                        event.status === "overdue"
                          ? "Overdue"
                          : event.status === "completed"
                          ? "Completed"
                          : "Upcoming";

                      const timeLabel =
                        event.kind === "assignment"
                          ? `Due ${formatDate(event.due_at ?? undefined)}`
                          : `Window ${
                              event.starts_at
                                ? formatDate(event.starts_at)
                                : "TBD"
                            } - ${
                              event.ends_at ? formatDate(event.ends_at) : "TBD"
                            }`;

                      return (
                        <div
                          key={`${event.kind}-${event.id}-list`}
                          className={styles.upcomingCard}
                          style={{
                            ["--course-color" as any]: courseColor,
                          }}
                        >
                          <div className={styles.upcomingTitle}>
                            {event.kind === "assignment"
                              ? "Assignment"
                              : "Quiz"}
                            : {event.title}
                          </div>
                          <div className={styles.upcomingMeta}>
                            <span
                              className={`${styles.statusBadge} ${statusClass}`}
                            >
                              {statusLabel}
                            </span>
                            <span>
                              {event.course_code ?? "Course"}{" "}
                              {event.course_name
                                ? `- ${event.course_name}`
                                : ""}
                            </span>
                            <span>{timeLabel}</span>
                          </div>
                          <Link
                            href={event.actionHref}
                            className={styles.actionLink}
                          >
                            {event.actionLabel} <LuArrowRight size={14} />
                          </Link>
                        </div>
                      );
                    })
                  ) : (
                    <div className={styles.emptyState}>
                      No events in this view.
                    </div>
                  )}
                </div>
              </section>
            </div>

            <aside className={styles.sidebarColumn}>
              <div className={styles.sidebarCard}>
                <div className={styles.sidebarHeader}>
                  <h2 className={styles.sidebarTitle}>
                    <LuClock size={16} /> Today
                  </h2>
                </div>
                <div className={styles.todayList}>
                  {isLoading ? (
                    <div className={styles.skeletonStack}>
                      <div className={styles.skeletonLine} />
                      <div className={styles.skeletonLine} />
                    </div>
                  ) : todayItems.length > 0 ? (
                    todayItems.map((event) => {
                      const courseKey =
                        event.course_code || event.course_id || event.id;
                      const courseColor = getCourseColor(courseKey);
                      return (
                        <div
                          key={`${event.kind}-${event.id}-today`}
                          className={styles.todayItem}
                          style={{
                            ["--course-color" as any]: courseColor,
                          }}
                        >
                          <div className={styles.todayTitle}>{event.title}</div>
                          <div className={styles.todayMeta}>
                            {formatCourseName(
                              event.course_code,
                              event.course_name
                            )}
                          </div>
                          <div className={styles.todayMeta}>
                            {getEventLabel(event)}
                          </div>
                          <Link
                            href={event.actionHref}
                            className={styles.actionLink}
                          >
                            {event.actionLabel} <LuArrowRight size={14} />
                          </Link>
                        </div>
                      );
                    })
                  ) : (
                    <div className={styles.emptyState}>No tasks today.</div>
                  )}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
