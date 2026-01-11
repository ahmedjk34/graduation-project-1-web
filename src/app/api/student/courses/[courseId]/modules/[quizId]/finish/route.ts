import { finishQuizAttempt } from "@/services/studentService";
import { NextRequest, NextResponse } from "next/server";

export async function POST(
  request: NextRequest,
  { params }: { params: { courseId: string; quizId: string } }
) {
  try {
    const body = await request.json();
    const { attemptId } = body;

    if (!attemptId) {
      return NextResponse.json(
        { error: "attemptId is required" },
        { status: 400 }
      );
    }

    const result = await finishQuizAttempt(attemptId);

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to finish quiz attempt: " + error },
      { status: 500 }
    );
  }
}
