"use client";

import Link from "next/link";
import styles from "@/styles/student-course-detail.module.css";
import {
  LuArrowRight,
  LuBeaker,
  LuBookOpen,
  LuCheckCheck,
  LuClipboardList,
  LuFileText,
} from "react-icons/lu";

export type ModuleStatus =
  | "available"
  | "locked"
  | "closed"
  | "completed"
  | "in_progress";

export type ModuleTimelineItem = {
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

type ModuleTimelineSectionProps = {
  moduleItems: ModuleTimelineItem[];
  moduleCount: number;
};

function getModuleIcon(type: string) {
  switch (type) {
    case "Lecture":
      return <LuBookOpen size={18} />;
    case "Slides":
      return <LuFileText size={18} />;
    case "Lab":
      return <LuBeaker size={18} />;
    case "Assignment":
      return <LuClipboardList size={18} />;
    case "Quiz":
      return <LuCheckCheck size={18} />;
    default:
      return <LuFileText size={18} />;
  }
}

function getStatusClass(status: ModuleStatus) {
  if (status === "completed") return styles.statusCompleted;
  if (status === "closed") return styles.statusOverdue;
  if (status === "locked") return styles.statusLocked;
  if (status === "in_progress") return styles.statusInProgress;
  return styles.statusAvailable;
}

export function ModuleTimelineSection({
  moduleItems,
  moduleCount,
}: ModuleTimelineSectionProps) {
  return (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <div className={styles.sectionTitleRow}>
          <h2 className={styles.sectionTitle}>Module timeline</h2>
          <span className={styles.sectionCount}>{moduleCount}</span>
        </div>
      </div>

      <div className={styles.timeline}>
        {moduleItems.length === 0 ? (
          <div className={styles.sectionEmpty}>
            No modules have been published yet.
          </div>
        ) : (
          moduleItems.map((item, index) => {
            const statusClass = getStatusClass(item.status);

            return (
              <div key={item.id} className={styles.timelineItem}>
                <div className={styles.timelineMarker}>
                  <span
                    className={`${styles.timelineDot} ${statusClass}`}
                  />
                  {index < moduleItems.length - 1 && (
                    <span className={styles.timelineLine} />
                  )}
                </div>
                <div className={styles.timelineCard}>
                  <div className={styles.moduleHeader}>
                    <div className={styles.moduleIcon}>
                      {getModuleIcon(item.type)}
                    </div>
                    <div className={styles.moduleMain}>
                      <h3 className={styles.moduleTitle}>{item.title}</h3>
                      <span className={styles.moduleMeta}>{item.type}</span>
                    </div>
                    <span
                      className={`${styles.statusBadge} ${statusClass}`}
                    >
                      {item.statusLabel}
                    </span>
                  </div>
                  <div className={styles.moduleDetails}>
                    <span className={styles.moduleSchedule}>
                      {item.scheduleLabel}
                    </span>
                    {item.lockLabel && (
                      <span className={styles.moduleLock}>
                        {item.lockLabel}
                      </span>
                    )}
                  </div>
                  <div className={styles.moduleActions}>
                    <Link
                      href={item.actionHref}
                      className={styles.actionButton}
                    >
                      {item.actionLabel}
                      <LuArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
