import React from 'react';
import { LuCalendar, LuClock, LuLock } from 'react-icons/lu';
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import styles from "@/styles/student-quiz.module.css";

type Props = {
  startsAt: Date;
  endsAt: Date | null;
  title?: string;
};

export default function QuizNotStarted({ startsAt, endsAt, title = "Quiz Unavailable" }: Props) {
  return (
    <div className={styles.page}>
      <Header />
      <main className={styles.statusContainer}>
        <div className={styles.statusCard}>
          <div className={styles.statusHeader}>
             <div className={styles.statusIconWrapper}>
                <LuLock className={styles.statusIconLocked} size={32} />
             </div>
          </div>
          
          <div className={styles.statusBody}>
            <div>
                <h2 className={styles.statusTitle}>{title}</h2>
                <p className={styles.statusDescription}>
                This quiz is currently locked. Please check back at the scheduled start time.
                </p>
            </div>
            
            <div className={styles.infoBox}>
              <div className={styles.infoRow}>
                <LuCalendar className={styles.iconBlue} size={20} />
                <div className={styles.infoRowContent}>
                  <span className={styles.infoLabel}>Opens</span>
                  <span className={styles.infoValue}>{startsAt.toLocaleString()}</span>
                </div>
              </div>
              
              {endsAt && (
                <div className={styles.infoRow}>
                  <LuClock className={styles.iconOrange} size={20} />
                  <div className={styles.infoRowContent}>
                    <span className={styles.infoLabel}>Closes</span>
                    <span className={styles.infoValue}>{endsAt.toLocaleString()}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
          
          <div className={styles.statusFooter}>
            Current Server Time: {new Date().toLocaleString()}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
