import { getCurrentUser } from "@/lib/session";
import { getStudentCalendarData } from "@/services/studentService";
import { NextRequest, NextResponse } from "next/server";

// meow meow meow
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const studentIdParam = searchParams.get("studentId");

    let studentId = studentIdParam;
    if (!studentId) {
      const user = await getCurrentUser();
      studentId = user?.id ?? null;
    }

    if (!studentId) {
      return NextResponse.json(
        { error: "studentId is required" },
        { status: 400 }
      );
    }

    const data = await getStudentCalendarData(studentId);
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error in GET /api/student/calendar:", error);
    return NextResponse.json(
      {
        error: "Failed to fetch student calendar data",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
