"use server";
import { createAnonClient } from "@/lib/supabase/server";
import type { Course, Assignment, ActivityLogEntry } from "@/types";
import type {
  DashboardCourseRow,
  DashboardAssignment,
  DashboardActivity,
} from "@/types/serviceTypes";

interface DashboardData {
  activeCourses: Course[];
  assignments: Assignment[];
  activities: ActivityLogEntry[];
}

export async function getInstructorDashboardData(
  instructorId: string
): Promise<DashboardData> {
  const supabase = await createAnonClient();

  const { data, error } = await supabase.rpc(
    "get_instructor_dashboard_overview",
    {
      p_instructor_id: instructorId,
    }
  );

  if (error) {
    throw new Error(
      "Error fetching instructor dashboard data: " + error.message
    );
  }

  if (!data || data.length === 0) {
    return {
      activeCourses: [],
      assignments: [],
      activities: [],
    };
  }

  const rows = data as DashboardCourseRow[];

  const activeCourses: Course[] = rows.map((row) => ({
    id: row.course_id,
    code: row.course_code,
    name: row.course_name,
    description: row.course_description,
    semester: row.course_semester,
    instructor_id: instructorId,
    status: row.course_status,
    created_at: row.course_created_at,
    updated_at: row.course_updated_at,
    student_count: row.student_count ?? 0,
    total_assignments: row.total_assignments ?? 0,
    total_modules: row.total_modules ?? 0,
    published_modules: row.published_modules ?? 0,
  }));

  const assignments: Assignment[] = rows.flatMap((row) =>
    (row.assignments ?? []).map((a: DashboardAssignment) => ({
      id: a.assignment_id,
      course_id: row.course_id,
      title: a.title,
      description: null,
      instructions: null,
      due_date: a.due_date ?? null,
      max_points: a.max_points,
      status: a.status,
      template_id: a.template_id,
      ungraded_count: a.ungraded_count ?? 0,
      submission_count: a.submission_count ?? 0,
      graded_count: a.graded_count ?? 0,
      course_code: a.course_code ?? row.course_code,
      course_name: a.course_name ?? row.course_name,
    }))
  );

  const activities: ActivityLogEntry[] = rows.flatMap((row) =>
    (row.activity ?? []).map((a: DashboardActivity) => ({
      id: a.activity_id,
      user_id: a.user_id,
      course_id: a.course_id ?? row.course_id,
      assignment_id: a.assignment_id,
      template_id: a.template_id,
      activity_type: a.activity_type,
      description: a.description,
      created_at: a.created_at,
      course_code: a.course_code ?? row.course_code,
      course_name: a.course_name ?? row.course_name,
    }))
  );

  return {
    activeCourses,
    assignments,
    activities,
  };
}

export async function getInstructorCoursesData(
  instructorId: string
): Promise<Course[]> {
  const supabase = await createAnonClient();

  const { data, error } = await supabase
    .from("courses_with_counts")
    .select("*")
    .eq("instructor_id", instructorId);

  if (error) {
    throw new Error("Error fetching instructor courses: " + error.message);
  }

  return data ?? [];
}

export async function getInstructorAssignmentsData(
  course_id: string
): Promise<Assignment[]> {
  const supabase = await createAnonClient();

  const { data, error } = await supabase
    .from("instructor_assignments_with_stats")
    .select("*")
    .eq("course_id", course_id);

  if (error) {
    throw new Error("Error fetching instructor assignments: " + error.message);
  }

  console.log("Fetched assignments data:", data);

  return (data ?? []) as Assignment[];
}
