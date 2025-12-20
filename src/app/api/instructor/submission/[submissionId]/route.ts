import {
  getInstructorSubmissionDetail,
  instructorGradeAssignment,
} from "@/services/instructorService";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ submissionId: string }> }
) {
  try {
    const { submissionId } = await params;

    const submission = await getInstructorSubmissionDetail(submissionId);
    return NextResponse.json(submission);
  } catch (error) {
    return NextResponse.json(
      { message: "Failed to fetch submission details", error },
      { status: 500 }
    );
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ submissionId: string }> }
) {
  try {
    const { submissionId } = await params;
    const body = await req.json();
    const { grade, feedback, instructor_id } = body;

    if (
      grade === undefined ||
      feedback === undefined ||
      instructor_id === undefined
    ) {
      return NextResponse.json(
        { message: "Missing required fields" },
        { status: 400 }
      );
    }

    const updatedSubmission = await instructorGradeAssignment(
      submissionId,
      grade,
      feedback,
      instructor_id
    );

    return NextResponse.json(updatedSubmission);
  } catch (error) {
    return NextResponse.json(
      { message: "Failed to update submission", error },
      { status: 500 }
    );
  }
}
