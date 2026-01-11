import { getCurrentUser } from "@/lib/session";
import {
  getStudentAssignmentDetail,
  upsertStudentSubmission,
} from "@/services/studentService";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string; assignmentId: string }> }
) {
  try {
    const { courseId, assignmentId } = await params;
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

    if (!assignmentId) {
      return NextResponse.json(
        { error: "assignmentId is required" },
        { status: 400 }
      );
    }

    const data = await getStudentAssignmentDetail(
      studentId,
      courseId,
      assignmentId
    );

    console.log("data", data);
    return NextResponse.json(data);
  } catch (error) {
    console.error(
      "Error in GET /api/student/courses/[courseId]/assignments/[assignmentId]:",
      error
    );

    if (error instanceof Error && error.message.includes("not found")) {
      return NextResponse.json(
        { error: "Assignment not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        error: "Failed to fetch assignment detail",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string; assignmentId: string }> }
) {
  try {
    const { courseId, assignmentId } = await params;
    const { studentId, content, attachmentUrl, circuitId, action } =
      await request.json();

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

    if (!assignmentId) {
      return NextResponse.json(
        { error: "assignmentId is required" },
        { status: 400 }
      );
    }

    if (!action || !["draft", "submit"].includes(action)) {
      return NextResponse.json(
        { error: "Valid action ('draft' or 'submit') is required" },
        { status: 400 }
      );
    }

    const data = await upsertStudentSubmission(studentId, assignmentId, {
      content,
      attachment_url: attachmentUrl,
      circuit_id: circuitId,
      action,
    });

    return NextResponse.json({ submission: data });
  } catch (error) {
    console.error(
      "Error in PUT /api/student/courses/[courseId]/assignments/[assignmentId]:",
      error
    );

    if (error instanceof Error && error.message.includes("at least one of")) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json(
      { error: "Failed to update submission" },
      { status: 500 }
    );
  }
}
