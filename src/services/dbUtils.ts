"use server";
import { createAnonClient } from "@/lib/supabase/server";
import type { Profile } from "@/types";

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
