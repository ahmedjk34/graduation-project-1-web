import { NextRequest, NextResponse } from "next/server";
import {
  getInstructorQuizAttempt,
  gradeQuizAttempt,
} from "@/services/instructorService";

export async function GET(
  request: NextRequest,
  {
    params,
  }: {
    params: Promise<{ courseId: string; quizId: string; attemptId: string }>;
  }
) {
  try {
    const { courseId, quizId, attemptId } = await params;
    const searchParams = request.nextUrl.searchParams;
    const instructorId = searchParams.get("instructorId");

    if (!instructorId) {
      return NextResponse.json(
        { error: "instructorId is required" },
        { status: 400 }
      );
    }

    const data = await getInstructorQuizAttempt(
      courseId,
      quizId,
      attemptId,
      instructorId
    );

    return NextResponse.json(data);
  } catch (error) {
    console.error("Error fetching quiz attempt:", error);
    return NextResponse.json(
      {
        error: "Failed to fetch quiz attempt",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  {
    params,
  }: {
    params: Promise<{ courseId: string; quizId: string; attemptId: string }>;
  }
) {
  try {
    const { courseId, quizId, attemptId } = await params;
    const body = await request.json();
    const { instructorId, grades, questionWeights, showResults } = body;

    if (!instructorId) {
      return NextResponse.json(
        { error: "instructorId is required" },
        { status: 400 }
      );
    }

    if (!grades || !Array.isArray(grades)) {
      return NextResponse.json(
        { error: "grades array is required" },
        { status: 400 }
      );
    }

    const data = await gradeQuizAttempt(
      courseId,
      quizId,
      attemptId,
      instructorId,
      grades,
      questionWeights,
      showResults
    );

    return NextResponse.json(data);
  } catch (error) {
    console.error("Error grading quiz attempt:", error);
    return NextResponse.json(
      {
        error: "Failed to grade quiz attempt",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
