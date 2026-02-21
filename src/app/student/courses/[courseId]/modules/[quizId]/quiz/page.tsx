// Mental model is:
// Fetch the quiz start and end dates
// IF => Quiz did not start yet, show a countdown timer with some extra details
// IF => Quiz has started, start with the  first quiz question
// IF => Quiz has ended, show the quiz results

// Also note: the relative route should be same for instructor and student, since we store in DB
"use client";
import { redirect, useParams } from "next/navigation";
import React, { useEffect, useState } from "react";
import axios from "axios";
import { useAuth } from "@/context/AuthContext";
import QuizNotStarted from "./components/QuizNotStarted";
import QuizFinished from "./components/QuizFinished";
import QuizLocked from "./components/QuizLocked";
import { QuizAttempt } from "@/types";
import { Footer } from "@/components/layout/Footer";
import styles from "@/styles/student-quiz.module.css";

type Props = {};

type QuizDate = {
  starts_at: string;
  ends_at: string;
};

function page({}: Props) {
  const { courseId, quizId } = useParams();
  const { user } = useAuth();
  const [quizDate, setQuizDate] = useState<QuizDate | null>(null);
  const [attempt, setAttempt] = useState<QuizAttempt | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;

    (async function getQuizBasicData() {
      try {
        setLoading(true);
        setError(null);
        const [dateRes, attemptRes] = await Promise.all([
          axios.get(`/api/student/courses/${courseId}/modules/${quizId}/date`),
          axios.get(
            `/api/student/courses/${courseId}/modules/${quizId}/attempt?studentId=${user.id}`
          ),
        ]);

        setQuizDate(dateRes.data);
        setAttempt(attemptRes.data);
      } catch (error: any) {
        console.error("Error fetching quiz data:", error);
        if (error?.response?.data?.error) {
          setError(error.response.data.error);
        } else {
          setError("Failed to load quiz");
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [courseId, quizId, user]);

  const currentDate = new Date();
  const startsAt = quizDate?.starts_at ? new Date(quizDate.starts_at) : null;
  const endsAt = quizDate?.ends_at ? new Date(quizDate.ends_at) : null;

  if (loading) {
    return (
      <div className={styles.page}>
        <div className={styles.loadingContainer}>
          <div className={styles.spinner}></div>
        </div>
      </div>
    );
  }

  if (error || !quizDate || !startsAt || !endsAt) {
    return (
      <div className={styles.page}>
        <main className={styles.statusContainer}>
          <div className={styles.statusCard}>
            <div className={styles.statusBody}>
              <h2 className={styles.statusTitle}>Quiz Not Available</h2>
              <p className={styles.statusDescription}>
                {error ||
                  "This quiz is not currently available. It may be in draft status or has been removed."}
              </p>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  // 1. Quiz not started yet
  if (startsAt && currentDate < startsAt) {
    return <QuizNotStarted startsAt={startsAt} endsAt={endsAt} />;
  }

  // 2. Quiz finished (Attempt submitted OR Time ended)
  // If attempt exists and is completed -> Finished
  // If time ended -> Also finished but would have many Null values for score and max score
  const isFinished = !!attempt?.completed_at;
  const timeEnded = !!endsAt && currentDate > endsAt;
  const hasNoAttempt = !attempt || !attempt.started_at;

  // If quiz ended and student never started an attempt -> Locked
  if (timeEnded && hasNoAttempt) {
    return (
      <QuizLocked
        endsAt={endsAt}
        courseId={courseId as string}
      />
    );
  }

  // If attempt was completed -> Show finished page
  if (isFinished) {
      return (
        <QuizFinished
          score={attempt?.score}
          maxScore={attempt?.max_score}
          completedAt={attempt?.completed_at ?? null}
          courseId={courseId as string}
          quizId={quizId as string}
        />
      );
  }

  // If time ended but attempt exists (incomplete) -> Show finished page
  if (timeEnded) {
      return (
        <QuizFinished
          score={attempt?.score}
          maxScore={attempt?.max_score}
          completedAt={attempt?.completed_at ?? null}
          courseId={courseId as string}
          quizId={quizId as string}
        />
      );
  }

  // 3. Quiz available and not finished -> Redirect to first question
  redirect(`/student/courses/${courseId}/modules/${quizId}/quiz/question/1`);
}

export default page;
