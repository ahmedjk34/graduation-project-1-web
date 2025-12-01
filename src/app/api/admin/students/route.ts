import { getAdminStudentsData } from "@/services/adminService";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const students = await getAdminStudentsData();

    return NextResponse.json(students);
  } catch (error) {
    console.error("Error in GET /api/admin/students:", error);

    return NextResponse.json(
      {
        error: "Failed to fetch students data",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
