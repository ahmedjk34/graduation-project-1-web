import { fetchCourseDecks } from "@/services/storageServices";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  const { courseId } = await params;
  try {
    const decks = await fetchCourseDecks(courseId);
    return NextResponse.json({ decks }, { status: 200 });
  } catch (error) {
    console.error("Error fetching decks:", error);
    return NextResponse.json(
      {
        error: "Failed to fetch decks",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
