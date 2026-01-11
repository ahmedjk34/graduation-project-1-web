import React from 'react';
import { LuFlag } from 'react-icons/lu';
import styles from "@/styles/student-quiz.module.css";

type QuestionStatus = {
  id: string;
  order_index: number;
  status: 'answered' | 'unanswered';
};

type Props = {
  questions: QuestionStatus[];
  currentIndex: number;
  flaggedQuestions: Set<string>;
  onNavigate: (index: number) => void;
};

export default function QuizSidebar({ questions, currentIndex, flaggedQuestions, onNavigate }: Props) {
  const sortedQuestions = [...questions].sort((a, b) => a.order_index - b.order_index);

  return (
    <div className={styles.sidebarCard}>
      <h3 className={styles.sidebarTitle}>
        Questions
      </h3>
      
      <div className={styles.grid}>
        {sortedQuestions.map((q) => {
          const isCurrent = q.order_index === currentIndex;
          const isAnswered = q.status === 'answered';
          const isFlagged = flaggedQuestions.has(q.id);
          
          let className = styles.gridButton;
          if (isCurrent) className += ` ${styles.gridButtonCurrent}`;
          else if (isAnswered) className += ` ${styles.gridButtonAnswered}`;
          
          return (
            <button
              key={q.id}
              onClick={() => onNavigate(q.order_index)}
              className={className}
              title={`Question ${q.order_index}${isFlagged ? ' (Flagged)' : ''}`}
            >
              {q.order_index}
              {isFlagged && (
                <div className={styles.flagIndicator}>
                  <LuFlag className={styles.flagIcon} fill="currentColor" />
                </div>
              )}
            </button>
          );
        })}
      </div>

      <div className={styles.legend}>
        <div className={styles.legendItem}>
          <div className={`${styles.legendDot} ${styles.legendDotCurrent}`}></div>
          <span>Current</span>
        </div>
        <div className={styles.legendItem}>
          <div className={`${styles.legendDot} ${styles.legendDotAnswered}`}></div>
          <span>Answered</span>
        </div>
        <div className={styles.legendItem}>
          <div className={`${styles.legendDot} ${styles.legendDotUnanswered}`}></div>
          <span>Unanswered</span>
        </div>
        <div className={styles.legendItem}>
          <LuFlag className={`${styles.flagIcon} ${styles.flagIconSmall}`} fill="currentColor" />
          <span>Flagged</span>
        </div>
      </div>
    </div>
  );
}
