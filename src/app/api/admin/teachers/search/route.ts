import { findTeacherBySearch } from "@/services/dbUtils";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("q");

    if (!search || search.trim() === "") {
      return NextResponse.json(
        { error: "Search query is required" },
        { status: 400 }
      );
    }

    const teacher = await findTeacherBySearch(search.trim());

    if (!teacher) {
      return NextResponse.json(
        {
          error: "Teacher not found",
          searched: search.trim(),
        },
        { status: 404 }
      );
    }

    return NextResponse.json(teacher);
  } catch (error) {
    console.error("Error in GET /api/admin/teachers/search:", error);
    return NextResponse.json(
      {
        error: "Failed to search for teacher",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
