"use server";

import { createAnonClient } from "@/lib/supabase/server";
import type {
  StudentCalendarData,
  StudentDashboardData,
} from "@/types/serviceTypes";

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

//listen, is this efficient? no
// is it new years and im bored as fuck? yes.
// I'm like about to be 21
// IF I need student assignments and quizzes in the same page, I might make an efficient function  for this. hm.
// but like the sql is kind of annoying, hm, take all the course ids from course_enrollement where the id = student id
// then, fetch all assignments & quizzes in array of course id
// do it later plz
// TODO: DELETE THESE COMMENTS BEFORE DISCUSSION WITH DR Haya
export async function getStudentCalendarData(
  studentId: string
): Promise<StudentCalendarData> {
  const dashboardData = await getStudentDashboardData(studentId);
  return {
    assignments: dashboardData.assignments,
    quizzes: dashboardData.quizzes,
  };
}
