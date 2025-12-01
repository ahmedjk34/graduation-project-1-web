import { getAdminTeachersData } from "@/services/adminService";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const teachers = await getAdminTeachersData();

    return NextResponse.json(teachers);
  } catch (error) {
    console.error("Error in GET /api/admin/teachers:", error);

    return NextResponse.json(
      {
        error: "Failed to fetch teachers data",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
