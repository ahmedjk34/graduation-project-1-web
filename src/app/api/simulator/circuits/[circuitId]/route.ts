import { getCurrentUser } from "@/lib/session";
import {
  getCircuitById,
  saveCircuit,
} from "@/services/simulatorDBService";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ circuitId: string }> }
) {
  try {
    const { circuitId } = await params;
    const { searchParams } = new URL(request.url);
    const userIdParam = searchParams.get("userId");

    if (!circuitId) {
      return NextResponse.json(
        { error: "circuitId is required" },
        { status: 400 }
      );
    }

    let userId = userIdParam;
    if (!userId) {
      const user = await getCurrentUser();
      userId = user?.id ?? null;
    }

    if (!userId) {
      return NextResponse.json(
        { error: "userId is required (authentication or parameter)" },
        { status: 401 }
      );
    }

    const circuit = await getCircuitById(circuitId, userId);
    return NextResponse.json(circuit);
  } catch (error) {
    console.error("Error in GET /api/simulator/circuits/[circuitId]:", error);

    const message = error instanceof Error ? error.message : "Unknown error";

    if (
      message.includes("not found") ||
      message.includes("access denied") ||
      message.includes("Access denied")
    ) {
      return NextResponse.json({ error: message }, { status: 404 });
    }

    return NextResponse.json(
      {
        error: "Failed to fetch circuit",
        message,
      },
      { status: 500 }
    );
  }
}


export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ circuitId: string }> }
) {
  try {
    const { circuitId } = await params;
    const body = await request.json();
    const { ...circuitData } = body;

    if (!circuitId) {
      return NextResponse.json(
        { error: "circuitId is required" },
        { status: 400 }
      );
    }

    let userId = circuitData.created_by;
    if (!userId) {
      const user = await getCurrentUser();
      userId = user?.id ?? null;
    }

    if (!userId) {
      return NextResponse.json(
        { error: "userId is required (authentication or created_by field)" },
        { status: 401 }
      );
    }

    // Extra safety check: ensure created_by is set
    circuitData.created_by = userId;

    const circuit = await saveCircuit(circuitId, circuitData);
    return NextResponse.json(circuit);
  } catch (error) {
    console.error("Error in PUT /api/simulator/circuits/[circuitId]:", error);

    const message = error instanceof Error ? error.message : "Unknown error";

    if (message.includes("not found") || message.includes("access denied")) {
      return NextResponse.json({ error: message }, { status: 404 });
    }

    return NextResponse.json(
      {
        error: "Failed to update circuit",
        message,
      },
      { status: 500 }
    );
  }
}
