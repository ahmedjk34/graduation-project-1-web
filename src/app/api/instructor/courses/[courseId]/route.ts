import {
  getCourseDetail,
  updateInstructorCourse,
} from "@/services/instructorService";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    const { courseId } = await params;
    const data = await getCourseDetail(courseId);
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error fetching course detail:", error);

    if (error instanceof Error && error.message === "Course not found") {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    const { courseId } = await params;
    const { code, name, description, semester, status, instructorId } =
      await request.json();

    if (!courseId) {
      return NextResponse.json(
        { error: "courseId is required" },
        { status: 400 }
      );
    }

    // Call the service function to update the course
    const updatedCourse = await updateInstructorCourse({
      id: courseId,
      code,
      name,
      description,
      semester,
      status,
      instructorId,
    });

    return NextResponse.json(updatedCourse);
  } catch (error) {
    console.error("Error updating course:", error);

    return NextResponse.json(
      {
        error: "Failed to update course",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
