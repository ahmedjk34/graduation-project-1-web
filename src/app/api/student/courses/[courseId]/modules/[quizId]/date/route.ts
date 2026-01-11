import { getQuizDate } from "@/services/studentService";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string; quizId: string }> }
) {
  try {
    const { courseId, quizId } = await params;

    if (!courseId || !quizId) {
      return NextResponse.json(
        { error: "courseId and quizId are required" },
        { status: 400 }
      );
    }

    const quizDate = await getQuizDate(courseId, quizId);

    return NextResponse.json(quizDate);
  } catch (error: any) {
    const errorMessage =
      error?.message || error?.toString() || "Unknown error occurred";

    // If quiz not found or not published, return 404 instead of 500
    const isNotFound =
      errorMessage.toLowerCase().includes("not found") ||
      errorMessage.toLowerCase().includes("not published");

    if (isNotFound) {
      return NextResponse.json({ error: errorMessage }, { status: 404 });
    }

    console.error("Error in GET /date:", error);
    return NextResponse.json(
      { error: "Failed to fetch quiz date: " + errorMessage },
      { status: 500 }
    );
  }
}
