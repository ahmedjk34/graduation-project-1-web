import React from "react";
import Link from "next/link";
import { LuCheck, LuArrowRight, LuTrophy, LuCalendar } from "react-icons/lu";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import styles from "@/styles/student-quiz.module.css";

type Props = {
  score?: number | null;
  maxScore?: number | null;
  completedAt?: string | null;
  courseId: string;
};

export default function QuizFinished({
  score,
  maxScore,
  completedAt,
  courseId,
}: Props) {
  const hasScore = score !== undefined && score !== null;
  const percentage =
    hasScore && maxScore ? Math.round((score / maxScore) * 100) : 0;

  // Inline styles for score color as it's dynamic logic
  let scoreColor = "var(--text-main)";
  if (hasScore) {
    if (percentage >= 80) scoreColor = "var(--success-color)";
    else if (percentage >= 60) scoreColor = "var(--warning-color)";
    else scoreColor = "var(--danger-color)";
  }

  return (
    <div className={styles.page}>
      <Header />
      <main className={styles.statusContainer}>
        <div className={styles.statusCard}>
          <div className={`${styles.statusHeader} ${styles.successHeaderBg}`}>
            <div className={styles.statusIconWrapper}>
              <LuCheck className={styles.statusIconSuccess} size={40} />
              {hasScore && percentage >= 90 && (
                <div className={styles.trophyBadge}>
                  <LuTrophy size={20} />
                </div>
              )}
            </div>
          </div>

          <div className={styles.statusBody}>
            <div>
              <h2 className={styles.statusTitle}>Quiz Completed</h2>
              <p className={styles.statusDescription}>
                Your attempt has been successfully submitted and recorded.
              </p>
            </div>

            {hasScore ? (
              <div className={styles.scoreBox}>
                <p className={`${styles.infoLabel} ${styles.centerLabel}`}>
                  Your Score
                </p>
                <div className={styles.scoreDisplay}>
                  <span
                    className={styles.scoreValue}
                    style={{ color: scoreColor }}
                  >
                    {score}
                  </span>
                  <span className={styles.scoreMax}>/ {maxScore || 100}</span>
                </div>
              </div>
            ) : (
              <div className={`${styles.infoBox} ${styles.warningInfoBox}`}>
                Your score is pending grading or hidden.
              </div>
            )}

            {completedAt && (
              <div className={styles.completionDate}>
                <LuCalendar size={16} />
                Submitted on {new Date(completedAt).toLocaleString()}
              </div>
            )}

            <Link
              href={`/student/courses/${courseId}/modules`}
              className={`${styles.primaryButton} ${styles.finishButton} ${styles.fullWidthButton}`}
            >
              Return to Modules <LuArrowRight size={16} />
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
