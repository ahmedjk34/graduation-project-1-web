"use server";
import { uploadVideoToDrive } from "@/lib/google";
import { createAnonClient } from "@/lib/supabase/server";
import { deleteFile, serveFile } from "@/services/storageServices";
import { EditCourseSchema } from "@/schema/instructor/course";
import { CreateModuleSchema } from "@/schema/instructor/module";
import type {
  Course,
  Assignment,
  ActivityLogEntry,
  Submission,
  CourseModule,
  CircuitTemplate,
  ModuleStatus,
} from "@/types";
import type {
  CourseDetail,
  CreateInstructorAssignmentInput,
  ExtendedSubmission,
  InstructorSubmissionItem,
  EnrolledStudent,
  StudentSearchResult,
} from "@/types/serviceTypes";
import { QuizQuestionSchema } from "@/schema/quizSchema";
import { ingestSlideDeck } from "./aiService";

// GET REQUESTS
interface DashboardData {
  activeCourses: Course[];
  assignments: Assignment[];
  activities: ActivityLogEntry[];
}

export async function getInstructorDashboardData(
  instructorId: string
): Promise<DashboardData> {
  if (!instructorId) {
    throw new Error("instructorId is required");
  }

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

  if (!data) {
    return {
      activeCourses: [],
      assignments: [],
      activities: [],
    };
  }

  return data as DashboardData;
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

  return (data ?? []) as Assignment[];
}

interface AssignmentDetail {
  assignment: Assignment;
  submissions: Submission[];
}

export async function getAssignmentInfoInstructor(
  assignmentId: string
): Promise<AssignmentDetail> {
  const supabase = await createAnonClient();

  const { data: assignmentData, error: assignmentError } = await supabase
    .from("instructor_assignments_with_stats")
    .select("*")
    .eq("id", assignmentId)
    .maybeSingle();

  if (assignmentError) {
    throw new Error("Error fetching assignment: " + assignmentError.message);
  }

  if (!assignmentData) {
    throw new Error("Assignment not found");
  }

  // Fetch submissions with ordering: submitted first, graded last
  const { data: submissionsData, error: submissionsError } = await supabase
    .from("submissions")
    .select("*, student:profiles!submissions_student_id_fkey(full_name)")
    .eq("assignment_id", assignmentId)
    .order("status", { ascending: false }) // submitted comes before graded (desc order)
    .order("submitted_at", { ascending: false, nullsFirst: false });

  if (submissionsError) {
    throw new Error("Error fetching submissions: " + submissionsError.message);
  }

  // Map submissions
  const submissions: Submission[] = (submissionsData ?? []).map((s) => ({
    id: s.id,
    assignment_id: s.assignment_id,
    student_id: s.student_id,
    circuit_id: s.circuit_id,
    status: s.status,
    submitted_at: s.submitted_at,
    grade: s.grade ? Number(s.grade) : null,
    feedback: s.feedback,
    graded_at: s.graded_at,
    graded_by: s.graded_by,
    created_at: s.created_at,
    updated_at: s.updated_at,
    student_name: s.student?.full_name ?? null,
  }));

  return {
    assignment: assignmentData as Assignment,
    submissions,
  };
}

export async function getCourseDetail(courseId: string): Promise<CourseDetail> {
  const supabase = await createAnonClient();

  // Fetch course from view (includes student_count, total_assignments)
  const { data: courseData, error: courseError } = await supabase
    .from("courses_with_counts")
    .select("*")
    .eq("id", courseId)
    .maybeSingle();

  if (courseError) {
    throw new Error("Error fetching course: " + courseError.message);
  }

  if (!courseData) {
    throw new Error("Course not found");
  }

  // Fetch modules ordered by order_index
  const { data: modulesData, error: modulesError } = await supabase
    .from("course_modules")
    .select("*")
    .eq("course_id", courseId)
    .order("order_index", { ascending: true, nullsFirst: false });

  if (modulesError) {
    throw new Error("Error fetching modules: " + modulesError.message);
  }

  // Fetch assignments from view (includes submission_count, student_count)
  const { data: assignmentsData, error: assignmentsError } = await supabase
    .from("instructor_assignments_with_stats")
    .select("*")
    .eq("course_id", courseId)
    .order("created_at", { ascending: false })
    .limit(10);

  if (assignmentsError) {
    throw new Error("Error fetching assignments: " + assignmentsError.message);
  }

  // Fetch templates for this course
  const { data: templatesData, error: templatesError } = await supabase
    .from("circuit_templates")
    .select("*")
    .eq("course_id", courseId)
    .order("created_at", { ascending: false });

  if (templatesError) {
    throw new Error("Error fetching templates: " + templatesError.message);
  }

  return {
    course: courseData as Course,
    modules: (modulesData ?? []) as CourseModule[],
    assignments: (assignmentsData ?? []) as Assignment[],
    templates: (templatesData ?? []) as CircuitTemplate[],
  };
}

