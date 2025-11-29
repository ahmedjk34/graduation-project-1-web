"use server";
import { createAnonClient } from "@/lib/supabase/server";
import type { Course, Assignment, ActivityLogEntry } from "@/types";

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

  const activeCourses: Course[] = data.map((row: any) => ({
    id: row.course_id,
    code: row.course_code,
    name: row.course_name,
    description: null,
    semester: null,
    instructor_id: instructorId,
    status: row.course_status,
    created_at: "",
    updated_at: "",
  }));

  const assignments: Assignment[] = data.flatMap((row: any) =>
    (row.assignments || []).map((a: any) => ({
      id: a.assignment_id,
      course_id: row.course_id,
      title: a.title,
      description: null,
      instructions: null,
      due_date: a.due_date,
      max_points: a.max_points,
      status: a.status,
      template_id: a.template_id,
      created_at: "",
      updated_at: "",
    }))
  );

  const activities: ActivityLogEntry[] = data.flatMap((row: any) =>
    (row.activity || []).map((a: any) => ({
      id: a.activity_id,
      user_id: null,
      course_id: a.course_id ?? row.course_id,
      assignment_id: a.assignment_id,
      template_id: a.template_id,
      activity_type: a.activity_type,
      description: a.description,
      created_at: a.created_at,
    }))
  );

  return {
    activeCourses,
    assignments,
    activities,
  };
}
