import React from 'react';
import { LuCalendar, LuClock, LuLock } from 'react-icons/lu';
import Link from 'next/link';
import { LuArrowLeft } from 'react-icons/lu';
import styles from "@/styles/student-quiz.module.css";

type Props = {
  endsAt: Date;
  courseId: string;
};

export default function QuizLocked({ endsAt, courseId }: Props) {
  return (
    <div className={styles.page}>
      <main className={styles.statusContainer}>
        <div className={styles.statusCard}>
          <div className={styles.statusHeader}>
             <div className={styles.statusIconWrapper}>
                <LuLock className={styles.statusIconLocked} size={32} />
             </div>
          </div>
          
          <div className={styles.statusBody}>
            <div>
                <h2 className={styles.statusTitle}>Quiz Locked</h2>
                <p className={styles.statusDescription}>
                This quiz has ended and you did not start an attempt. The quiz is now locked and no longer available.
                </p>
            </div>
            
            <div className={styles.infoBox}>
              <div className={styles.infoRow}>
                <LuClock className={styles.iconOrange} size={20} />
                <div className={styles.infoRowContent}>
                  <span className={styles.infoLabel}>Ended</span>
                  <span className={styles.infoValue}>{endsAt.toLocaleString()}</span>
                </div>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", width: "100%" }}>
              <Link
                href={`/student/courses/${courseId}/modules`}
                className={`${styles.primaryButton} ${styles.finishButton} ${styles.fullWidthButton}`}
              >
                <LuArrowLeft size={16} /> Return to Modules
              </Link>
            </div>
          </div>
          
          <div className={styles.statusFooter}>
            Current Server Time: {new Date().toLocaleString()}
          </div>
        </div>
      </main>
    </div>
  );
}