export async function getInstructorSubmissionDetail(
  submissionId: string
): Promise<ExtendedSubmission> {
  const supabase = await createAnonClient();
  const { data, error } = await supabase
    .from("v_instructor_submission_detail")
    .select("*")
    .eq("id", submissionId)
    .maybeSingle();
  if (error) {
    throw new Error("Error fetching submission detail: " + error.message);
  }
  if (!data) {
    throw new Error("Submission not found");
  }
  return data as ExtendedSubmission;
}

// POST REQUESTS
export async function createInstructorAssignment(
  input: CreateInstructorAssignmentInput
): Promise<Assignment> {
  const supabase = await createAnonClient();
  const {
    course_id,
    instructor_id,
    title,
    description,
    instructions,
    due_date,
    max_points,
    status,
    template_id,
    attachment_url,
  } = input;

  const { data: course, error: courseError } = await supabase
    .from("courses")
    .select("id, instructor_id")
    .eq("id", course_id)
    .maybeSingle();

  if (courseError) {
    throw new Error("Error verifying course ownership: " + courseError.message);
  }

  if (!course) {
    throw new Error("Course not found");
  }

  if (course.instructor_id !== instructor_id) {
    throw new Error("You are not authorized to add assignments to this course");
  }

  const { data, error } = await supabase
    .from("assignments")
    .insert([
      {
        course_id,
        title: title.trim(),
        description: description?.trim() || null,
        instructions: instructions?.trim() || null,
        due_date: due_date,
        max_points,
        status,
        template_id: template_id || null,
        attachment_url: attachment_url || null,
      },
    ])
    .select("*")
    .single();

  if (error) {
    throw new Error("Error creating assignment: " + error.message);
  }

  return data as Assignment;
}

//PATCH  & PUT REQUESTS
export interface UpdateInstructorAssignmentInput
  extends CreateInstructorAssignmentInput {
  assignment_id: string;
}

export async function updateInstructorAssignment(
  input: UpdateInstructorAssignmentInput
): Promise<Assignment> {
  const supabase = await createAnonClient();
  const {
    assignment_id,
    course_id,
    instructor_id,
    title,
    description,
    instructions,
    due_date,
    max_points,
    status,
    template_id,
    attachment_url,
  } = input;

  // Verify assignment exists and get its course_id
  const { data: assignment, error: assignmentError } = await supabase
    .from("assignments")
    .select("id, course_id")
    .eq("id", assignment_id)
    .maybeSingle();

  if (assignmentError) {
    throw new Error(
      "Error verifying assignment ownership: " + assignmentError.message
    );
  }

  if (!assignment) {
    throw new Error("Assignment not found");
  }

  // Verify course ownership
  const { data: course, error: courseError } = await supabase
    .from("courses")
    .select("id, instructor_id")
    .eq("id", assignment.course_id)
    .maybeSingle();

  if (courseError) {
    throw new Error("Error verifying course ownership: " + courseError.message);
  }

  if (!course) {
    throw new Error("Course not found");
  }

  if (course.instructor_id !== instructor_id) {
    throw new Error(
      "You are not authorized to update assignments in this course"
    );
  }

  const { data, error } = await supabase
    .from("assignments")
    .update({
      title: title.trim(),
      description: description?.trim() || null,
      instructions: instructions?.trim() || null,
      due_date: due_date,
      max_points,
      status,
      template_id: template_id || null,
      attachment_url: attachment_url || null,
    })
    .eq("id", assignment_id)
    .select("*")
    .single();

  if (error) {
    throw new Error("Error updating assignment: " + error.message);
  }

  return data as Assignment;
}

export interface UpdateInstructorCourseInput extends EditCourseSchema {
  id: string;
  instructorId: string;
}

