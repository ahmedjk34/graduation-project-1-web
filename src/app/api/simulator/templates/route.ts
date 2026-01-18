import { getCurrentUser } from "@/lib/session";
import {
  getCircuitTemplateIdsAndNames,
  saveCircuitTemplate,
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

    // Okay so basically what I've done is ->
    // 1. If userId param is provided, use it to filter templates by user, which can be used for ownership enforcement as well
    // 2. If userId param is not provided, get all public templates, which can be later used IF I have the time to create a templates catalog
    let userId: string | null = userIdParam;
    if (userIdParam === undefined) {
      const user = await getCurrentUser();
      userId = user?.id ?? null;
    }

    const templates = await getCircuitTemplateIdsAndNames(userId, type);
    return NextResponse.json({ templates });
  } catch (error) {
    console.error("Error in GET /api/simulator/templates:", error);
    return NextResponse.json(
      {
        error: "Failed to fetch template IDs and names",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}


export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      name,
      description,
      course_id,
      difficulty,
      circuit_data,
      thumbnail_url,
      is_public,
      type,
      userId: userIdParam,
    } = body;

    if (!name || !type || !circuit_data) {
      return NextResponse.json(
        {
          error:
            "name, type, and circuit_data are required fields",
        },
        { status: 400 }
      );
    }

    if (type !== "digital" && type !== "electrical") {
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

    const template = await saveCircuitTemplate(null, {
      name,
      description: description ?? null,
      course_id: course_id ?? null,
      difficulty: difficulty || "beginner",
      circuit_data,
      thumbnail_url: thumbnail_url ?? null,
      is_public: is_public ?? true,
      created_by: userId,
      type,
    });

    return NextResponse.json(template, { status: 201 });
  } catch (error) {
    console.error("Error in POST /api/simulator/templates:", error);
    return NextResponse.json(
      {
        error: "Failed to create template",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/simulator/templates
 * Save/update a circuit template (upsert)
 * Body: { templateId?: string, ...templateData }
 */
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { templateId, ...templateData } = body;

    // Get userId from body or current user (required for security)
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

    // Ensure created_by is set
    templateData.created_by = userId;

    const template = await saveCircuitTemplate(templateId || null, templateData);
    return NextResponse.json(template);
  } catch (error) {
    console.error("Error in PUT /api/simulator/templates:", error);

    const message = error instanceof Error ? error.message : "Unknown error";

    if (message.includes("not found") || message.includes("access denied")) {
      return NextResponse.json({ error: message }, { status: 404 });
    }

    return NextResponse.json(
      {
        error: "Failed to save template",
        message,
      },
      { status: 500 }
    );
  }
}
