import { searchStudents } from "@/services/instructorService";
import { getCurrentUser } from "@/lib/session";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const query = searchParams.get("q");
    const courseId = searchParams.get("courseId");
    const limitParam = searchParams.get("limit");

    const user = await getCurrentUser();

    if (!user || user.role !== "instructor") {
      return NextResponse.json(
        { error: "Unauthorized: Instructor access required" },
        { status: 403 }
      );
    }

    if (!courseId) {
      return NextResponse.json(
        { error: "courseId is required" },
        { status: 400 }
      );
    }

    if (!query || query.trim().length === 0) {
      return NextResponse.json([]);
    }

    const limit = limitParam ? parseInt(limitParam, 10) : 3;
    const data = await searchStudents(query, courseId, user.id, limit);
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error searching students:", error);

    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json({ error: error.message }, { status: 404 });
      }
      if (error.message.includes("Unauthorized")) {
        return NextResponse.json({ error: error.message }, { status: 403 });
      }
    }

    return NextResponse.json(
      {
        error: "Failed to search students",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
