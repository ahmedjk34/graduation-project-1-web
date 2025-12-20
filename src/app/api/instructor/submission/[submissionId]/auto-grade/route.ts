import { autoGradeAssignmentSubmission } from "@/services/aiService";
import { NextRequest, NextResponse } from "next/server";

function normalizeNullableText(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

type AutoGradeRequestBody = {
  assignment_attachment_url?: string | null;
  submission_attachment_url?: string | null;
  max_points?: number;
  description?: string | null;
  instructions?: string | null;
  submission_id?: string;
  content?: string | null;
  assignment?: {
    attachment_url?: string | null;
    max_points?: number;
    description?: string | null;
    instructions?: string | null;
  };
  submission?: {
    content?: string | null;
    attachment_url?: string | null;
  };
};

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ submissionId: string }> }
) {
  try {
    const { submissionId } = await params;
    const body = (await req.json()) as AutoGradeRequestBody;

    const assignmentAttachmentUrl = normalizeNullableText(
      body.assignment?.attachment_url ?? body.assignment_attachment_url
    );
    const assignmentDescription = normalizeNullableText(
      body.assignment?.description ?? body.description
    );
    const assignmentInstructions = normalizeNullableText(
      body.assignment?.instructions ?? body.instructions
    );
    const maxPoints = body.assignment?.max_points ?? body.max_points;

    if (typeof maxPoints !== "number" || !Number.isFinite(maxPoints)) {
      return NextResponse.json(
        { error: "max_points must be a valid number" },
        { status: 400 }
      );
    }

    const submissionContent = normalizeNullableText(
      body.submission?.content ?? body.content
    );
    const submissionAttachmentUrl = normalizeNullableText(
      body.submission?.attachment_url ?? body.submission_attachment_url
    );

    if (!submissionId) {
      return NextResponse.json(
        { error: "submissionId is required" },
        { status: 400 }
      );
    }

    if (body.submission_id && body.submission_id !== submissionId) {
      return NextResponse.json(
        { error: "submission_id does not match route submissionId" },
        { status: 400 }
      );
    }

    if (!submissionContent && !submissionAttachmentUrl) {
      return NextResponse.json(
        {
          error:
            "content and submission_attachment_url cannot both be empty",
        },
        { status: 400 }
      );
    }

    if (
      !assignmentAttachmentUrl &&
      !assignmentDescription &&
      !assignmentInstructions
    ) {
      return NextResponse.json(
        {
          error:
            "assignment_attachment_url, description and instructions cannot all be empty",
        },
        { status: 400 }
      );
    }

    const aiResult = await autoGradeAssignmentSubmission({
      assignment_attachment_url: assignmentAttachmentUrl,
      max_points: maxPoints,
      description: assignmentDescription,
      instructions: assignmentInstructions,
      submission_id: submissionId,
      content: submissionContent,
      submission_attachment_url: submissionAttachmentUrl,
    });

    const rawGrade =
      typeof aiResult.grade === "string"
        ? Number.parseFloat(aiResult.grade)
        : aiResult.grade;

    if (!Number.isFinite(rawGrade)) {
      return NextResponse.json(
        { error: "AI returned an invalid grade" },
        { status: 502 }
      );
    }

    const roundedGrade = Math.round(rawGrade * 100) / 100;

    if (roundedGrade < 0 || roundedGrade > maxPoints) {
      return NextResponse.json(
        {
          error: `AI returned a grade outside the allowed range (0-${maxPoints})`,
        },
        { status: 502 }
      );
    }

    return NextResponse.json(
      {
        grade: roundedGrade,
        feedback: aiResult.feedback ?? null,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error auto-grading submission:", error);
    return NextResponse.json(
      {
        error: "Failed to auto-grade submission",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
