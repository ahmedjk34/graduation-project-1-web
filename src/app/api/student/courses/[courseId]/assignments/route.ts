import { getCurrentUser } from "@/lib/session";
import { getStudentCourseAssignments } from "@/services/studentService";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    const { courseId } = await params;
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

    if (!courseId) {
      return NextResponse.json(
        { error: "courseId is required" },
        { status: 400 }
      );
    }

    const data = await getStudentCourseAssignments(studentId, courseId);
    return NextResponse.json(data);
  } catch (error) {
    console.error(
      "Error in GET /api/student/courses/[courseId]/assignments:",
      error
    );

    if (error instanceof Error && error.message.includes("Course not found")) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    return NextResponse.json(
      {
        error: "Failed to fetch student assignments",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
