import { NextRequest, NextResponse } from "next/server";
import { createInstructorQuiz } from "@/services/instructorService";

export async function POST(
  request: NextRequest,
  { params }: { params: { courseId: string } }
) {
  try {
    const body = await request.json();
    const {
      questions,
      courseId,
      moduleTitle,
      status,
      instructorId,
      quizDescription,
    } = body;
    await createInstructorQuiz(
      questions,
      courseId,
      moduleTitle,
      status,
      instructorId,
      quizDescription
    );
    return NextResponse.json(
      { message: "Quiz created successfully" },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error creating quiz:", error);
    return NextResponse.json(
      {
        error: "Failed to create quiz",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