export async function updateInstructorCourse(
  input: UpdateInstructorCourseInput
): Promise<Course> {
  const supabase = await createAnonClient();
  const { id, code, name, description, semester, status, instructorId } = input;

  // Verify course ownership
  const { data: course, error: courseError } = await supabase
    .from("courses")
    .select("id, instructor_id")
    .eq("id", id)
    .maybeSingle();

  if (courseError) {
    throw new Error("Error verifying course ownership: " + courseError.message);
  }
  if (!course) {
    throw new Error("Course not found");
  }
  if (course.instructor_id !== instructorId) {
    throw new Error("You are not authorized to edit this course");
  }

  const { data, error } = await supabase
    .from("courses")
    .update({
      code: code.trim().toUpperCase(),
      name: name.trim(),
      description: description?.trim() || null,
      semester: semester?.trim() || null,
      status,
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    throw new Error("Error updating course: " + error.message);
  }

  return data as Course;
}

export async function instructorGradeAssignment(
  submissionId: string,
  grade: number,
  feedback: string | null,
  graderId: string
): Promise<Submission> {
  const supabase = await createAnonClient();
  const { data, error } = await supabase
    .from("submissions")
    .update({
      grade,
      feedback: feedback?.trim() || null,
      status: "graded",
      graded_at: new Date().toISOString(),
      graded_by: graderId,
    })
    .eq("id", submissionId)
    .select("*")
    .single();

  if (error) {
    throw new Error("Error grading submission: " + error.message);
  }
  return data as Submission;
}

//DELETE REQUESTS
export async function deleteInstructorAssignment(
  assignmentId: string,
  instructorId: string
): Promise<void> {
  const supabase = await createAnonClient();

  // Verify assignment exists and get its course_id
  const { data: assignment, error: assignmentError } = await supabase
    .from("assignments")
    .select("id, course_id")
    .eq("id", assignmentId)
    .maybeSingle();

  if (assignmentError) {
    throw new Error(
      "Error verifying assignment ownership: " + assignmentError.message
    );
  }

  if (!assignment) {
    throw new Error("Assignment not found");
  }

  // Verify course ownership
  const { data: course, error: courseError } = await supabase
    .from("courses")
    .select("id, instructor_id")
    .eq("id", assignment.course_id)
    .maybeSingle();

  if (courseError) {
    throw new Error("Error verifying course ownership: " + courseError.message);
  }

  if (!course) {
    throw new Error("Course not found");
  }

  if (course.instructor_id !== instructorId) {
    throw new Error(
      "You are not authorized to delete assignments from this course"
    );
  }

  const { error } = await supabase
    .from("assignments")
    .delete()
    .eq("id", assignmentId);

  if (error) {
    throw new Error("Error deleting assignment: " + error.message);
  }
}

// GOOGLE DRIVE

export async function uploadLectureVideoToDrive(
  file: File,
  courseId: string
): Promise<{ fileId: string; publicUrl: string; webViewLink: string }> {
  return await uploadVideoToDrive(file);
}

// Module Management
export interface CreateInstructorModuleInput extends CreateModuleSchema {
  course_id: string;
  instructor_id: string;
}

export async function createInstructorModule(
  input: CreateInstructorModuleInput
): Promise<CourseModule> {
  const supabase = await createAnonClient();
  const {
    course_id,
    instructor_id,
    title,
    type,
    status,
    content,
    attachment_url,
    starts_at,
    ends_at,
    template_id,
  } = input;

  // Verify course ownership
  const { data: course, error: courseError } = await supabase
    .from("courses")
    .select("id, instructor_id")
    .eq("id", course_id)
    .maybeSingle();

  if (courseError) {
    throw new Error("Error verifying course ownership: " + courseError.message);
  }

  if (!course) {
    throw new Error("Course not found");
  }

  if (course.instructor_id !== instructor_id) {
    throw new Error("You are not authorized to add modules to this course");
  }

  // Get the max order_index for this course to set the new module's order
  const { data: maxOrderData, error: maxOrderError } = await supabase
    .from("course_modules")
    .select("order_index")
    .eq("course_id", course_id)
    .order("order_index", { ascending: false })
    .limit(1)
    .maybeSingle();

  const nextOrderIndex =
    maxOrderData?.order_index !== null &&
    maxOrderData?.order_index !== undefined
      ? maxOrderData.order_index + 1
      : 0;

  const { data, error } = await supabase
    .from("course_modules")
    .insert([
      {
        course_id,
        title: title.trim(),
        type,
        status,
        content: content?.trim() || null,
        attachment_url: attachment_url || null,
        starts_at: starts_at || null,
        ends_at: ends_at || null,
        order_index: nextOrderIndex,
        template_id: template_id || null,
      },
    ])
    .select("*")
    .single();

  if (error) {
    throw new Error("Error creating module: " + error.message);
  }

  return data as CourseModule;
}

// Update instructor module
export interface UpdateInstructorModuleInput extends CreateModuleSchema {
  module_id: string;
  course_id: string;
  instructor_id: string;
}

export async function updateInstructorModule(
  input: UpdateInstructorModuleInput
): Promise<CourseModule> {
  const supabase = await createAnonClient();
  const {
    module_id,
    course_id,
    instructor_id,
    title,
    type,
    status,
    content,
    attachment_url,
    starts_at,
    ends_at,
    template_id,
  } = input;

  // Verify module exists and belongs to the specified course
  const { data: existingModule, error: moduleError } = await supabase
    .from("course_modules")
    .select("id, course_id")
    .eq("id", module_id)
    .maybeSingle();

  if (moduleError) {
    throw new Error("Error verifying module: " + moduleError.message);
  }

  if (!existingModule) {
    throw new Error("Module not found");
  }

  if (existingModule.course_id !== course_id) {
    throw new Error("Module does not belong to this course");
  }

  // Verify course ownership
  const { data: course, error: courseError } = await supabase
    .from("courses")
    .select("id, instructor_id")
    .eq("id", course_id)
    .maybeSingle();

  if (courseError) {
    throw new Error("Error verifying course ownership: " + courseError.message);
  }

  if (!course) {
    throw new Error("Course not found");
  }

  if (course.instructor_id !== instructor_id) {
    throw new Error("You are not authorized to update modules in this course");
  }

  // Update the module
  const { data, error } = await supabase
    .from("course_modules")
    .update({
      title: title.trim(),
      type,
      status,
      content: content?.trim() || null,
      attachment_url: attachment_url || null,
      starts_at: starts_at || null,
      ends_at: ends_at || null,
      template_id: template_id || null,
    })
    .eq("id", module_id)
    .select("*")
    .single();

  if (error) {
    throw new Error("Error updating module: " + error.message);
  }

  return data as CourseModule;
}

// Delete instructor module with cascading cleanup
export interface DeleteInstructorModuleInput {
  module_id: string;
  course_id: string;
  instructor_id: string;
}

export async function deleteInstructorModule(
  input: DeleteInstructorModuleInput
): Promise<void> {
  const supabase = await createAnonClient();
  const { module_id, course_id, instructor_id } = input;

  // Verify module exists and belongs to the specified course
  const { data: existingModule, error: moduleError } = await supabase
    .from("course_modules")
    .select("id, course_id, type, attachment_url")
    .eq("id", module_id)
    .maybeSingle();

  if (moduleError) {
    throw new Error("Error verifying module: " + moduleError.message);
  }

  if (!existingModule) {
    throw new Error("Module not found");
  }

  if (existingModule.course_id !== course_id) {
    throw new Error("Module does not belong to this course");
  }

  // Verify course ownership
  const { data: course, error: courseError } = await supabase
    .from("courses")
    .select("id, instructor_id")
    .eq("id", course_id)
    .maybeSingle();

  if (courseError) {
    throw new Error("Error verifying course ownership: " + courseError.message);
  }

  if (!course) {
    throw new Error("Course not found");
  }

  if (course.instructor_id !== instructor_id) {
    throw new Error(
      "You are not authorized to delete modules from this course"
    );
  }

  // Handle type-specific cleanup BEFORE deleting the module
  if (existingModule.type === "Lecture" && existingModule.attachment_url) {
    // Extract Google Drive file ID from the URL
    // Format: https://drive.google.com/file/d/{fileId}/view
    const match = existingModule.attachment_url.match(/\/file\/d\/([^\/]+)\//);
    if (match && match[1]) {
      const fileId = match[1];
      try {
        const { deleteFileFromDrive } = await import("@/lib/google");
        await deleteFileFromDrive(fileId);
      } catch (error) {
        console.error("Error deleting file from Google Drive:", error);
        // Don't throw - continue with module deletion even if Drive deletion fails
      }
    }
  }

  // For Slides: delete file from Supabase Storage
  if (existingModule.type === "Slides" && existingModule.attachment_url) {
    try {
      // Extract the path from Supabase Storage URL
      // Format: https://{project}.supabase.co/storage/v1/object/public/{bucket}/{path}
      const url = new URL(existingModule.attachment_url);
      const pathParts = url.pathname.split("/");
      const storagePathIndex = pathParts.indexOf("public");
      if (storagePathIndex !== -1 && storagePathIndex + 2 < pathParts.length) {
        const bucket = pathParts[storagePathIndex + 1];
        const filePath = pathParts.slice(storagePathIndex + 2).join("/");
        await deleteFile(filePath, bucket);
      }
    } catch (error) {
      console.error("Error deleting file from Supabase Storage:", error);
      // Don't throw - continue with module deletion even if Storage deletion fails
    }
  }

  if (existingModule.type === "Quiz") {
    // Delete all quiz attempts for this module (cascade will handle quiz_answers)
    const { error: attemptsError } = await supabase
      .from("quiz_attempts")
      .delete()
      .eq("module_id", module_id);

    if (attemptsError) {
      throw new Error("Error deleting quiz attempts: " + attemptsError.message);
    }

    // Delete all quiz questions for this module (cascade will also work here)
    const { error: questionsError } = await supabase
      .from("quiz_questions")
      .delete()
      .eq("module_id", module_id);

    if (questionsError) {
      throw new Error(
        "Error deleting quiz questions: " + questionsError.message
      );
    }
  }

  // Delete the module (other cascades will handle related data)
  const { error: deleteError } = await supabase
    .from("course_modules")
    .delete()
    .eq("id", module_id);

  if (deleteError) {
    throw new Error("Error deleting module: " + deleteError.message);
  }
}

// QUIZ GENERATION FUNCTIONS

// -- Course modules
// CREATE TABLE public.course_modules (
//     id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
//     course_id     UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
//     title         TEXT NOT NULL,
//     type          public.module_type NOT NULL,
//     status        public.module_status NOT NULL DEFAULT 'Draft',
//     content       TEXT,
//     order_index   INTEGER,
//     created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
//     updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
// );

export async function createInstructorQuiz(
  questions: any[],
  courseId: string,
  moduleTitle: string,
  status: ModuleStatus,
  instructorId: string,
  quizDescription?: string
): Promise<any> {
  const supabase = await createAnonClient();

  // Validate questions array
  if (!Array.isArray(questions) || questions.length === 0) {
    throw new Error("Questions array is required and cannot be empty");
  }
  // Validate each question using YUP
  for (const q of questions) {
    try {
      await QuizQuestionSchema.validate(q);
    } catch (err: any) {
      throw new Error(`Invalid question format: ${JSON.stringify(err.errors)}`);
    }
    // For multiple_choice, options must be present and non-empty
    if (
      q.question_type === "multiple_choice" &&
      (!Array.isArray(q.options) || q.options.length === 0)
    ) {
      throw new Error("Multiple choice questions must have options");
    }
  }

  // Verify course ownership
  const { data: course, error: courseError } = await supabase
    .from("courses")
    .select("id, instructor_id")
    .eq("id", courseId)
    .maybeSingle();

  if (courseError) {
    throw new Error("Error verifying course ownership: " + courseError.message);
  }

  if (!course) {
    throw new Error("Course not found");
  }

  if (course.instructor_id !== instructorId) {
    throw new Error("You are not authorized to update modules in this course");
  }

  const module = await createInstructorModule({
    course_id: courseId,
    instructor_id: instructorId,
    title: moduleTitle,
    type: "Quiz",
    status: status,
    content: quizDescription || "",
    attachment_url: null,
    starts_at: null,
    ends_at: null,
    template_id: null,
  });

  //QUIZ URL FORMAT IS:
  // /courses/{courseId}/modules/{moduleId}/quiz
  // we can open it via attachment url
  const url = `/courses/${courseId}/modules/${module.id}/quiz`;
  await updateAttachmentURL(module.id, url);

  // Prepare questions for insertion
  const questionsToInsert = questions.map((question) => ({
    module_id: module.id,
    question_text: question.question_text,
    question_type: question.question_type,
    options:
      question.question_type === "multiple_choice" ? question.options : null,
    correct_answer: question.correct_answer,
    points: question.points,
    order_index: question.order_index,
    explanation: question.explanation || null,
  }));

  const { data: insertedQuestions, error: questionError } = await supabase
    .from("quiz_questions")
    .insert(questionsToInsert)
    .select("*");

  if (questionError) {
    throw new Error("Error inserting quiz questions: " + questionError.message);
  }

  return insertedQuestions;
}

//UTIL:
async function updateAttachmentURL(module_id: string, newURL: string) {
  const supabase = await createAnonClient();

  const { data, error } = await supabase
    .from("course_modules")
    .update({ attachment_url: newURL })
    .eq("id", module_id)
    .select("*")
    .single();
  if (error) {
    throw new Error("Error updating attachment URL: " + error.message);
  }
  return data as CourseModule;
}

//Slides ingestion
export async function ingestSlidesModule(
  instructorId: string,
  file: File,
  fileType: "pdf" | "pptx",
  publicUrl: string,
  course_id: string
): Promise<void> {
  const supabase = await createAnonClient();

  const { deck_id, slides_processed, metadata } = await ingestSlideDeck(
    file,
    fileType
  );

  // Insert slide deck metadata
  const { data, error } = await supabase
    .from("slide_decks")
    .insert([
      {
        deck_id,
        filename: file.name,
        file_type: fileType,
        attachment_url: publicUrl,
        total_slides: slides_processed,
        uploaded_by: instructorId,
        course_id,
        metadata,
      },
    ])
    .select("*")
    .single();

  if (error) {
    throw new Error("Error inserting slide deck metadata: " + error.message);
  }
}

export async function getInstructorSubmissions(
  instructorId: string
): Promise<InstructorSubmissionItem[]> {
  const supabase = await createAnonClient();

  const { data, error } = await supabase.rpc("get_instructor_submissions", {
    p_instructor_id: instructorId,
  });

  if (error) {
    throw new Error("Error fetching instructor submissions: " + error.message);
  }

  return (data ?? []) as InstructorSubmissionItem[];
}

// STUDENT MANAGEMENT FUNCTIONS

export async function getCourseEnrolledStudents(
  courseId: string,
  instructorId: string
): Promise<EnrolledStudent[]> {
  if (!courseId) {
    throw new Error("courseId is required");
  }

  if (!instructorId) {
    throw new Error("instructorId is required");
  }

  const supabase = await createAnonClient();

  // Use optimized view that includes all data and stats in one query
  // I did that for all of the functions, since each would have taken about 3-4 queries to get / update the data
  // And the join is too complex to be done in the frontend.
  // NOTE: Authorization is built-in via instructor_id check
  const { data, error } = await supabase
    .from("instructor_course_enrollments_with_stats")
    .select("*")
    .eq("course_id", courseId)
    .eq("instructor_id", instructorId)
    .order("enrolled_at", { ascending: false });

  if (error) {
    throw new Error("Error fetching enrolled students: " + error.message);
  }

  return data as EnrolledStudent[];
}

export async function enrollStudentInCourse(
  courseId: string,
  studentId: string,
  instructorId: string
): Promise<{ id: string; enrolled_at: string }> {
  if (!courseId) {
    throw new Error("courseId is required");
  }

  if (!studentId) {
    throw new Error("studentId is required");
  }

  if (!instructorId) {
    throw new Error("instructorId is required");
  }

  const supabase = await createAnonClient();

  const { data, error } = await supabase.rpc("enroll_student_in_course", {
    p_course_id: courseId,
    p_student_id: studentId,
    p_instructor_id: instructorId,
  });

  if (error) {
    throw new Error(error.message);
  }

  if (!data || data.length === 0) {
    throw new Error("Failed to enroll student");
  }

  return {
    id: data[0].enrollment_id,
    enrolled_at: data[0].enrolled_at,
  };
}

export async function removeStudentFromCourse(
  courseId: string,
  studentId: string,
  instructorId: string
): Promise<void> {
  if (!courseId) {
    throw new Error("courseId is required");
  }

  if (!studentId) {
    throw new Error("studentId is required");
  }

  if (!instructorId) {
    throw new Error("instructorId is required");
  }

  const supabase = await createAnonClient();

  const { error } = await supabase.rpc("remove_student_from_course", {
    p_course_id: courseId,
    p_student_id: studentId,
    p_instructor_id: instructorId,
  });

  if (error) {
    throw new Error(error.message);
  }
}

export async function searchStudents(
  query: string,
  courseId: string,
  instructorId: string,
  limit: number = 3
): Promise<StudentSearchResult[]> {
  if (!query || query.trim().length === 0) {
    return [];
  }

  if (!courseId) {
    throw new Error("courseId is required");
  }

  if (!instructorId) {
    throw new Error("instructorId is required");
  }

  const supabase = await createAnonClient();


  const { data, error } = await supabase.rpc("search_available_students", {
    p_course_id: courseId,
    p_instructor_id: instructorId,
    p_search_term: query.trim(),
    p_limit: limit,
  });

  if (error) {
    throw new Error("Error searching students: " + error.message);
  }

  return (data ?? []).map((row: any) => ({
    id: row.id,
    full_name: row.full_name,
    email: row.email,
    avatar_url: row.avatar_url,
    role: row.role,
  }));
}

// QUIZ MANAGEMENT FUNCTIONS

export async function getInstructorQuiz(
  courseId: string,
  quizId: string,
  instructorId: string
): Promise<{ module: CourseModule; questions: any[] }> {
  const supabase = await createAnonClient();

  // Verify course ownership
  const { data: course, error: courseError } = await supabase
    .from("courses")
    .select("id, instructor_id")
    .eq("id", courseId)
    .maybeSingle();

  if (courseError) {
    throw new Error("Error verifying course ownership: " + courseError.message);
  }

  if (!course) {
    throw new Error("Course not found");
  }

  if (course.instructor_id !== instructorId) {
    throw new Error("You are not authorized to access this course");
  }

  // Fetch quiz module
  const { data: module, error: moduleError } = await supabase
    .from("course_modules")
    .select("*")
    .eq("id", quizId)
    .eq("course_id", courseId)
    .eq("type", "Quiz")
    .maybeSingle();

  if (moduleError) {
    throw new Error("Error fetching quiz module: " + moduleError.message);
  }

  if (!module) {
    throw new Error("Quiz not found");
  }

  // Fetch questions
  const { data: questions, error: questionsError } = await supabase
    .from("quiz_questions")
    .select("*")
    .eq("module_id", quizId)
    .order("order_index", { ascending: true });

  if (questionsError) {
    throw new Error("Error fetching quiz questions: " + questionsError.message);
  }

  return {
    module: module as CourseModule,
    questions: questions || [],
  };
}

export async function updateInstructorQuiz(
  courseId: string,
  quizId: string,
  instructorId: string,
  moduleData: {
    title: string;
    status: ModuleStatus;
    starts_at: string | null;
    ends_at: string | null;
    content?: string | null;
  },
  questions: any[]
): Promise<any> {
  const supabase = await createAnonClient();

  // Verify course ownership
  const { data: course, error: courseError } = await supabase
    .from("courses")
    .select("id, instructor_id")
    .eq("id", courseId)
    .maybeSingle();

  if (courseError) {
    throw new Error("Error verifying course ownership: " + courseError.message);
  }

  if (!course) {
    throw new Error("Course not found");
  }

  if (course.instructor_id !== instructorId) {
    throw new Error("You are not authorized to update this course");
  }

  // Check if quiz has started
  const { data: existingModule } = await supabase
    .from("course_modules")
    .select("starts_at")
    .eq("id", quizId)
    .single();

  if (existingModule?.starts_at) {
    const startsAt = new Date(existingModule.starts_at);
    if (startsAt <= new Date()) {
      throw new Error("Cannot edit quiz after it has started");
    }
  }

  // Validate questions
  if (!Array.isArray(questions) || questions.length === 0) {
    throw new Error("Questions array is required and cannot be empty");
  }

  for (const q of questions) {
    try {
      await QuizQuestionSchema.validate(q);
    } catch (err: any) {
      throw new Error(`Invalid question format: ${JSON.stringify(err.errors)}`);
    }
  }

  // Update module
  const { data: updatedModule, error: moduleError } = await supabase
    .from("course_modules")
    .update({
      title: moduleData.title,
      status: moduleData.status,
      starts_at: moduleData.starts_at,
      ends_at: moduleData.ends_at,
      content: moduleData.content || null,
    })
    .eq("id", quizId)
    .eq("course_id", courseId)
    .select("*")
    .single();

  if (moduleError) {
    throw new Error("Error updating quiz module: " + moduleError.message);
  }

  // Get existing question IDs
  const { data: existingQuestions } = await supabase
    .from("quiz_questions")
    .select("id")
    .eq("module_id", quizId);

  const existingIds = new Set((existingQuestions || []).map((q) => q.id));
  const newIds = new Set(questions.filter((q) => q.id).map((q) => q.id));

  // Delete removed questions
  const toDelete = Array.from(existingIds).filter((id) => !newIds.has(id));
  if (toDelete.length > 0) {
    const { error: deleteError } = await supabase
      .from("quiz_questions")
      .delete()
      .in("id", toDelete);

    if (deleteError) {
      throw new Error("Error deleting questions: " + deleteError.message);
    }
  }

  // Upsert questions
  const questionsToUpsert = questions.map((question) => ({
    id: question.id || undefined,
    module_id: quizId,
    question_text: question.question_text,
    question_type: question.question_type,
    options:
      question.question_type === "multiple_choice" ? question.options : null,
    correct_answer: question.correct_answer,
    points: question.points,
    order_index: question.order_index,
    explanation: question.explanation || null,
  }));

  for (const question of questionsToUpsert) {
    if (question.id) {
      // Update existing
      const { error: updateError } = await supabase
        .from("quiz_questions")
        .update({
          question_text: question.question_text,
          question_type: question.question_type,
          options: question.options,
          correct_answer: question.correct_answer,
          points: question.points,
          order_index: question.order_index,
          explanation: question.explanation,
        })
        .eq("id", question.id);

      if (updateError) {
        throw new Error(
          `Error updating question ${question.id}: ${updateError.message}`
        );
      }
    } else {
      // Insert new
      const { error: insertError } = await supabase
        .from("quiz_questions")
        .insert({
          module_id: question.module_id,
          question_text: question.question_text,
          question_type: question.question_type,
          options: question.options,
          correct_answer: question.correct_answer,
          points: question.points,
          order_index: question.order_index,
          explanation: question.explanation,
        });

      if (insertError) {
        throw new Error(
          `Error inserting question: ${insertError.message}`
        );
      }
    }
  }

  // Fetch updated questions
  const { data: updatedQuestions, error: questionsError } = await supabase
    .from("quiz_questions")
    .select("*")
    .eq("module_id", quizId)
    .order("order_index", { ascending: true });

  if (questionsError) {
    throw new Error("Error fetching updated questions: " + questionsError.message);
  }

  return {
    module: updatedModule,
    questions: updatedQuestions || [],
  };
}

export async function getInstructorQuizSubmissions(
  courseId: string,
  quizId: string,
  instructorId: string
): Promise<any[]> {
  const supabase = await createAnonClient();

  // Verify course ownership
  const { data: course, error: courseError } = await supabase
    .from("courses")
    .select("id, instructor_id")
    .eq("id", courseId)
    .maybeSingle();

  if (courseError) {
    throw new Error("Error verifying course ownership: " + courseError.message);
  }

  if (!course) {
    throw new Error("Course not found");
  }

  if (course.instructor_id !== instructorId) {
    throw new Error("You are not authorized to access this course");
  }

  // Fetch all attempts with student info
  const { data: attempts, error: attemptsError } = await supabase
    .from("quiz_attempts")
    .select(
      `
      *,
      profiles!quiz_attempts_student_id_fkey (
        id,
        full_name,
        email
      )
    `
    )
    .eq("module_id", quizId)
    .order("started_at", { ascending: false });

  if (attemptsError) {
    throw new Error("Error fetching quiz attempts: " + attemptsError.message);
  }

  return (attempts || []).map((attempt: any) => ({
    id: attempt.id,
    student_id: attempt.student_id,
    student_name: attempt.profiles?.full_name || null,
    student_email: attempt.profiles?.email || null,
    started_at: attempt.started_at,
    completed_at: attempt.completed_at,
    score: attempt.score,
    max_score: attempt.max_score,
    show_results: attempt.show_results,
    status:
      attempt.completed_at === null
        ? "in_progress"
        : attempt.score === null
        ? "needs_grading"
        : "graded",
  }));
}

export async function getInstructorQuizAttempt(
  courseId: string,
  quizId: string,
  attemptId: string,
  instructorId: string
): Promise<any> {
  const supabase = await createAnonClient();

  // Verify course ownership
  const { data: course, error: courseError } = await supabase
    .from("courses")
    .select("id, instructor_id")
    .eq("id", courseId)
    .maybeSingle();

  if (courseError) {
    throw new Error("Error verifying course ownership: " + courseError.message);
  }

  if (!course) {
    throw new Error("Course not found");
  }

  if (course.instructor_id !== instructorId) {
    throw new Error("You are not authorized to access this course");
  }

  // Fetch attempt
  const { data: attempt, error: attemptError } = await supabase
    .from("quiz_attempts")
    .select(
      `
      *,
      profiles!quiz_attempts_student_id_fkey (
        id,
        full_name,
        email
      )
    `
    )
    .eq("id", attemptId)
    .eq("module_id", quizId)
    .maybeSingle();

  if (attemptError) {
    throw new Error("Error fetching quiz attempt: " + attemptError.message);
  }

  if (!attempt) {
    throw new Error("Quiz attempt not found");
  }

  // Fetch quiz module
  const { data: module, error: moduleError } = await supabase
    .from("course_modules")
    .select("*")
    .eq("id", quizId)
    .maybeSingle();

  if (moduleError) {
    throw new Error("Error fetching quiz module: " + moduleError.message);
  }

  // Fetch questions
  const { data: questions, error: questionsError } = await supabase
    .from("quiz_questions")
    .select("*")
    .eq("module_id", quizId)
    .order("order_index", { ascending: true });

  if (questionsError) {
    throw new Error("Error fetching quiz questions: " + questionsError.message);
  }

  // Fetch answers
  const { data: answers, error: answersError } = await supabase
    .from("quiz_answers")
    .select("*")
    .eq("attempt_id", attemptId)
    .order("answered_at", { ascending: true });

  if (answersError) {
    throw new Error("Error fetching quiz answers: " + answersError.message);
  }

  // Map answers to questions
  const questionsWithAnswers = (questions || []).map((question: any) => {
    const answer = (answers || []).find(
      (a: any) => a.question_id === question.id
    );
    return {
      ...question,
      answer: answer || null,
    };
  });

  return {
    module: module as CourseModule,
    attempt: {
      ...attempt,
      student: attempt.profiles,
    },
    questions: questionsWithAnswers,
  };
}

export async function gradeQuizAttempt(
  courseId: string,
  quizId: string,
  attemptId: string,
  instructorId: string,
  grades: Array<{
    question_id: string;
    points_earned: number | null;
    is_correct: boolean | null;
  }>,
  questionWeights?: Array<{ question_id: string; points: number }>,
  showResults?: boolean
): Promise<any> {
  const supabase = await createAnonClient();

  // Verify course ownership
  const { data: course, error: courseError } = await supabase
    .from("courses")
    .select("id, instructor_id")
    .eq("id", courseId)
    .maybeSingle();

  if (courseError) {
    throw new Error("Error verifying course ownership: " + courseError.message);
  }

  if (!course) {
    throw new Error("Course not found");
  }

  if (course.instructor_id !== instructorId) {
    throw new Error("You are not authorized to grade this quiz");
  }

  // Update question weights if provided
  if (questionWeights && questionWeights.length > 0) {
    for (const weight of questionWeights) {
      const { error: weightError } = await supabase
        .from("quiz_questions")
        .update({ points: weight.points })
        .eq("id", weight.question_id)
        .eq("module_id", quizId);

      if (weightError) {
        throw new Error(
          `Error updating question weight: ${weightError.message}`
        );
      }
    }

    // Recalculate all attempts if weights changed
    await recalculateAllQuizAttempts(quizId);
  }

  // Update answer grades
  for (const grade of grades) {
    const { error: answerError } = await supabase
      .from("quiz_answers")
      .update({
        points_earned: grade.points_earned,
        is_correct: grade.is_correct,
      })
      .eq("attempt_id", attemptId)
      .eq("question_id", grade.question_id);

    if (answerError) {
      throw new Error(
        `Error updating answer grade: ${answerError.message}`
      );
    }
  }

  // Recalculate attempt score
  const { data: answers } = await supabase
    .from("quiz_answers")
    .select("points_earned")
    .eq("attempt_id", attemptId);

  const totalScore =
    answers?.reduce((sum, a) => sum + (a.points_earned || 0), 0) || 0;

  const { data: allQuestions } = await supabase
    .from("quiz_questions")
    .select("points")
    .eq("module_id", quizId);

  const maxScore = allQuestions?.reduce((sum, q) => sum + q.points, 0) || 0;

  // Update attempt
  const updateData: any = {
    score: totalScore,
    max_score: maxScore,
  };

  if (showResults !== undefined) {
    updateData.show_results = showResults;
  }

  const { data: updatedAttempt, error: attemptError } = await supabase
    .from("quiz_attempts")
    .update(updateData)
    .eq("id", attemptId)
    .select("*")
    .single();

  if (attemptError) {
    throw new Error("Error updating quiz attempt: " + attemptError.message);
  }

  return updatedAttempt;
}

export async function recalculateAllQuizAttempts(quizId: string): Promise<void> {
  const supabase = await createAnonClient();

  // Get all attempts for this quiz
  const { data: attempts, error: attemptsError } = await supabase
    .from("quiz_attempts")
    .select("id")
    .eq("module_id", quizId);

  if (attemptsError) {
    throw new Error(
      "Error fetching quiz attempts: " + attemptsError.message
    );
  }

  // Get all questions with their points
  const { data: questions, error: questionsError } = await supabase
    .from("quiz_questions")
    .select("id, points")
    .eq("module_id", quizId);

  if (questionsError) {
    throw new Error("Error fetching quiz questions: " + questionsError.message);
  }

  const maxScore = questions?.reduce((sum, q) => sum + q.points, 0) || 0;

  // Recalculate each attempt
  for (const attempt of attempts || []) {
    const { data: answers } = await supabase
      .from("quiz_answers")
      .select("points_earned")
      .eq("attempt_id", attempt.id);

    const totalScore =
      answers?.reduce((sum, a) => sum + (a.points_earned || 0), 0) || 0;

    await supabase
      .from("quiz_attempts")
      .update({
        score: totalScore,
        max_score: maxScore,
      })
      .eq("id", attempt.id);
  }
}
