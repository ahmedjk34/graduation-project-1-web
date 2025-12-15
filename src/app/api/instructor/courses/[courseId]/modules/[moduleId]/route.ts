import {
  updateInstructorModule,
  deleteInstructorModule,
} from "@/services/instructorService";
import { NextResponse } from "next/server";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ courseId: string; moduleId: string }> }
) {
  try {
    const { courseId, moduleId } = await params;
    const body = await request.json();

    const {
      title,
      type,
      status,
      content,
      attachmentUrl,
      startsAt,
      endsAt,
      templateId,
      instructorId,
    } = body;

    if (!instructorId) {
      return NextResponse.json(
        { error: "Instructor ID is required" },
        { status: 400 }
      );
    }

    if (!title || !type || !status) {
      return NextResponse.json(
        { error: "Title, type, and status are required" },
        { status: 400 }
      );
    }

    const module = await updateInstructorModule({
      module_id: moduleId,
      course_id: courseId,
      instructor_id: instructorId,
      title,
      type,
      status,
      content: content || null,
      attachment_url: attachmentUrl || null,
      starts_at: startsAt || null,
      ends_at: endsAt || null,
      template_id: templateId || null,
    });

    return NextResponse.json(module, { status: 200 });
  } catch (error) {
    console.error("Error updating module:", error);
    return NextResponse.json(
      {
        error: "Failed to update module",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ courseId: string; moduleId: string }> }
) {
  try {
    const { courseId, moduleId } = await params;
    const body = await request.json();
    const { instructorId } = body;

    if (!instructorId) {
      return NextResponse.json(
        { error: "Instructor ID is required" },
        { status: 400 }
      );
    }

    await deleteInstructorModule({
      module_id: moduleId,
      course_id: courseId,
      instructor_id: instructorId,
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("Error deleting module:", error);
    return NextResponse.json(
      {
        error: "Failed to delete module",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
