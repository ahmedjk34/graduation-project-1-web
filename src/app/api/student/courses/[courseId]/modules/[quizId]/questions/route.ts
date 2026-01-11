import {
  getNextQuestion,
  submitQuizQuestionAnswer,
} from "@/services/studentService";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: { courseId: string; quizId: string } }
) {
  try {
    const { courseId, quizId } = await params;

    const searchParams = request.nextUrl.searchParams;

    const currentQuestionOrderIndex = parseInt(
      searchParams.get("currentQuestionOrderIndex") || "0"
    );

    if (currentQuestionOrderIndex < 0) {
      return NextResponse.json(
        { error: "Invalid current question order index" },
        { status: 400 }
      );
    }

    // TO-DO: FIGURE OUT BEST WAY TO HANDLE OUT OF BOUNDS CURRENT QUESTION ORDER INDEX
    const questions = await getNextQuestion(
      courseId,
      quizId,
      currentQuestionOrderIndex
    );

    return NextResponse.json(questions);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch next question: " + error },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { courseId: string; quizId: string } }
) {
  try {
    const { courseId, quizId } = await params;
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
