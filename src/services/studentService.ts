"use server";

import { createAnonClient } from "@/lib/supabase/server";
import type { StudentDashboardData } from "@/types/serviceTypes";

export async function getStudentDashboardData(
  studentId: string
): Promise<StudentDashboardData> {
  if (!studentId) {
    throw new Error("studentId is required");
  }

  const supabase = await createAnonClient();

  const { data, error } = await supabase.rpc("get_student_dashboard_overview", {
    p_student_id: studentId,
  });

  if (error) {
    throw new Error("Error fetching student dashboard data: " + error.message);
  }

  if (!data) {
    return {
      enrollments: [],
      assignments: [],
      quizzes: [],
      recentFeedback: [],
      resumeAssignments: [],
      resumeQuizzes: [],
      activities: [],
    };
  }

  return data as StudentDashboardData;
}
