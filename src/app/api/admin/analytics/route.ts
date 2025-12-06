import { getAdminAnalyticsData } from "@/services/adminService";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const analytics = await getAdminAnalyticsData();

    return NextResponse.json(analytics);
  } catch (error) {
    console.error("Error in GET /api/admin/analytics:", error);

    return NextResponse.json(
      {
        error: "Failed to fetch analytics data",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
