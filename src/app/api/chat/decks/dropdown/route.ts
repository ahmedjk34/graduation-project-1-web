import { getInstructorCoursesData } from "@/services/instructorService";
import { fetchCourseDecks } from "@/services/storageServices";
import { Course } from "@/types";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const courseId = searchParams.get("courseId");

    if (!courseId) {
      return NextResponse.json(
        { error: "Missing courseId parameter" },
        { status: 400 }
      );
    }

    const decks = await fetchCourseDecks(courseId);

    return NextResponse.json(decks);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch decks" },
      { status: 500 }
    );
  }
}
