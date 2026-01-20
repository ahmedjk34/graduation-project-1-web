import {
  getCourseEnrolledStudents,
  enrollStudentInCourse,
} from "@/services/instructorService";
import { getCurrentUser } from "@/lib/session";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    const { courseId } = await params;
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

    const data = await getCourseEnrolledStudents(courseId, user.id);
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error fetching enrolled students:", error);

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
        error: "Failed to fetch enrolled students",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    const { courseId } = await params;
    const { studentId } = await request.json();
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

    const data = await enrollStudentInCourse(courseId, studentId, user.id);
    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    console.error("Error enrolling student:", error);

    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json({ error: error.message }, { status: 404 });
      }
      if (error.message.includes("Unauthorized")) {
        return NextResponse.json({ error: error.message }, { status: 403 });
      }
      if (error.message.includes("already enrolled")) {
        return NextResponse.json({ error: error.message }, { status: 409 });
      }
    }

    return NextResponse.json(
      {
        error: "Failed to enroll student",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
