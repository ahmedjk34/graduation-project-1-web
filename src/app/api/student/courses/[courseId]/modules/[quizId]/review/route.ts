import { NextRequest, NextResponse } from "next/server";
import { getStudentQuizReview } from "@/services/studentService";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string; quizId: string }> }
) {
  try {
    const { courseId, quizId } = await params;
    const searchParams = request.nextUrl.searchParams;
    const studentId = searchParams.get("studentId");

    if (!studentId) {
      return NextResponse.json(
        { error: "studentId is required" },
        { status: 400 }
      );
    }

    const data = await getStudentQuizReview(courseId, quizId, studentId);

    return NextResponse.json(data);
  } catch (error) {
    console.error("Error fetching quiz review:", error);
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";

    if (errorMessage.includes("not yet available")) {
      return NextResponse.json(
        { error: errorMessage },
        { status: 403 }
      );
    }

    return NextResponse.json(
      {
        error: "Failed to fetch quiz review",
        message: errorMessage,
      },
      { status: 500 }
    );
  }
}
