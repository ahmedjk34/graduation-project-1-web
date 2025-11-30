import { getAdminUsersData } from "@/services/adminService";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const users = await getAdminUsersData();

    return NextResponse.json(users);
  } catch (error) {
    console.error("Error in GET /api/admin/users:", error);

    return NextResponse.json(
      {
        error: "Failed to fetch users data",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

