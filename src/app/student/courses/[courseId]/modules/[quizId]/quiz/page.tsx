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

type Props = {};

function page({}: Props) {
  const { courseId, quizId } = useParams();
  const [quizDate, setQuizDate] = useState<{
    starts_at: string;
    ends_at: string;
  } | null>(null);

  useEffect(() => {
    (async function getQuizData() {
      try {
        const response = await axios.get(
          `/api/student/courses/${courseId}/modules/${quizId}/date`
        );
        setQuizDate(response.data);
      } catch (error) {
        console.error("Error fetching quiz date:", error);
      }
    })();
  }, [courseId, quizId]);

  const currentDate = new Date();
  const startsAt = quizDate?.starts_at ? new Date(quizDate.starts_at) : null;
  const endsAt = quizDate?.ends_at ? new Date(quizDate.ends_at) : null;

  if (startsAt && currentDate < startsAt) {
    return <div>Quiz has not started yet</div>;
  }
  if (endsAt && currentDate > endsAt) {
    return <div>Quiz has ended</div>;
  }

  redirect(`/student/courses/${courseId}/modules/${quizId}/quiz/question/1`);
}

export default page;
