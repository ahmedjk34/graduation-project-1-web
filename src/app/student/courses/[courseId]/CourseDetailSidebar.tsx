"use client";

import Link from "next/link";
import { useMemo } from "react";
import styles from "@/styles/student-course-detail.module.css";
import type { StudentAssignment, StudentCourseDetail } from "@/types/serviceTypes";
import type { ModuleTimelineItem } from "./ModuleTimelineSection";
import { LuArrowRight } from "react-icons/lu";

type ResourceAttachment = {
  id: string;
  title: string;
  url: string;
  source: string;
  fileName: string;
};

type CourseDetailSidebarProps = {
  courseId: string;
  moduleItems: ModuleTimelineItem[];
  slideDecks: StudentCourseDetail["slide_decks"];
  assignments: StudentAssignment[];
  modules: StudentCourseDetail["modules"];
};

function getFileName(url: string) {
  const cleaned = url.split("?")[0];
  const parts = cleaned.split("/");
  const name = parts[parts.length - 1] || "attachment";
  return decodeURIComponent(name);
}

export function CourseDetailSidebar({
  courseId,
  moduleItems,
  slideDecks,
  assignments,
  modules,
}: CourseDetailSidebarProps) {
  const nextModule = useMemo(() => {
    const available = moduleItems.find(
      (item) => item.status === "available" || item.status === "in_progress"
    );
    if (available) return available;
    return moduleItems.find((item) => item.status !== "completed") ?? null;
  }, [moduleItems]);

  const attachments = useMemo<ResourceAttachment[]>(() => {
    const items: ResourceAttachment[] = [];
    const seen = new Set<string>();

    const addAttachment = (title: string, url: string, source: string) => {
      if (!url || seen.has(url)) return;
      seen.add(url);
      items.push({
        id: `${source}-${title}-${url}`,
        title,
        url,
        source,
        fileName: getFileName(url),
      });
    };

    assignments.forEach((assignment) => {
      if (assignment.attachment_url) {
        addAttachment(assignment.title, assignment.attachment_url, "Assignment");
      }
    });

    modules.forEach((module) => {
      if (module.attachment_url) {
        addAttachment(module.title, module.attachment_url, module.type);
      }
    });

    return items;
  }, [assignments, modules]);

  return (
    <aside className={styles.sidebarColumn}>
      <div className={styles.stickyPanel}>
        <div className={styles.startCard}>
          <h3 className={styles.startTitle}>Start next item</h3>
          {nextModule ? (
            nextModule.status === "locked" ? (
              <div className={styles.startButtonDisabled}>
                {nextModule.lockLabel ?? "Locked"}
              </div>
            ) : (
              <Link
                href={nextModule.actionHref}
                className={styles.startButton}
              >
                {nextModule.status === "in_progress"
                  ? "Resume next item"
                  : "Start next item"}
                <LuArrowRight size={16} />
              </Link>
            )
          ) : (
            <div className={styles.startButtonDisabled}>No modules yet</div>
          )}
          <span className={styles.startHint}>
            {nextModule
              ? `Next up: ${nextModule.title}`
              : "Check back once modules are published."}
          </span>
        </div>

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
