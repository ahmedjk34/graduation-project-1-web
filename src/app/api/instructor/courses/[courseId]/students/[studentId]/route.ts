import { removeStudentFromCourse } from "@/services/instructorService";
import { getCurrentUser } from "@/lib/session";
import { NextRequest, NextResponse } from "next/server";

export async function DELETE(
  request: NextRequest,
  {
    params,
  }: { params: Promise<{ courseId: string; studentId: string }> }
) {
  try {
    const { courseId, studentId } = await params;
    const user = await getCurrentUser();

    if (!user || user.role !== "instructor") {
      return NextResponse.json(
        { error: "Unauthorized: Instructor access required" },
        { status: 403 }
      );
    }

    if (!courseId) {
      return NextResponse.json(
        { error: "courseId is required" },
        { status: 400 }
      );
    }

    if (!studentId) {
      return NextResponse.json(
        { error: "studentId is required" },
        { status: 400 }
      );
    }

    await removeStudentFromCourse(courseId, studentId, user.id);
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("Error removing student:", error);

    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json({ error: error.message }, { status: 404 });
      }
      if (error.message.includes("Unauthorized")) {
        return NextResponse.json({ error: error.message }, { status: 403 });
      }
    }

    return NextResponse.json(
      {
        error: "Failed to remove student",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
