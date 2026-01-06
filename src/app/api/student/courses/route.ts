import { getCurrentUser } from "@/lib/session";
import { getStudentCoursesOverview } from "@/services/studentService";
import { NextRequest, NextResponse } from "next/server";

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

    const data = await getStudentCoursesOverview(studentId);
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error in GET /api/student/courses:", error);
    return NextResponse.json(
      {
        error: "Failed to fetch student courses data",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
