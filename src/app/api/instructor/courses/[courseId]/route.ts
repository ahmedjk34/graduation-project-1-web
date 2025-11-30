import { getCourseDetail } from "@/services/instructorService";
import { NextResponse } from "next/server";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    const { courseId } = await params;
    const data = await getCourseDetail(courseId);
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error fetching course detail:", error);

    if (error instanceof Error && error.message === "Course not found") {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
