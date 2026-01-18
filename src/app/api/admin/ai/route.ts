import { getAdminAiManagementData } from "@/services/adminService";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const unknownPage = Number(searchParams.get("unknownPage") ?? "1");
    const unknownPageSize = Number(searchParams.get("unknownPageSize") ?? "10");

    const analytics = await getAdminAiManagementData({
      unknownPage,
      unknownPageSize,
    });

    return NextResponse.json(analytics);
  } catch (error) {
    console.error("Error in GET /api/admin/ai:", error);

    return NextResponse.json(
      {
        error: "Failed to fetch AI management data",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
