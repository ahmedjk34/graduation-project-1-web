// app/api/instructor/submissions/route.ts

import { getInstructorSubmissions } from "@/services/instructorService";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const instructorId = request.nextUrl.searchParams.get("instructorId");

    if (!instructorId) {
      return NextResponse.json(
        { error: "instructorId is required" },
        { status: 400 }
      );
    }

    const submissions = await getInstructorSubmissions(instructorId);

    return NextResponse.json(submissions);
  } catch (error) {
    console.error("Error in GET /api/instructor/submissions:", error);

    return NextResponse.json(
      {
        error: "Failed to fetch submissions",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
