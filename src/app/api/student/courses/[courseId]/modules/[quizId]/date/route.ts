import { getQuizDate } from "@/services/studentService";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: { courseId: string; quizId: string } }
) {
  try {
    console.log("params", params);
    const { courseId, quizId } = await params;

    const quizDate = await getQuizDate(courseId, quizId);

    return NextResponse.json(quizDate);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch quiz date: " + error },
      { status: 500 }
    );
  }
}
