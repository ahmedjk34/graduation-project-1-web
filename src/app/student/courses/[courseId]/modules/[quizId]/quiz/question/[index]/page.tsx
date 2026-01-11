"use client";
import { QuizQuestion } from "@/types";
import axios from "axios";
import { useParams } from "next/navigation";
import React, { useEffect, useState } from "react";

type Props = {};

function page({}: Props) {
  const { courseId, quizId, index } = useParams();
  const [question, setQuestion] = useState<QuizQuestion | null>(null);

  useEffect(() => {
    (async function getQuestion() {
      const response = await axios.get(
        `/api/student/courses/${courseId}/modules/${quizId}/questions?currentQuestionOrderIndex=${index}`
      );
      setQuestion(response.data);
    })();
  }, [courseId, quizId, index]);

  //conditional rendering based on question type

  return <div>page</div>;
}

export default page;
