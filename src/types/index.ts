// account types
export type UserRole = "student" | "instructor" | "admin";

export type AssignmentStatus = "draft" | "published" | "closed";

export type SubmissionStatus =
  | "not_started"
  | "in_progress"
  | "submitted"
  | "graded";

export type CourseStatus = "active" | "archived" | "draft";

export interface Profile {
  id: string;
  fullName: string;
  role: UserRole;
  createdAt: string;
}

//Chatbot types

export interface Chat {
  id: string;
  user_id: string | null;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  chat_id: string;
  role: "USER" | "AI";
  content: string;
  created_at: string;
  metadata?: {
    sources?: RAGSource[];
    used_queries?: string[];
    [key: string]: any;
  };
}

//Response types inspired from backend API

export interface RAGSource {
  page: number;
  source: string;
}

export interface RAGResponse {
  answer: string;
  question: string;
  sources: RAGSource[];
  used_queries: string[];
}

export interface Course {
  id: string;
  code: string;
  name: string;
  description: string | null;
  semester: string | null;
  instructor_id: string;
  status: CourseStatus;
  created_at: string;
  updated_at: string;
  /** Aggregated from course_enrollments */
  student_count?: number;
  /** Aggregated from assignments */
  total_assignments?: number;
  /** Aggregated from course_modules */
  total_modules?: number;
  /** Aggregated from course_modules */
  published_modules?: number;
}

export interface Assignment {
  id: string;
  course_id?: string;
  title: string;
  description?: string | null;
  instructions?: string | null;
  due_date?: string | null;
  max_points: number;
  status: AssignmentStatus;
  template_id?: string | null;
  created_at?: string;
  updated_at?: string;
  /** Aggregated from submissions */
  ungraded_count?: number;
  /** Aggregated from submissions */
  submission_count?: number;
  /** Aggregated from submissions */
  graded_count?: number;
  /** Aggregated from courses */
  course_code?: string;
  /** Aggregated from courses */
  course_name?: string;
  /** Aggregated from course_enrollments (per course) */
  student_count?: number;
}

export interface Submission {
  id: string;
  assignment_id: string;
  student_id: string;
  status: SubmissionStatus;
  submitted_at?: string | null;
  grade?: number | null;
  feedback?: string | null;
  graded_at?: string | null;
  graded_by?: string | null;
  circuit_id?: string | null;
  student_name?: string | null;
}

export interface ActivityLogEntry {
  id: string;
  user_id?: string | null;
  course_id?: string | null;
  assignment_id?: string | null;
  template_id?: string | null;
  activity_type: string;
  description: string;
  created_at: string;
  /** Aggregated from courses */
  course_code?: string;
  /** Aggregated from courses */
  course_name?: string;
}
