import { submitQuizQuestionAnswer } from "@/services/studentService";
import { NextRequest, NextResponse } from "next/server";


export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string; quizId: string }> }
) {
  try {
    const body = await request.json();
    const { attemptId, questionId, answer } = body;

    if (!attemptId || !questionId || !answer) {
      return NextResponse.json(
        { error: "attemptId, questionId, and answer are required" },
        { status: 400 }
      );
    }

    const result = await submitQuizQuestionAnswer(
      attemptId,
      questionId,
      answer
    );

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to submit answer: " + error },
      { status: 500 }
    );
  }
}
