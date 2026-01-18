import { getCurrentUser } from "@/lib/session";
import {
  createCircuit,
  getUserCircuitIdsAndNames,
  saveCircuit,
} from "@/services/simulatorDBService";
import { NextRequest, NextResponse } from "next/server";


export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type") as "digital" | "electrical" | null;
    const userIdParam = searchParams.get("userId");

    if (!type || (type !== "digital" && type !== "electrical")) {
      return NextResponse.json(
        { error: "Valid type parameter is required ('digital' or 'electrical')" },
        { status: 400 }
      );
    }

    // Get userId from param or current user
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

    const circuitIds = await getUserCircuitIdsAndNames(userId, type);
    return NextResponse.json({ circuitIds });
  } catch (error) {
    console.error("Error in GET /api/simulator/circuits:", error);
    return NextResponse.json(
      {
        error: "Failed to fetch circuit IDs",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}


export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { type, userId: userIdParam } = body;

    if (!type || (type !== "digital" && type !== "electrical")) {
      return NextResponse.json(
        { error: "Valid type is required ('digital' or 'electrical')" },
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
        { error: "userId is required (authentication or body parameter)" },
        { status: 401 }
      );
    }

    const circuit = await createCircuit(type, userId);
    return NextResponse.json(circuit, { status: 201 });
  } catch (error) {
    console.error("Error in POST /api/simulator/circuits:", error);
    return NextResponse.json(
      {
        error: "Failed to create circuit",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}


export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { circuitId, ...circuitData } = body;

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

    const circuit = await saveCircuit(circuitId || null, circuitData);
    return NextResponse.json(circuit);
  } catch (error) {
    console.error("Error in PUT /api/simulator/circuits:", error);

    const message = error instanceof Error ? error.message : "Unknown error";

    if (message.includes("not found") || message.includes("access denied")) {
      return NextResponse.json({ error: message }, { status: 404 });
    }

    return NextResponse.json(
      {
        error: "Failed to save circuit",
        message,
      },
      { status: 500 }
    );
  }
}
