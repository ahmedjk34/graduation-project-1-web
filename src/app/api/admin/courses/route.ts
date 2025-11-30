import { getAdminCoursesData } from "@/services/adminService";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const courses = await getAdminCoursesData();

    return NextResponse.json(courses);
  } catch (error) {
    console.error("Error in GET /api/admin/courses:", error);

    return NextResponse.json(
      {
        error: "Failed to fetch courses data",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

