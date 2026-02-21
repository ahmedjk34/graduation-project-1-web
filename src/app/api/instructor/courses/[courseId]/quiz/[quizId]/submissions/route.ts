import { NextRequest, NextResponse } from "next/server";
import { getInstructorQuizSubmissions } from "@/services/instructorService";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string; quizId: string }> }
) {
  try {
    const { courseId, quizId } = await params;
    const searchParams = request.nextUrl.searchParams;
    const instructorId = searchParams.get("instructorId");

    if (!instructorId) {
      return NextResponse.json(
        { error: "instructorId is required" },
        { status: 400 }
      );
    }

    const submissions = await getInstructorQuizSubmissions(
      courseId,
      quizId,
      instructorId
    );

    return NextResponse.json(submissions);
  } catch (error) {
    console.error("Error fetching quiz submissions:", error);
    return NextResponse.json(
      {
        error: "Failed to fetch quiz submissions",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
