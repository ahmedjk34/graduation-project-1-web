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

  const courses: Course[] = (data ?? []).map((course: any) => ({
    id: course.id,
    code: course.code,
    name: course.name,
    description: course.description,
    semester: course.semester,
    instructor_id: course.instructor_id,
    status: course.status,
    created_at: course.created_at,
    updated_at: course.updated_at,
    instructor_name: course.instructor?.full_name ?? null,
    instructor_email: course.instructor?.email ?? null,
  }));

  return courses;
}

export async function getAdminUsersData(): Promise<Profile[]> {
  const supabase = await createAnonClient();

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error("Error fetching admin users: " + error.message);
  }

  return (data ?? []) as Profile[];
}
