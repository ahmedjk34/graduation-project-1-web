import { getNextQuestion } from "@/services/studentService";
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
