import { getCourseTemplates } from "@/services/dbUtils";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: { courseId: string } }
) {
  try {
    const { courseId } = await params;
    const templates = await getCourseTemplates(courseId);
    return NextResponse.json(templates);
  } catch (error) {
    console.error("Error fetching course templates:", error);
    return NextResponse.json(
      { error: "Failed to fetch course templates" },
      { status: 500 }
    );
  }
}
