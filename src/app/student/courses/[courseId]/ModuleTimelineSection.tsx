"use client";

import Link from "next/link";
import styles from "@/styles/student-course-detail.module.css";
import type { ModuleTimelineData, ModuleStatus } from "@/utils/studentStatusHelpers";
import {
  LuArrowRight,
  LuBeaker,
  LuBookOpen,
  LuCheckCheck,
  LuClipboardList,
  LuFileText,
} from "react-icons/lu";

type ModuleTimelineSectionProps = {
  moduleItems: ModuleTimelineData[];
  moduleCount: number;
};

const MODULE_ICONS: Record<string, JSX.Element> = {
  Lecture: <LuBookOpen size={18} />,
  Slides: <LuFileText size={18} />,
  Lab: <LuBeaker size={18} />,
  Assignment: <LuClipboardList size={18} />,
  Quiz: <LuCheckCheck size={18} />,
};

const STATUS_CLASSES: Record<ModuleStatus, string> = {
  completed: styles.statusCompleted,
  closed: styles.statusOverdue,
  locked: styles.statusLocked,
  in_progress: styles.statusInProgress,
  available: styles.statusAvailable,
};

export function ModuleTimelineSection({ moduleItems, moduleCount }: ModuleTimelineSectionProps) {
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
          <div className={styles.sectionEmpty}>No modules have been published yet.</div>
        ) : (
          moduleItems.map((item, index) => (
            <div key={item.id} className={styles.timelineItem}>
              <div className={styles.timelineMarker}>
                <span className={`${styles.timelineDot} ${STATUS_CLASSES[item.status]}`} />
                {index < moduleItems.length - 1 && <span className={styles.timelineLine} />}
              </div>
              <div className={styles.timelineCard}>
                <div className={styles.moduleHeader}>
                  <div className={styles.moduleIcon}>
                    {MODULE_ICONS[item.type] ?? <LuFileText size={18} />}
                  </div>
                  <div className={styles.moduleMain}>
                    <h3 className={styles.moduleTitle}>{item.title}</h3>
                    <span className={styles.moduleMeta}>{item.type}</span>
                  </div>
                  <span className={`${styles.statusBadge} ${STATUS_CLASSES[item.status]}`}>
                    {item.statusLabel}
                  </span>
                </div>
                <div className={styles.moduleDetails}>
                  <span className={styles.moduleSchedule}>{item.scheduleLabel}</span>
                  {item.lockLabel && <span className={styles.moduleLock}>{item.lockLabel}</span>}
                </div>
                <div className={styles.moduleActions}>
                  <Link href={item.actionHref} className={styles.actionButton}>
                    {item.actionLabel}
                    <LuArrowRight size={14} />
                  </Link>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

// Re-export types for backward compatibility
export type { ModuleTimelineData as ModuleTimelineItem, ModuleStatus };
