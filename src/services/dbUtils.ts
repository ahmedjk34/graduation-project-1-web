"use server";
import { createAnonClient } from "@/lib/supabase/server";
import type { CircuitTemplate, Profile } from "@/types";

// This one will be used to search for a teacher by name or email
// Currently used in create / edit teacher modal
export async function findTeacherBySearch(
  search: string
): Promise<Profile | null> {
  const supabase = await createAnonClient();
  const searchTrimmed = search.trim();
  const isUUID =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      searchTrimmed
    );

  let query = supabase.from("profiles").select("*").eq("role", "instructor");

  if (isUUID) {
    query = query.eq("id", searchTrimmed);
  } else {
    query = query.ilike("email", `%${searchTrimmed.toLowerCase()}%`);
  }

  const { data, error } = await query.maybeSingle();

  if (error) {
    console.error("Error searching teacher:", error);
    return null;
  }

  return data as Profile | null;
}

// This one will be used to get all the templates for a course
// Currently used to create / edit an assignment
export async function getCourseTemplates(
  courseId: string
): Promise<CircuitTemplate[]> {
  try {
    const supabase = await createAnonClient();
    const { data, error } = await supabase
      .from("circuit_templates")
      .select("*")
      .eq("course_id", courseId);

    if (error) {
      throw new Error("Error fetching course templates: " + error.message);
    }

    return data as CircuitTemplate[];
  } catch (error) {
    console.error("Error fetching course templates:", error);
    return [];
  }
}
