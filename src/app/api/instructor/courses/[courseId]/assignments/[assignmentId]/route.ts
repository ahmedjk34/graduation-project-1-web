import {
  updateInstructorAssignment,
  deleteInstructorAssignment,
  getAssignmentInfoInstructor,
} from "@/services/instructorService";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string; assignmentId: string }> }
) {
  try {
    const { courseId, assignmentId } = await params;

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

    const assignmentDetail = await getAssignmentInfoInstructor(assignmentId);

    return NextResponse.json(assignmentDetail);
  } catch (error) {
    console.error(
      "Error in GET /api/instructor/courses/[courseId]/assignments/[assignmentId]:",
      error
    );

    const message = error instanceof Error ? error.message : "Unknown error";

    if (message === "Assignment not found") {
      return NextResponse.json({ error: message }, { status: 404 });
    }

    return NextResponse.json(
      {
        error: "Failed to fetch assignment",
        message,
      },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string; assignmentId: string }> }
) {
  try {
    const { courseId, assignmentId } = await params;
    const {
      title,
      description,
      instructions,
      dueDate,
      maxPoints,
      status,
      templateId,
      attachmentUrl,
      instructorId,
    } = await request.json();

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

    if (!instructorId) {
      return NextResponse.json(
        { error: "instructorId is required" },
        { status: 400 }
      );
    }

    // Validate and ensure dueDate is in ISO format
    if (!dueDate) {
      return NextResponse.json(
        { error: "dueDate is required" },
        { status: 400 }
      );
    }

    // Ensure dueDate is a valid ISO string
    let dueDateISO: string;
    try {
      const dateObj = new Date(dueDate);
      if (isNaN(dateObj.getTime())) {
        return NextResponse.json(
          { error: "Invalid dueDate format" },
          { status: 400 }
        );
      }
      dueDateISO = dateObj.toISOString();
    } catch (error) {
      return NextResponse.json(
        { error: "Invalid dueDate format" },
        { status: 400 }
      );
    }

    const assignment = await updateInstructorAssignment({
      assignment_id: assignmentId,
      course_id: courseId,
      instructor_id: instructorId,
      title,
      description: description ?? null,
      instructions: instructions ?? null,
      due_date: dueDateISO,
      max_points: maxPoints,
      status,
      template_id: templateId ?? null,
      attachment_url: attachmentUrl ?? null,
    });

    return NextResponse.json(assignment, { status: 200 });
  } catch (error) {
    console.error(
      "Error in PATCH /api/instructor/courses/[courseId]/assignments/[assignmentId]:",
      error
    );

    const message = error instanceof Error ? error.message : "Unknown error";

    if (message === "Assignment not found") {
      return NextResponse.json({ error: message }, { status: 404 });
    }

    if (message.includes("not authorized")) {
      return NextResponse.json({ error: message }, { status: 403 });
    }

    return NextResponse.json(
      {
        error: "Failed to update assignment",
        message,
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string; assignmentId: string }> }
) {
  try {
    const { courseId, assignmentId } = await params;
    const { instructorId } = await request.json();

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

    if (!instructorId) {
      return NextResponse.json(
        { error: "instructorId is required" },
        { status: 400 }
      );
    }

    await deleteInstructorAssignment(assignmentId, instructorId);

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error(
      "Error in DELETE /api/instructor/courses/[courseId]/assignments/[assignmentId]:",
      error
    );

    const message = error instanceof Error ? error.message : "Unknown error";

    if (message === "Assignment not found") {
      return NextResponse.json({ error: message }, { status: 404 });
    }

    if (message.includes("not authorized")) {
      return NextResponse.json({ error: message }, { status: 403 });
    }

    return NextResponse.json(
      {
        error: "Failed to delete assignment",
        message,
      },
      { status: 500 }
    );
  }
}
