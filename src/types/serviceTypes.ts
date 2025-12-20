import { CreateAssignmentSchema } from "@/schema/instructor/assignment";
import type {
  Assignment,
  AssignmentStatus,
  Course,
  CourseStatus,
  Profile,
  QuestionType,
  Submission,
  UserRole,
} from "./index";

// Admin service types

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
  attachment_url: string | null;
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

export interface ExtendedSubmission extends Submission {
  student?: Profile;
  assignment?: Assignment & { course?: Course };
}

//Auth service types

export interface JWTProfile {
  id: string;
  email: string;
  role: UserRole;
  full_name: string;
  avatar_url: string | null;
  bio: string | null;
  last_active: string | null;
  iat?: number; //issued at
  exp?: number; //expires at
  [key: string]: any; // Add this index signature
  //note: this is a workaround to avoid type errors when using the JWT library
  //this covers all the needed signatures that we don't actually use, so type script does not complain
}

// Instructor service types
export interface CreateInstructorAssignmentInput
  extends CreateAssignmentSchema {
  course_id: string;
  instructor_id: string;
}

//AI SERVICE
export interface GeneratedRAGQuizQuestion {
  question_text: string;
  question_type: QuestionType;
  options: string[] | null; //Multiple choice only
  correct_answer: string;
  points: number; //Marks per question -> we need to override this because it's always 1
  order_index: number; //Order in quiz
  explanation: string | null; //Ai explanation of answer
}

export interface GeneratedRAGQuiz {
  deck_ids: string[];
  total_slides: number;
  question_count: number;
  question_type: QuestionType | "mixed";
  question_counts: {
    multiple_choice: number;
    true_false: number;
    short_answer: number;
  };
  questions: GeneratedRAGQuizQuestion[];
}

export type AutoGradeSubmissionInput = {
  assignment_attachment_url: string | null;
  max_points: number;
  description: string | null;
  instructions: string | null;
  submission_id: string;
  content: string | null;
  submission_attachment_url: string | null;
};

export type AutoGradeSubmissionResult = {
  grade: number | string;
  feedback: string | null;
};
