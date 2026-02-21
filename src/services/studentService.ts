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

  // First, set completed_at
  const { data, error } = await supabase
    .from("quiz_attempts")
    .update({ completed_at: new Date().toISOString() })
    .eq("id", attemptId)
    .select()
    .single();

  if (error) {
    throw new Error("Error finishing quiz attempt: " + error.message);
  }

  // Automatically grade the attempt
  await autoGradeQuizAttempt(attemptId);

  // Fetch updated attempt with scores
  const { data: updatedAttempt, error: fetchError } = await supabase
    .from("quiz_attempts")
    .select("*")
    .eq("id", attemptId)
    .single();

  if (fetchError) {
    throw new Error("Error fetching updated quiz attempt: " + fetchError.message);
  }

  return updatedAttempt;
}

// Automatic grading function for quiz attempts
export async function autoGradeQuizAttempt(attemptId: string) {
  if (!attemptId) {
    throw new Error("attemptId is required");
  }

  const supabase = await createAnonClient();

  // First, get the attempt to find the module_id
  const { data: attempt, error: attemptError } = await supabase
    .from("quiz_attempts")
    .select("module_id")
    .eq("id", attemptId)
    .single();

  if (attemptError || !attempt) {
    throw new Error("Error fetching quiz attempt: " + attemptError?.message);
  }

  // Fetch all questions for this quiz (including options for multiple choice)
  const { data: questions, error: questionsError } = await supabase
    .from("quiz_questions")
    .select("id, question_type, correct_answer, points, options")
    .eq("module_id", attempt.module_id);

  if (questionsError) {
    throw new Error("Error fetching quiz questions: " + questionsError.message);
  }

  if (!questions || questions.length === 0) {
    return; // No questions to grade
  }

  // Create a map of question_id to question for quick lookup
  const questionMap = new Map(
    questions.map((q: any) => [q.id, q])
  );

  // Fetch all answers for this attempt
  const { data: answers, error: answersError } = await supabase
    .from("quiz_answers")
    .select("id, question_id, student_answer")
    .eq("attempt_id", attemptId);

  if (answersError) {
    throw new Error("Error fetching quiz answers: " + answersError.message);
  }

  if (!answers || answers.length === 0) {
    return; // No answers to grade
  }

  // Grade each answer
  let totalScore = 0;

  for (const answer of answers) {
    const question = questionMap.get(answer.question_id);
    if (!question) continue;

    let isCorrect: boolean | null = null;
    let pointsEarned: number | null = null;

    // Auto-grade multiple_choice and true_false
    if (question.question_type === "multiple_choice") {
      // For multiple choice, student_answer is the full option text
      // We need to map the student's answer to the letter (A, B, C, D)
      if (question.options && Array.isArray(question.options)) {
        const options = question.options as string[];
        const studentAnswerText = (answer.student_answer as string).trim();
        const studentAnswerIndex = options.findIndex(
          (opt) => opt.trim() === studentAnswerText
        );
        const studentAnswerLetter =
          studentAnswerIndex >= 0
            ? String.fromCharCode(65 + studentAnswerIndex)
            : null;
        const correctAnswer = (question.correct_answer as string)
          .trim()
          .toUpperCase();

        isCorrect = studentAnswerLetter === correctAnswer;
        pointsEarned = isCorrect ? question.points : 0;
      }
    } else if (question.question_type === "true_false") {
      const studentAnswer = (answer.student_answer as string).trim().toLowerCase();
      const correctAnswer = (question.correct_answer as string).trim().toLowerCase();
      isCorrect = studentAnswer === correctAnswer;
      pointsEarned = isCorrect ? question.points : 0;
    }
    // short_answer is left ungraded (isCorrect and pointsEarned remain null)

    // Update the answer
    if (isCorrect !== null) {
      const { error: updateError } = await supabase
        .from("quiz_answers")
        .update({
          is_correct: isCorrect,
          points_earned: pointsEarned,
        })
        .eq("id", answer.id);

      if (updateError) {
        throw new Error(
          `Error updating answer ${answer.id}: ${updateError.message}`
        );
      }

      if (pointsEarned !== null) {
        totalScore += pointsEarned;
      }
    }
  }

  // Calculate max_score from all questions in the quiz
  const maxScore = questions.reduce((sum, q: any) => sum + q.points, 0);

  // Update quiz_attempts with calculated scores
  const { error: updateError } = await supabase
    .from("quiz_attempts")
    .update({
      score: totalScore,
      max_score: maxScore,
    })
    .eq("id", attemptId);

  if (updateError) {
    throw new Error("Error updating quiz attempt scores: " + updateError.message);
  }
}

export async function getStudentQuizReview(
  courseId: string,
  quizId: string,
  studentId: string
) {
  if (!courseId || !quizId || !studentId) {
    throw new Error("courseId, quizId, and studentId are required");
  }

  const supabase = await createAnonClient();

  // Fetch attempt
  const { data: attempt, error: attemptError } = await supabase
    .from("quiz_attempts")
    .select("*")
    .eq("module_id", quizId)
    .eq("student_id", studentId)
    .maybeSingle();

  if (attemptError) {
    throw new Error("Error fetching quiz attempt: " + attemptError.message);
  }

  if (!attempt) {
    throw new Error("Quiz attempt not found");
  }

  if (!attempt.show_results) {
    throw new Error("Quiz results are not yet available");
  }

  // Fetch quiz module
  const { data: module, error: moduleError } = await supabase
    .from("course_modules")
    .select("*")
    .eq("id", quizId)
    .eq("course_id", courseId)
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
    .eq("attempt_id", attempt.id)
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
    module,
    attempt,
    questions: questionsWithAnswers,
  };
}
