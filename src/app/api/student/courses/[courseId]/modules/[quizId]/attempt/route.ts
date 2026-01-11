import { getQuizAttempt, createQuizAttempt } from "@/services/studentService";
import { NextRequest, NextResponse } from "next/server";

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

    const attempt = await getQuizAttempt(quizId, studentId);

    return NextResponse.json(attempt);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch quiz attempt: " + error },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string; quizId: string }> }
) {
  try {
    const { courseId, quizId } = await params;
    const body = await request.json();
    const { studentId } = body;

    if (!studentId) {
      return NextResponse.json(
        { error: "studentId is required" },
        { status: 400 }
      );
    }

    // First check if attempt already exists
    let attempt = await getQuizAttempt(quizId, studentId);

    // If no attempt exists, create one
    if (!attempt) {
      attempt = await createQuizAttempt(quizId, studentId);
    }

    return NextResponse.json(attempt);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to create/fetch quiz attempt: " + error },
      { status: 500 }
    );
  }
}
