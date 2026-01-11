"use server";

import { createAnonClient } from "@/lib/supabase/server";
import type {
  StudentAssignmentDetailData,
  StudentCalendarData,
  StudentCourseAssignmentsData,
  StudentCourseDetail,
  StudentCourseOverview,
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
      resumeModules: [],
      activities: [],
      nextModules: [],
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

export async function getStudentCoursesOverview(
  studentId: string
): Promise<StudentCourseOverview[]> {
  if (!studentId) {
    throw new Error("studentId is required");
  }

  const supabase = await createAnonClient();
  const { data, error } = await supabase
    .from("student_course_overview")
    .select("*")
    .eq("student_id", studentId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error("Error fetching student courses: " + error.message);
  }

  return data as StudentCourseOverview[];
}

export async function getStudentCourseDetail(
  studentId: string,
  courseId: string
): Promise<StudentCourseDetail> {
  if (!studentId) {
    throw new Error("studentId is required");
  }

  if (!courseId) {
    throw new Error("courseId is required");
  }

  const supabase = await createAnonClient();

  // Use existing view that already has course + enrollment + instructor_name + instructor_email
  const { data: courseOverview, error: courseError } = await supabase
    .from("student_course_overview")
    .select("*")
    .eq("student_id", studentId)
    .eq("id", courseId)
    .maybeSingle();

  if (courseError) {
    throw new Error("Error fetching course: " + courseError.message);
  }

  if (!courseOverview) {
    throw new Error("Course not found or student not enrolled");
  }

  // Get modules and slide decks in parallel
  const [modulesResult, decksResult] = await Promise.all([
    supabase
      .from("course_modules")
      .select("*")
      .eq("course_id", courseId)
      .eq("status", "Published")
      .order("order_index", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: true }),

    supabase
      .from("slide_decks")
      .select("*")
      .eq("course_id", courseId)
      .order("uploaded_at", { ascending: false }),
  ]);

  if (modulesResult.error) {
    throw new Error("Error fetching modules: " + modulesResult.error.message);
  }

  if (decksResult.error) {
    throw new Error("Error fetching slide decks: " + decksResult.error.message);
  }

  // Use dashboard RPC which [NOT EFFICIENTLY TBH] gets assignments + quizzes [will replace it later. when i create assignment / quizzes pages and respective functions]
  const dashboardData = await getStudentDashboardData(studentId);
  const assignments = dashboardData.assignments.filter(
    (assignment) => assignment.course_id === courseId
  );
  const quizzes = dashboardData.quizzes.filter(
    (quiz) => quiz.course_id === courseId
  );

  return {
    course: courseOverview,
    progress: courseOverview.progress,
    final_grade: courseOverview.final_grade,
    instructor: {
      id: courseOverview.instructor_id,
      full_name: courseOverview.instructor_name,
      email: courseOverview.instructor_email,
    },
    modules: modulesResult.data,
    assignments,
    quizzes,
    slide_decks: decksResult.data,
  };
}

export async function getStudentCourseAssignments(
  studentId: string,
  courseId: string
): Promise<StudentCourseAssignmentsData> {
  if (!studentId) {
    throw new Error("studentId is required");
  }

  if (!courseId) {
    throw new Error("courseId is required");
  }

  const supabase = await createAnonClient();

  const { data: assignments, error: assignmentsError } = await supabase
    .from("student_assignments_with_submission")
    .select("*")
    .eq("student_id", studentId)
    .eq("course_id", courseId)
    .order("due_date", { ascending: true })
    .order("created_at", { ascending: true });

  if (assignmentsError) {
    throw new Error("Error fetching assignments: " + assignmentsError.message);
  }

  if (assignments.length === 0) {
    throw new Error("Course not found or student not enrolled");
  }

  const course = {
    id: courseId,
    code: assignments[0]?.course_code ?? null,
    name: assignments[0]?.course_name ?? null,
  };

  return {
    course,
    assignments,
  };
}

export async function getStudentAssignmentDetail(
  studentId: string,
  courseId: string,
  assignmentId: string
): Promise<StudentAssignmentDetailData> {
  if (!studentId) {
    throw new Error("studentId is required");
  }

  if (!courseId) {
    throw new Error("courseId is required");
  }

  if (!assignmentId) {
    throw new Error("assignmentId is required");
  }

  const supabase = await createAnonClient();

  const { data: assignment, error } = await supabase
    .from("student_assignments_with_submission")
    .select("*")
    .eq("student_id", studentId)
    .eq("course_id", courseId)
    .eq("id", assignmentId)
    .maybeSingle();

  if (error) {
    throw new Error("Error fetching assignment detail: " + error.message);
  }

  if (!assignment || !assignment.id) {
    throw new Error("Assignment not found or student not enrolled");
  }

  const course = {
    id: courseId,
    code: assignment?.course_code ?? null,
    name: assignment?.course_name ?? null,
  };

  return {
    course,
    assignment,
  };
}

