import { getCurrentUser } from "@/lib/session";
import {
  getCircuitTemplateById,
  saveCircuitTemplate,
} from "@/services/simulatorDBService";
import { NextRequest, NextResponse } from "next/server";


export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ templateId: string }> }
) {
  try {
    const { templateId } = await params;
    const { searchParams } = new URL(request.url);
    const userIdParam = searchParams.get("userId");
    const moduleIdParam = searchParams.get("moduleId");

    if (!templateId) {
      return NextResponse.json(
        { error: "templateId is required" },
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

    const template = await getCircuitTemplateById(
      templateId,
      userId,
      moduleIdParam || undefined
    );
    return NextResponse.json(template);
  } catch (error) {
    console.error(
      "Error in GET /api/simulator/templates/[templateId]:",
      error
    );

    const message = error instanceof Error ? error.message : "Unknown error";

    if (
      message.includes("not found") ||
      message.includes("Access denied") ||
      message.includes("access denied") ||
      message.includes("not linked")
    ) {
      const status =
        message.includes("Access denied") ||
        message.includes("access denied")
          ? 403
          : 404;
      return NextResponse.json({ error: message }, { status });
    }

    return NextResponse.json(
      {
        error: "Failed to fetch template",
        message,
      },
      { status: 500 }
    );
  }
}


export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ templateId: string }> }
) {
  try {
    const { templateId } = await params;
    const body = await request.json();
    const { ...templateData } = body;

    if (!templateId) {
      return NextResponse.json(
        { error: "templateId is required" },
        { status: 400 }
      );
    }

    let userId = templateData.created_by;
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
    templateData.created_by = userId;

    const template = await saveCircuitTemplate(templateId, templateData);
    return NextResponse.json(template);
  } catch (error) {
    console.error(
      "Error in PUT /api/simulator/templates/[templateId]:",
      error
    );

    const message = error instanceof Error ? error.message : "Unknown error";

    if (message.includes("not found") || message.includes("access denied")) {
      return NextResponse.json({ error: message }, { status: 404 });
    }

    return NextResponse.json(
      {
        error: "Failed to update template",
        message,
      },
      { status: 500 }
    );
  }
}
