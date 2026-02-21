import { getCurrentUser } from "@/lib/session";
import { createAnonClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import type { CircuitTemplate } from "@/types";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type") as "digital" | "electrical" | null;
    const search = searchParams.get("search") || "";
    const difficulty = searchParams.get("difficulty") as "beginner" | "intermediate" | "advanced" | null;
    const isPublic = searchParams.get("is_public");
    
    // Require authentication
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const supabase = await createAnonClient();

    // Build query with joins to get creator info
    let query = supabase
      .from("circuit_templates")
      .select(`
        *,
        creator:profiles!circuit_templates_created_by_fkey(
          id,
          full_name,
          email
        )
      `);

    // Filter by type if provided
    if (type && (type === "digital" || type === "electrical")) {
      query = query.eq("type", type);
    }

    // Filter by difficulty if provided
    if (difficulty && ["beginner", "intermediate", "advanced"].includes(difficulty)) {
      query = query.eq("difficulty", difficulty);
    }

    // Filter by public status if provided
    if (isPublic !== null && isPublic !== undefined) {
      const isPublicBool = isPublic === "true" || isPublic === "1";
      query = query.eq("is_public", isPublicBool);
    }

    // Search by name or description
    if (search.trim()) {
      const searchPattern = `%${search.trim()}%`;
      query = query.or(`name.ilike.${searchPattern},description.ilike.${searchPattern}`);
    }

    // Only show public templates or templates created by the user
    // We'll filter this in the application layer for better control
    // First get all matching templates, then filter

    // Order by created_at descending (newest first)
    query = query.order("created_at", { ascending: false });

    const { data, error } = await query;

    if (error) {
      throw new Error("Error fetching templates: " + error.message);
    }

    // Filter to only show public templates or templates created by the user
    const filteredTemplates = (data || []).filter(
      (template: CircuitTemplate) => template.is_public || template.created_by === user.id
    );

    return NextResponse.json({ templates: filteredTemplates });
  } catch (error) {
    console.error("Error in GET /api/circuit-templates:", error);
    return NextResponse.json(
      {
        error: "Failed to fetch templates",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
