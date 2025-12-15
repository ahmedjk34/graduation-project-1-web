import { createInstructorModule } from "@/services/instructorService";
import { NextResponse } from "next/server";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    const { courseId } = await params;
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

    const module = await createInstructorModule({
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

    return NextResponse.json(module, { status: 201 });
  } catch (error) {
    console.error("Error creating module:", error);
    return NextResponse.json(
      {
        error: "Failed to create module",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

