"use client";

import Link from "next/link";
import { useMemo } from "react";
import styles from "@/styles/student-course-detail.module.css";
import type {
  StudentAssignment,
  StudentCourseDetail,
  StudentQuiz,
} from "@/types/serviceTypes";
import type { ModuleTimelineData } from "@/utils/studentStatusHelpers";
import { LuArrowRight } from "react-icons/lu";
import { getNextItem, buildAttachments } from "@/utils/studentStatusHelpers";

type CourseDetailSidebarProps = {
  courseId: string;
  moduleItems: ModuleTimelineData[];
  slideDecks: StudentCourseDetail["slide_decks"];
  assignments: StudentAssignment[];
  quizzes: StudentQuiz[];
  modules: StudentCourseDetail["modules"];
};

export function CourseDetailSidebar({
  courseId,
  moduleItems,
  slideDecks,
  assignments,
  quizzes,
  modules,
}: CourseDetailSidebarProps) {
  const nextItem = useMemo(
    () => getNextItem(assignments, quizzes, moduleItems, courseId),
    [assignments, quizzes, moduleItems, courseId]
  );

  const attachments = useMemo(
    () => buildAttachments(assignments, modules),
    [assignments, modules]
  );

  const getButtonLabel = () => {
    if (!nextItem) return "No items yet";
    if (nextItem.status === "in_progress") return "Resume next item";
    if (nextItem.status === "overdue") return "Complete overdue item";
    return "Start next item";
  };

  return (
    <aside className={styles.sidebarColumn}>
      <div className={styles.stickyPanel}>
        {/* Start Next Item Card */}
        <div className={styles.startCard}>
          <h3 className={styles.startTitle}>Start next item</h3>
          {nextItem ? (
            nextItem.isLocked ? (
              <div className={styles.startButtonDisabled}>Locked</div>
            ) : (
              <Link href={nextItem.actionHref} className={styles.startButton}>
                {getButtonLabel()}
                <LuArrowRight size={16} />
              </Link>
            )
          ) : (
            <div className={styles.startButtonDisabled}>No items yet</div>
          )}
          <span className={styles.startHint}>
            {nextItem
              ? `Next up: ${nextItem.title}`
              : "Check back once items are published."}
          </span>
        </div>

        {/* Resources Card */}
        <div className={styles.resourcesCard}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionTitleRow}>
              <h2 className={styles.sectionTitle}>Resources</h2>
            </div>
            <Link
              href={`/student/courses/${courseId}/resources`}
              className={styles.sectionAction}
            >
              View all
              <LuArrowRight size={16} />
            </Link>
          </div>

          {/* Slide Decks */}
          <div className={styles.resourceGroup}>
            <h3 className={styles.resourceGroupTitle}>Slide decks</h3>
            {slideDecks.length === 0 ? (
              <div className={styles.sectionEmpty}>No slide decks yet.</div>
            ) : (
              <div className={styles.resourceList}>
                {slideDecks.map((deck) => (
                  <div key={deck.id} className={styles.resourceRow}>
                    <div>
                      <span className={styles.resourceName}>
                        {deck.filename}
                      </span>
                      <span className={styles.resourceMeta}>
                        {deck.file_type.toUpperCase()} -{" "}
                        {deck.total_slides ?? "Slides TBD"}
                      </span>
                    </div>
                    {deck.attachment_url ? (
                      <a
                        href={deck.attachment_url}
                        className={styles.resourceLink}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Open
                      </a>
                    ) : (
                      <span className={styles.resourceMuted}>Unavailable</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Attachments */}
          <div className={styles.resourceGroup}>
            <h3 className={styles.resourceGroupTitle}>Attachments</h3>
            {attachments.length === 0 ? (
              <div className={styles.sectionEmpty}>No attachments yet.</div>
            ) : (
              <div className={styles.resourceList}>
                {attachments.map((item) => (
                  <div key={item.id} className={styles.resourceRow}>
                    <div>
                      <span className={styles.resourceName}>
                        {item.fileName}
                      </span>
                      <span className={styles.resourceMeta}>
                        {item.source}: {item.title}
                      </span>
                    </div>
                    <a
                      href={item.url}
                      className={styles.resourceLink}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Download
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