export async function upsertStudentSubmission(
  studentId: string,
  assignmentId: string,
  submissionData: {
    content?: string;
    attachment_url?: string;
    circuit_id?: string;
    action: "draft" | "submit";
  }
) {
  if (!studentId) {
    throw new Error("studentId is required");
  }

  if (!assignmentId) {
    throw new Error("assignmentId is required");
  }

  const supabase = await createAnonClient();

  const { content, attachment_url, circuit_id, action } = submissionData;

  const processedContent = content?.trim() || null;
  const processedAttachmentUrl = attachment_url?.trim() || null;
  const processedCircuitId = circuit_id?.trim() || null;

  // Validate that at least one field has content when submitting (not for drafts)
  if (action === "submit") {
    const hasContent =
      processedContent || processedAttachmentUrl || processedCircuitId;
    if (!hasContent) {
      throw new Error(
        "Submission must include at least one of: written notes, uploaded file, or circuit simulation"
      );
    }
  }

  const updateData: any = {
    updated_at: new Date().toISOString(),
  };

  // Always set content fields - use null to clear them if needed
  updateData.content = processedContent;
  updateData.attachment_url = processedAttachmentUrl;
  updateData.circuit_id = processedCircuitId;

  // Set status and submitted_at for submit action
  if (action === "submit") {
    updateData.status = "submitted";
    updateData.submitted_at = new Date().toISOString();
  } else if (action === "draft") {
    // For drafts, ensure status is at least 'in_progress' if not already submitted
    updateData.status = "in_progress";
  }

  // Upsert the submission: create if doesn't exist, update if it does
  const { data, error } = await supabase
    .from("submissions")
    .upsert(
      {
        student_id: studentId,
        assignment_id: assignmentId,
        ...updateData,
      },
      {
        onConflict: "student_id,assignment_id",
        ignoreDuplicates: false,
      }
    )
    .select()
    .single();

  if (error) {
    throw new Error("Error updating submission: " + error.message);
  }

  if (!data) {
    throw new Error("Submission not found");
  }

  return data;
}

//QUIZZES
export async function getQuizDate(courseId: string, quizId: string) {
  if (!courseId) {
    throw new Error("courseId is required");
  }

  if (!quizId) {
    throw new Error("quizId is required");
  }

  const supabase = await createAnonClient();

  const { data, error } = await supabase
    .from("course_modules")
    .select("starts_at, ends_at")
    .eq("course_id", courseId)
    .eq("id", quizId)
    .eq("type", "Quiz")
    .eq("status", "Published")
    .maybeSingle();

  if (error) {
    throw new Error("Error fetching quiz detail: " + error.message);
  }

  if (!data) {
    console.log("Quiz not found in getQuizDate:", { courseId, quizId });
    throw new Error("Quiz not found or not published");
  }

  return data;
}

export async function submitQuizQuestionAnswer(
  attemptId: string,
  questionId: string,
  answer: string
) {
  if (!attemptId) {
    throw new Error("attemptId is required");
  }

  if (!questionId) {
    throw new Error("questionId is required");
  }

  if (!answer) {
    throw new Error("answer is required");
  }

  const supabase = await createAnonClient();

  const { data, error } = await supabase
    .from("quiz_answers")
    .insert({
      attempt_id: attemptId,
      question_id: questionId,
      student_answer: answer,
    })
    .select()
    .single();

  if (error) {
    throw new Error("Error submitting quiz question answer: " + error.message);
  }

  if (!data) {
    throw new Error("Quiz question answer not submitted");
  }

  return data;
}

export async function getQuizQuestionWithStatus(
  quizId: string,
  attemptId: string,
  orderIndex: number
) {
  if (!quizId || !attemptId) {
    throw new Error("quizId and attemptId are required");
  }

  const supabase = await createAnonClient();

  const { data, error } = await supabase.rpc("get_quiz_question_with_status", {
    p_quiz_id: quizId,
    p_attempt_id: attemptId,
    p_order_index: orderIndex,
  });

  if (error) {
    throw new Error(
      "Error fetching quiz question with status: " + error.message
    );
  }

  return data;
}

export async function createQuizAttempt(quizId: string, studentId: string) {
  if (!quizId) {
    throw new Error("quizId is required");
  }

  if (!studentId) {
    throw new Error("studentId is required");
  }

  const supabase = await createAnonClient();

  // Create new attempt
  const { data: newAttempt, error: createError } = await supabase
    .from("quiz_attempts")
    .insert({
      module_id: quizId,
      student_id: studentId,
    })
    .select("*")
    .single();

  if (createError) {
    throw new Error("Error creating quiz attempt: " + createError.message);
  }

  return newAttempt;
}
export async function getQuizAttempt(quizId: string, studentId: string) {
  if (!quizId) {
    throw new Error("quizId is required");
  }

  if (!studentId) {
    throw new Error("studentId is required");
  }

  const supabase = await createAnonClient();

  const { data: attempt, error: attemptError } = await supabase
    .from("quiz_attempts")
    .select("*")
    .eq("module_id", quizId)
    .eq("student_id", studentId)
    .maybeSingle();

  if (attemptError) {
    throw new Error("Error fetching quiz attempt: " + attemptError.message);
  }

  return attempt;
}

export async function finishQuizAttempt(attemptId: string) {
  if (!attemptId) {
    throw new Error("attemptId is required");
  }

  const supabase = await createAnonClient();

  const { data, error } = await supabase
    .from("quiz_attempts")
    .update({ completed_at: new Date().toISOString() })
    .eq("id", attemptId)
    .select()
    .single();

  if (error) {
    throw new Error("Error finishing quiz attempt: " + error.message);
  }
  return data;
}
