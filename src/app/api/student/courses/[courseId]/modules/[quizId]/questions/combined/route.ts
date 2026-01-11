import { getQuizQuestionWithStatus } from "@/services/studentService";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string; quizId: string }> }
) {
  try {
    const { courseId, quizId } = await params;
    const searchParams = request.nextUrl.searchParams;
    const orderIndex = searchParams.get("orderIndex");
    const attemptId = searchParams.get("attemptId");

    if (!orderIndex) {
      return NextResponse.json(
        { error: "orderIndex parameter is required" },
        { status: 400 }
      );
    }

    if (!attemptId) {
      return NextResponse.json(
        { error: "attemptId parameter is required" },
        { status: 400 }
      );
    }

    const data = await getQuizQuestionWithStatus(
      quizId,
      attemptId,
      parseInt(orderIndex)
    );

    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch quiz question with status: " + error },
      { status: 500 }
    );
  }
}
