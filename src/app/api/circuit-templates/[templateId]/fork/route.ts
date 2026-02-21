import { getCurrentUser } from "@/lib/session";
import { createCircuit } from "@/services/simulatorDBService";
import { createAnonClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ templateId: string }> }
) {
  try {
    const { templateId } = await params;
    
    // Require authentication
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    if (!templateId) {
      return NextResponse.json(
        { error: "templateId is required" },
        { status: 400 }
      );
    }

    const supabase = await createAnonClient();

    // Fetch the template
    const { data: template, error: templateError } = await supabase
      .from("circuit_templates")
      .select("*")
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

    // Create a new circuit from the template
    const circuit = await createCircuit(template.type, user.id);

    // Update the circuit with template data
    const { data: updatedCircuit, error: updateError } = await supabase
      .from("circuits")
      .update({
        name: `${template.name} (Copy)`,
        circuit_data: template.circuit_data,
        template_id: template.id, // Link back to original template
      })
      .eq("id", circuit.id)
      .select()
      .single();

    if (updateError || !updatedCircuit) {
      throw new Error("Failed to create circuit from template: " + (updateError?.message || "Unknown error"));
    }

    return NextResponse.json(
      { circuit: updatedCircuit },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error in POST /api/circuit-templates/[templateId]/fork:", error);
    return NextResponse.json(
      {
        error: "Failed to fork template",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
