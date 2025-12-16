import { fetchCourseDeckIds } from "@/services/storageServices";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  const { courseId } = await params;
  try {
    const deckIds = await fetchCourseDeckIds(courseId);
    return NextResponse.json({ deckIds }, { status: 200 });
  } catch (error) {
    console.error("Error fetching deck IDs:", error);
    return NextResponse.json(
      {
        error: "Failed to fetch deck IDs",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
