"use server";
import { createAnonClient } from "@/lib/supabase/server";
import type { Course, Profile } from "@/types";

export async function getAdminCoursesData(): Promise<Course[]> {
  const supabase = await createAnonClient();

  const { data, error } = await supabase
    .from("courses")
    .select(
      `
      *,
      instructor:profiles!courses_instructor_id_fkey(
        full_name,
        email
      )
    `
    )
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error("Error fetching admin courses: " + error.message);
  }

  return (data ?? []) as Course[];
}

export async function getAdminStudentsData(): Promise<Profile[]> {
  const supabase = await createAnonClient();

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("role", "student")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error("Error fetching admin students: " + error.message);
  }

  return (data ?? []) as Profile[];
}

export async function getAdminTeachersData(): Promise<Profile[]> {
  const supabase = await createAnonClient();

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("role", "instructor")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error("Error fetching admin teachers: " + error.message);
  }

  return (data ?? []) as Profile[];
}

export async function getAdminAnalyticsData() {
  const supabase = await createAnonClient();

  const { data, error } = await supabase.rpc("get_admin_analytics");

  if (error) {
    throw new Error("Error fetching admin analytics: " + error.message);
  }

  return data;
}

// POST FUNCTIONS

export async function createNewStudent(
  full_name: string,
  email: string,
  password: string
): Promise<Profile> {
  const supabase = await createAnonClient();

  const { data, error } = await supabase
    .from("profiles")
    .insert([
      {
        full_name,
        email,
        role: "student",
      },
    ])
    .select()
    .single();

  if (error) {
    throw new Error("Error creating new student: " + error.message);
  }
  return data as Profile;
}
