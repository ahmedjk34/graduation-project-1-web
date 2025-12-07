import {
  getInstructorAssignmentsData,
  createInstructorAssignment,
} from "@/services/instructorService";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    const { courseId } = await params;

    if (!courseId) {
      return NextResponse.json(
        { error: "courseId is required" },
        { status: 400 }
      );
    }

    // Fetch assignments for the given courseId
    const assignmentsData = await getInstructorAssignmentsData(courseId);

    return NextResponse.json(assignmentsData);
  } catch (error) {
    console.error(
      "Error in GET /api/instructor/courses/[courseId]/assignments:",
      error
    );

    return NextResponse.json(
      {
        error: "Failed to fetch assignments data",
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

    const assignment = await createInstructorAssignment({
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

    return NextResponse.json(assignment, { status: 201 });
  } catch (error) {
    console.error(
      "Error in POST /api/instructor/courses/[courseId]/assignments:",
      error
    );

    const message = error instanceof Error ? error.message : "Unknown error";

    if (message === "Course not found") {
      return NextResponse.json({ error: message }, { status: 404 });
    }

    if (message.includes("not authorized")) {
      return NextResponse.json({ error: message }, { status: 403 });
    }

    return NextResponse.json(
      {
        error: "Failed to create assignment",
        message,
      },
      { status: 500 }
    );
  }
}
