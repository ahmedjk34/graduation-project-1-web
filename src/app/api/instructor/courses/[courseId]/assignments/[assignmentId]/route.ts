import { getAssignmentInfoInstructor } from "@/services/instructorService";
import { NextResponse } from "next/server";

export async function GET(
  _request: Request,
  { params }: { params: { courseId: string; assignmentId: string } }
) {
  try {
    const { assignmentId } = params;
    const data = await getAssignmentInfoInstructor(assignmentId);
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error fetching assignment:", error);

    if (error instanceof Error && error.message === "Assignment not found") {
      return NextResponse.json(
        { error: "Assignment not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
