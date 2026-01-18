"use server";

import { createAnonClient } from "@/lib/supabase/server";
import { Circuit, CircuitTemplate, CircuitType } from "@/types";
import { CircuitBasic } from "@/types/serviceTypes";

//Ownership enforcement
export async function verifyCircuitOwnership(
    circuitId: string,
    userId: string
  ): Promise<boolean> {
    if (!circuitId || !userId) {
      throw new Error("circuitId and userId are required");
    }
  
    const supabase = await createAnonClient();
    const { data, error } = await supabase
      .from("circuits")
      .select("created_by")
      .eq("id", circuitId)
      .maybeSingle();
  
    if (error) {
      throw new Error("Error verifying circuit ownership: " + error.message);
    }
  
    return data?.created_by === userId;
}

//Verify circuit template ownership
export async function verifyCircuitTemplateOwnership(
  templateId: string,
  userId: string
): Promise<boolean> {
  if (!templateId || !userId) {
    throw new Error("templateId and userId are required");
  }
  const supabase = await createAnonClient();
  const { data, error } = await supabase
    .from("circuit_templates")
    .select("created_by")
    .eq("id", templateId)
    .maybeSingle();

  if (error) {
    throw new Error("Error verifying circuit template ownership: " + error.message);
}
  return data?.created_by === userId;
}
// Create a new circuit
export async function createCircuit(
  type: CircuitType,
  userId: string
): Promise<Circuit> {
  if (!type || !userId) {
    throw new Error("type and userId are required");
  }

  const supabase = await createAnonClient();

  const { data, error } = await supabase
    .from("circuits")
    .insert({
      type,
      created_by: userId,
      name: "Untitled Circuit",
      circuit_data: {},
      status: "draft",
    })
    .select()
    .single();

  if (error) {
    throw new Error("Error creating circuit: " + error.message);
  }

  if (!data) {
    throw new Error("Failed to create circuit");
  }

  return data as Circuit;
}

// Save a circuit (using upsert, just in case)
export async function saveCircuit(
    circuitId: string | null,
    circuitData: Partial<Circuit>
  ): Promise<Circuit> {
    if (!circuitData.created_by) {
      throw new Error("created_by is required when saving a circuit");
    }

    // Ownership enforcement for updates (circuitId is provided => update)
    if (circuitId && !await verifyCircuitOwnership(circuitId, circuitData.created_by)) {
      throw new Error("Circuit not found or access denied");
    }

    const supabase = await createAnonClient();
  
    const payload = {
      id: circuitId ?? undefined, // if null =>insert
      type: circuitData.type || "digital",
      created_by: circuitData.created_by,
      name: circuitData.name || "Untitled Circuit",
      circuit_data: circuitData.circuit_data || {},
      status: circuitData.status || "draft",
      course_id: circuitData.course_id || null,
    };
  
    const { data, error } = await supabase
      .from("circuits")
      .upsert(payload, {
        onConflict: "id", // tells supabase which column decides insert vs update
        ignoreDuplicates: false,
      })
      .select()
      .single();
  
    if (error) {
      throw new Error("Error saving circuit: " + error.message);
    }
  
    if (!data) {
      throw new Error("Failed to save circuit");
    }
  

    return data as Circuit;
}
  

// Save a circuit as a template (using upsert, just in case)
export async function saveCircuitTemplate(
  templateId: string | null,
  templateData: Partial<CircuitTemplate>
): Promise<CircuitTemplate> {
  if (!templateData.created_by) {
    throw new Error("created_by is required when saving a template");
  }

  // Ownership enforcement for updates (templateId is provided => update)
  if (templateId && !await verifyCircuitTemplateOwnership(templateId, templateData.created_by)) {
    throw new Error("Template not found or access denied");
  }

  const supabase = await createAnonClient();

  const payload = {
    id: templateId ?? undefined, // if null => insert
    name: templateData.name,
    description: templateData.description ?? null,
    course_id: templateData.course_id ?? null,
    difficulty: templateData.difficulty || "beginner",
    circuit_data: templateData.circuit_data,
    thumbnail_url: templateData.thumbnail_url ?? null,
    is_public: templateData.is_public ?? true,
    created_by: templateData.created_by,
    type: templateData.type,
  };

  const { data, error } = await supabase
    .from("circuit_templates")
    .upsert(payload, {
      onConflict: "id", 
      ignoreDuplicates: false,
    })
    .select()
    .single();

  if (error) {
    throw new Error("Error saving template: " + error.message);
  }

  if (!data) {
    throw new Error("Failed to save template");
  }


  return data as CircuitTemplate;
}

