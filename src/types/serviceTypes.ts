import type { AssignmentStatus, CourseStatus } from "./index";

// what the RPC function returns
export interface DashboardAssignment {
  assignment_id: string;
  title: string;
  status: AssignmentStatus;
  due_date: string | null;
  max_points: number;
  template_id: string | null;
  created_at: string;
  updated_at: string;
  course_code?: string;
  course_name?: string;
  ungraded_count: number;
  submission_count: number;
  graded_count: number;
  is_overdue: boolean;
  days_until_due: number;
}

export interface DashboardActivity {
  activity_id: string;
  activity_type: string;
  description: string;
  user_id: string | null;
  course_id: string | null;
  assignment_id: string | null;
  template_id: string | null;
  created_at: string;
  course_code?: string;
  course_name?: string;
}

export interface DashboardCourseRow {
  course_id: string;
  course_code: string;
  course_name: string;
  course_status: CourseStatus;
  course_description: string | null;
  course_semester: string | null;
  course_created_at: string;
  course_updated_at: string;
  student_count: number;
  total_assignments: number;
  total_modules: number;
  published_modules: number;
  assignments: DashboardAssignment[] | null;
  activity: DashboardActivity[] | null;
}
