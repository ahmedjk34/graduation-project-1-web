import { CreateAssignmentSchema } from "@/schema/instructor/assignment";
import type {
  ActivityLogEntry,
  Assignment,
  AssignmentStatus,
  Course,
  CourseStatus,
  CourseModule,
  Profile,
  QuestionType,
  SlideDeck,
  Submission,
  SubmissionStatus,
  UserRole,
  CircuitTemplate,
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
  module_id: string | null;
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

// Student service types
export interface StudentEnrollmentSummary {
  course: Course;
  progress: number;
}

export interface StudentAssignment
  extends Omit<Assignment, "course_code" | "course_name"> {
  course_code?: string | null;
  course_name?: string | null;
  submission_status: SubmissionStatus | null;
  submission_id: string | null;
  submission_content?: string | null;
  submission_attachment_url?: string | null;
  submission_circuit_id?: string | null;
  submission_created_at?: string | null;
  submission_updated_at: string | null;
  submission_submitted_at?: string | null;
  submission_graded_at?: string | null;
  submission_grade?: number | null;
  submission_feedback?: string | null;
}

export interface StudentQuizAttemptInfo {
  id: string;
  started_at: string | null;
  completed_at: string | null;
  score: number | null;
  max_score: number | null;
}

export interface StudentQuiz extends CourseModule {
  course_code: string | null;
  course_name: string | null;
  attempt: StudentQuizAttemptInfo | null;
  question_count: number;
  answered_count: number;
}

export interface StudentRecentFeedbackItem {
  kind: "assignment" | "quiz";
  title: string;
  course_id: string | null;
  course_code: string | null;
  course_name: string | null;
  grade: number | null;
  max_score: number | null;
  percent: number | null;
  feedback: string | null;
  date: string;
  submission_id: string | null;
  id: string | null; // assignment ID
  quiz_id: string | null;
}

export interface StudentResumeAssignmentItem {
  submission_id: string;
  assignment_id: string;
  course_id: string | null;
  title: string;
  course_code: string | null;
  course_name: string | null;
  updated_at: string | null;
}

export interface StudentResumeQuizItem {
  attempt_id: string;
  quiz_id: string;
  course_id: string | null;
  title: string;
  course_code: string | null;
  course_name: string | null;
  answered_count: number;
  question_count: number;
  started_at: string | null;
}

export interface StudentModuleItem {
  module_id: string;
  course_id: string;
  title: string;
  type: string;
  course_code: string | null;
  course_name: string | null;
  // For resume modules
  opened_at?: string;
  // For next modules
  order_index?: number | null;
  created_at?: string;
  // Assignment fields (for Assignment type modules)
  assignment_id?: string | null;
  due_date?: string | null;
  submission_status?: string | null;
  // Quiz fields (for Quiz type modules)
  quiz_attempt_id?: string | null;
  quiz_starts_at?: string | null;
  quiz_ends_at?: string | null;
}

export interface StudentDashboardData {
  enrollments: StudentEnrollmentSummary[];
  assignments: StudentAssignment[];
  quizzes: StudentQuiz[];
  recentFeedback: StudentRecentFeedbackItem[];
  resumeAssignments: StudentResumeAssignmentItem[];
  resumeQuizzes: StudentResumeQuizItem[];
  resumeModules: StudentModuleItem[];
  activities: ActivityLogEntry[];
  nextModules: StudentModuleItem[];
}

export interface StudentCalendarData {
  assignments: StudentAssignment[];
  quizzes: StudentQuiz[];
}

export type StudentCourseEventLabel = "due" | "opens" | "closes";

export interface StudentCourseNextEvent {
  kind: "assignment" | "quiz";
  title: string;
  date: string;
  label: StudentCourseEventLabel;
}

export interface StudentCourseOverview {
  // Course fields (flat from view)
  student_id: string;
  id: string;
  code: string;
  name: string;
  description: string | null;
  semester: string | null;
  instructor_id: string;
  status: CourseStatus;
  created_at: string;
  updated_at: string;
  student_count: number;
  total_assignments: number;
  // Enrollment fields
  progress: number;
  // Instructor fields
  instructor_name: string | null;
  instructor_email: string | null;
  // Computed fields
  next_event: StudentCourseNextEvent | null;
  has_overdue: boolean;
  is_new: boolean;
}

export interface StudentCourseInstructorInfo {
  id: string;
  full_name: string | null;
  email: string | null;
}

export interface StudentCourseDetail {
  course: Course;
  progress: number;
  instructor: StudentCourseInstructorInfo | null;
  modules: CourseModule[];
  assignments: StudentAssignment[];
  quizzes: StudentQuiz[];
  slide_decks: SlideDeck[];
}

export interface StudentCourseAssignmentsCourse {
  id: string;
  code: string | null;
  name: string | null;
}

export interface StudentCourseAssignmentsData {
  course: StudentCourseAssignmentsCourse | null;
  assignments: StudentAssignment[];
}

export interface StudentAssignmentDetailData {
  course: StudentCourseAssignmentsCourse | null;
  assignment: StudentAssignment | null;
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

export interface JWTResetPassword {
  email: string;
  issuedAt: Date;
  expiresAt: Date;
  [key: string]: any; // Add this index signature
}
// Instructor service types
export interface CreateInstructorAssignmentInput
  extends CreateAssignmentSchema {
  course_id: string;
  instructor_id: string;
}

export interface InstructorSubmissionItem {
  id: string;
  type: "assignment" | "quiz";
  // Assignment submission fields
  assignment_id: string | null;
  assignment_title: string | null;
  assignment_due_date: string | null;
  assignment_max_points: number | null;
  // Quiz attempt fields
  quiz_module_id: string | null;
  quiz_title: string | null;
  quiz_ends_at: string | null;
  quiz_max_score: number | null;
  // Common fields
  student_id: string;
  student_name: string | null;
  course_id: string;
  course_code: string | null;
  course_name: string | null;
  status: string;
  submitted_at: string | null;
  completed_at: string | null;
  grade: number | null;
  score: number | null;
  feedback: string | null;
  graded_at: string | null;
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

export interface CourseDetail {
  course: Course;
  modules: CourseModule[];
  assignments: Assignment[];
  templates: CircuitTemplate[];
}


//CIRCUIT SERVICE TYPES
export interface CircuitBasic {
  id: string;
  name: string;
  updated_at: string;
}

// AI MANAGEMENT SERVICE TYPES
export interface AdminAiManagementOverview {
  totalChats: number;
  totalMessages: number;
  avgMessagesPerChat: number;
  uniqueUsersWithChats: number;
  messagesToday: number;
  messagesThisWeek: number;
  messagesThisMonth: number;
}

export interface AdminAiManagementSlides {
  totalDecks: number;
  pdfDecks: number;
  pptxDecks: number;
  totalSlides: number;
  latestIngestAt: string | null;
}

export interface AdminAiManagementDocuments {
  totalDocuments: number;
  totalPages: number;
  totalChunks: number;
  latestIngestAt: string | null;
}

export interface AdminAiManagementQuality {
  unknownCount: number;
  aiWithoutSources: number;
  avgAiLength: number;
  maxAiLength: number;
  sourceCoverage: number;
}

export interface AdminAiManagementUnknownMessage {
  messageId: string;
  chatId: string;
  aiContent: string;
  aiCreatedAt: string | null;
  promptContent: string | null;
  promptCreatedAt: string | null;
}

export interface AdminAiManagementData {
  overview: AdminAiManagementOverview;
  slides: AdminAiManagementSlides;
  documents: AdminAiManagementDocuments;
  quality: AdminAiManagementQuality;
  unknownMessages: AdminAiManagementUnknownMessage[];
}

// Instructor Student Management Types
export interface EnrolledStudent {
  enrollment_id: string;
  student_id: string;
  student_name: string;
  student_email: string;
  student_avatar_url: string | null;
  progress: number;
  enrolled_at: string;
  last_active: string | null;
  assignments_completed: number;
  assignments_total: number;
}

export interface StudentSearchResult {
  id: string;
  full_name: string;
  email: string;
  avatar_url: string | null;
  role: string;
}

// CIRCUIT SIMULATION TYPES
export interface CircuitPayload {
  name: string;
  nodes: number[];
  dc_voltage_sources: Array<{
    name: string;
    from: number;
    to: number;
    voltage: number;
  }>;
  ac_voltage_sources: Array<{
    name: string;
    from: number;
    to: number;
    amplitude: number;
    frequency: number;
  }>;
  resistors: Array<{
    name: string;
    from: number;
    to: number;
    resistance: number;
  }>;
  capacitors: Array<{
    name: string;
    from: number;
    to: number;
    capacitance: number;
  }>;
  diodes: Array<{
    name: string;
    from: number;
    to: number;
    model: string;
  }>;
  bjts: Array<{
    name: string;
    type: string;
    collector: number;
    base: number;
    emitter: number;
    model: string;
  }>;
}

export interface NodeCurrentEntry {
  current: number;
  from_node: number;
  to_node: number;
}

export interface SimulationResult {
  status: string;
  node_voltages: Record<string, number>;
  node_currents: Record<string, NodeCurrentEntry>;
  time: number[] | null;
  frequency: number[] | null;
}

export interface DCSweepRequest {
  circuit: CircuitPayload;
  Vinput: {
    component: string;
    initial_voltage: number;
    final_voltage: number;
    step: number;
  };
  nodes_to_track: number[];
}

export interface TransientRequest {
  circuit: CircuitPayload;
  step_time: number;
  end_time: number;
  nodes_to_track: number[];
}

export interface ACSweepRequest {
  circuit: CircuitPayload;
  start_frequency: number;
  stop_frequency: number;
  number_of_points: number;
  variation: "dec" | "lin";
  node_to_track: number;
}

export interface PlotResponse {
  status: string;
  plot_base64: string;
}
