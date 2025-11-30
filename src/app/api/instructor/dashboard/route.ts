// app/api/instructor/dashboard/route.ts

import { getInstructorDashboardData } from "@/services/instructorService";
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

    const dashboardData = await getInstructorDashboardData(instructorId);

    return NextResponse.json(dashboardData);
  } catch (error) {
    console.error("Error in GET /api/instructor/dashboard:", error);

    return NextResponse.json(
      {
        error: "Failed to fetch dashboard data",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
