import { getCurrentUser } from "@/lib/session";
import { createAnonClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ templateId: string }> }
) {
  try {
    const { templateId } = await params;

    if (!templateId) {
      return NextResponse.json(
        { error: "templateId is required" },
        { status: 400 }
      );
    }

    // Require authentication
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const supabase = await createAnonClient();

    // Fetch template with creator info
    const { data: template, error: templateError } = await supabase
      .from("circuit_templates")
      .select(`
        *,
        creator:profiles!circuit_templates_created_by_fkey(
          id,
          full_name,
          email
        )
      `)
      .eq("id", templateId)
      .single();

    if (templateError || !template) {
      return NextResponse.json(
        { error: "Template not found" },
        { status: 404 }
      );
    }

    // Check access: must be public or created by user
    if (!template.is_public && template.created_by !== user.id) {
      return NextResponse.json(
        { error: "Access denied: Template is not public" },
        { status: 403 }
      );
    }

    return NextResponse.json(template);
  } catch (error) {
    console.error("Error in GET /api/circuit-templates/[templateId]:", error);
    return NextResponse.json(
      {
        error: "Failed to fetch template",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
