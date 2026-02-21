import { NextRequest, NextResponse } from "next/server";
import {
  getInstructorQuiz,
  updateInstructorQuiz,
} from "@/services/instructorService";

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

    const data = await getInstructorQuiz(courseId, quizId, instructorId);

    return NextResponse.json(data);
  } catch (error) {
    console.error("Error fetching quiz:", error);
    return NextResponse.json(
      {
        error: "Failed to fetch quiz",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string; quizId: string }> }
) {
  try {
    const { courseId, quizId } = await params;
    const body = await request.json();
    const {
      instructorId,
      title,
      status,
      starts_at,
      ends_at,
      content,
      questions,
    } = body;

    if (!instructorId) {
      return NextResponse.json(
        { error: "instructorId is required" },
        { status: 400 }
      );
    }

    const data = await updateInstructorQuiz(
      courseId,
      quizId,
      instructorId,
      {
        title,
        status,
        starts_at,
        ends_at,
        content,
      },
      questions
    );

    return NextResponse.json(data);
  } catch (error) {
    console.error("Error updating quiz:", error);
    return NextResponse.json(
      {
        error: "Failed to update quiz",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