// Fetch all circuits with basic info based on circuit type
export async function getUserCircuitsBasic(
  userId: string,
  type: CircuitType
): Promise<CircuitBasic[]> {
  if (!userId || !type) {
    throw new Error("userId and type are required");
  }

  const supabase = await createAnonClient();

  const { data, error } = await supabase
    .from("circuits")
    .select("id, name, updated_at")
    .eq("created_by", userId)
    .eq("type", type)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error("Error fetching circuits: " + error.message);
  }

  return (data || []).map((circuit) => ({
    id: circuit.id,
    name: circuit.name,
    updated_at: circuit.updated_at,
  }));
}

// Fetch all circuit templates with basic info based on circuit type
export async function getCircuitTemplatesBasic(
  userId: string | null,
  type: CircuitType
): Promise<CircuitBasic[]> {
  if (!type) {
    throw new Error("type is required");
  }

  const supabase = await createAnonClient();

  let query = supabase
    .from("circuit_templates")
    .select("id, name, created_at")
    .eq("type", type)
    .order("name", { ascending: true });

  if (userId) {
    query = query.eq("created_by", userId);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error("Error fetching template IDs and names: " + error.message);
  }

  return (data || []).map((template) => ({
    id: template.id,
    name: template.name,
    updated_at: template.created_at, // Using created_at as updated_at for templates
  }));
}

// Get circuit data by ID with user_id as a guard (security check)
export async function getCircuitById(
  circuitId: string,
  userId: string
): Promise<Circuit> {
  if (!circuitId || !userId) {
    throw new Error("circuitId and userId are required");
  }

  if (!await verifyCircuitOwnership(circuitId, userId)) {
    throw new Error("Circuit not found or access denied");
  }

  const supabase = await createAnonClient();

  const { data, error } = await supabase
    .from("circuits")
    .select("*")
    .eq("id", circuitId)
    .eq("created_by", userId)
    .single();

  if (error) {
    throw new Error("Error fetching circuit: " + error.message);
  }

  if (!data) {
    throw new Error("Circuit not found");
  }

  return data as Circuit;
}

// Get circuit template data with access control
export async function getCircuitTemplateById(
  templateId: string,
  userId: string,
  moduleId?: string | null
): Promise<any> {
  if (!templateId || !userId) {
    throw new Error("templateId and userId are required");
  }

  if (!await verifyCircuitTemplateOwnership(templateId, userId)) {
    throw new Error("Template not found or access denied");
  }

  const supabase = await createAnonClient();

  const { data: template, error: templateError } = await supabase
    .from("circuit_templates")
    .select("*")
    .eq("id", templateId)
    .single();

  if (templateError) {
    throw new Error("Error fetching template: " + templateError.message);
  }

  if (!template) {
    throw new Error("Template not found");
  }

  if (!template.is_public && template.created_by !== userId) {
    throw new Error("Access denied: Template is not public");
  }

  if (moduleId) {
    // Still not sure how would I use this, but let's keep it here, and fetch the fields we are directly using for now
    const { data: module, error: moduleError } = await supabase
      .from("course_modules")
      .select("id, status, template_id, course_id")
      .eq("id", moduleId)
      .single();

    if (moduleError) {
      throw new Error("Error fetching module: " + moduleError.message);
    }

    if (!module) {
      throw new Error("Module not found");
    }

    if (module.template_id !== templateId) {
      throw new Error("Template is not linked to the specified module");
    }

    if (module.status === "Draft") {
      const { data: course, error: courseError } = await supabase
        .from("courses")
        .select("instructor_id")
        .eq("id", module.course_id)
        .single();

      if (courseError || !course || course.instructor_id !== userId) {
        throw new Error("Access denied: Module is not published");
      }
    }
  }

  return template;
}
