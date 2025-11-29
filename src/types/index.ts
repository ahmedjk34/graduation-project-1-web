// account types
export type UserRole = "student" | "instructor" | "admin";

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

// General Table Types
export type CourseStatus = "active" | "archived" | "draft";

export type AssignmentStatus = "draft" | "published" | "closed";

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
}
