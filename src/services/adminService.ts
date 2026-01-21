"use server";
import { createAnonClient } from "@/lib/supabase/server";
import type { Course, Profile } from "@/types";
import type { AdminAiManagementData } from "@/types/serviceTypes";
import bcrypt from "bcryptjs";

const SALT_ROUNDS = 10;

export async function getAdminCoursesData(): Promise<Course[]> {
  const supabase = await createAnonClient();

  const { data, error } = await supabase
    .from("courses")
    .select(
      `
      *,
      instructor:profiles!instructor_id(
        full_name,
        email
      )
    `
    )
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error("Error fetching admin courses: " + error.message);
  }

  if (!data) return [];

  return data.map((course: any) => {
    const instructor = course.instructor;
    return {
      ...course,
      instructor_name: instructor?.full_name || null,
      instructor_email: instructor?.email || null,
    };
  }) as Course[];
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

export async function getAdminAiManagementData(
  options: { unknownPage?: number; unknownPageSize?: number } = {}
): Promise<AdminAiManagementData> {
  const supabase = await createAnonClient();

  const page =
    typeof options.unknownPage === "number" && options.unknownPage > 0
      ? Math.floor(options.unknownPage)
      : 1;
  const pageSize =
    typeof options.unknownPageSize === "number" && options.unknownPageSize > 0
      ? Math.floor(options.unknownPageSize)
      : 10;

  const { data, error } = await supabase.rpc("get_admin_ai_management", {
    p_unknown_page: page,
    p_unknown_page_size: pageSize,
  });

  if (error) {
    throw new Error("Error fetching admin AI management data: " + error.message);
  }

  return data as AdminAiManagementData;
}

// POST FUNCTIONS

export async function createUser(
  role: "student" | "instructor" | "admin",
  full_name: string,
  email: string,
  password: string
): Promise<Profile> {
  const supabase = await createAnonClient();

  // BUG FIX: not sure how I forgot this before, but yeah. HASH the password.
  const salt = await bcrypt.genSalt(SALT_ROUNDS);
  const hashedPassword = await bcrypt.hash(password, salt);

  const { data, error } = await supabase
    .from("profiles")
    .insert([
      {
        full_name,
        email,
        role,
        password: hashedPassword,
      },
    ])
    .select()
    .single();

  if (error) {
    throw new Error(`Error creating new ${role}: ` + error.message);
  }
  return data as Profile;
}

export async function createNewCourse(
  code: string,
  name: string,
  description: string | null,
  semester: string | null,
  instructor_id: string,
  status: string = "active"
): Promise<Course> {
  const supabase = await createAnonClient();

  const { data, error } = await supabase
    .from("courses")
    .insert([
      {
        code,
        name,
        description,
        semester,
        instructor_id,
        status,
      },
    ])
    .select()
    .single();

  if (error) {
    throw new Error("Error creating new course: " + error.message);
  }
  return data as Course;
}

//PATCH FUNCTIONS
export async function updateUser(
  id: string,
  full_name: string,
  email: string,
  password: string
): Promise<Profile> {
  const supabase = await createAnonClient();

  const fieldsToUpdate: Record<string, any> = {
    full_name: full_name.trim(),
    email: email.trim(),
  };

  // Only update password if it's not empty - BUG FIX: HASH the password.
  if (password.trim().length > 0) {
    const salt = await bcrypt.genSalt(SALT_ROUNDS);
    const hashedPassword = await bcrypt.hash(password.trim(), salt);
    fieldsToUpdate.password = hashedPassword;
  }

  const { data, error } = await supabase
    .from("profiles")
    .update(fieldsToUpdate)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    throw new Error("Error updating user: " + error.message);
  }
  return data as Profile;
}

export async function updateCourse(
  id: string,
  code: string,
  name: string,
  description: string | null,
  semester: string | null,
  instructor_id: string,
  status: string
): Promise<Course> {
  const supabase = await createAnonClient();

  const { data, error } = await supabase
    .from("courses")
    .update({ code, name, description, semester, instructor_id, status })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    throw new Error("Error updating course: " + error.message);
  }
  return data as Course;
}

//DELETE FUNCTIONS
export async function deleteUser(id: string): Promise<Profile> {
  const supabase = await createAnonClient();

  const { data, error } = await supabase
    .from("profiles")
    .delete()
    .eq("id", id)
    .select()
    .single();

  if (error) {
    throw new Error("Error deleting user: " + error.message);
  }
  return data as Profile;
}

export async function deleteCourse(id: string): Promise<Course> {
  const supabase = await createAnonClient();

  const { data, error } = await supabase
    .from("courses")
    .delete()
    .eq("id", id)
    .select()
    .single();

  if (error) {
    throw new Error("Error deleting course: " + error.message);
  }
  return data as Course;
}
