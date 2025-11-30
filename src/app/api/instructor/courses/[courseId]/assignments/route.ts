import { getInstructorAssignmentsData } from "@/services/instructorService";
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
