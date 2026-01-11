-- Since enrolled students and assignments counts are used frequently,
-- Aggregated course view with reusable counts
-- This will be used everywhere
CREATE OR REPLACE VIEW public.courses_with_counts AS
SELECT
    c.*,
    COALESCE(ce.student_count, 0)::INT AS student_count,
    COALESCE(a.assignment_count, 0)::INT AS total_assignments
FROM public.courses c
LEFT JOIN (
    SELECT
        course_id,
        COUNT(DISTINCT student_id) AS student_count
    FROM public.course_enrollments
    GROUP BY course_id
) ce ON ce.course_id = c.id
LEFT JOIN (
    SELECT
        course_id,
        COUNT(*) AS assignment_count
    FROM public.assignments
    GROUP BY course_id
) a ON a.course_id = c.id;


-- This view will be used to simplify the fetching for assignment info, whether in /assignments or assignment details
-- It includes submission stats and course info
-- This will help reduce complex joins in application queries
CREATE OR REPLACE VIEW public.instructor_assignments_with_stats AS
SELECT
  a.*,
  c.instructor_id,
  c.code AS course_code,
  c.name AS course_name,
  c.semester AS course_semester,
  c.description AS course_description,

  -- number of students enrolled in the course for this assignment
  (
    SELECT COUNT(DISTINCT ce.student_id)
    FROM public.course_enrollments ce
    WHERE ce.course_id = a.course_id
  ) AS student_count,

  -- number of submissions (submitted or graded) for this assignment
  (
    SELECT COUNT(*)
    FROM public.submissions s
    WHERE s.assignment_id = a.id
      AND s.status IN ('submitted', 'graded')
  ) AS submission_count,

  -- number of graded submissions for this assignment
  (
    SELECT COUNT(*)
    FROM public.submissions s
    WHERE s.assignment_id = a.id
      AND s.status = 'graded'
  ) AS graded_count

FROM public.assignments a
JOIN public.courses c
  ON c.id = a.course_id;


-- This view will be used to simplify fetching module/quiz info with stats
-- It includes quiz attempt stats, question counts, and course info
-- This will help reduce complex joins in application queries
CREATE OR REPLACE VIEW public.instructor_quiz_modules_with_stats AS
WITH
student_counts AS (
  SELECT ce.course_id, COUNT(DISTINCT ce.student_id) AS student_count
  FROM public.course_enrollments ce
  GROUP BY ce.course_id
),
question_stats AS (
  SELECT
    qq.module_id,
    COUNT(*) AS question_count,
    COALESCE(SUM(qq.points), 0) AS max_score,
    COUNT(*) FILTER (WHERE qq.question_type = 'multiple_choice') AS mc_count,
    COUNT(*) FILTER (WHERE qq.question_type = 'true_false') AS tf_count,
    COUNT(*) FILTER (WHERE qq.question_type = 'short_answer') AS sa_count
  FROM public.quiz_questions qq
  GROUP BY qq.module_id
),
attempt_stats AS (
  SELECT
    qa.module_id,
    COUNT(*) AS attempt_count,
    COUNT(*) FILTER (WHERE qa.completed_at IS NOT NULL) AS completed_attempt_count,
    COALESCE(AVG(qa.score) FILTER (WHERE qa.completed_at IS NOT NULL AND qa.score IS NOT NULL), 0) AS average_score,
    MAX(qa.started_at) AS last_attempt_at,
    MAX(qa.completed_at) AS last_completed_at
  FROM public.quiz_attempts qa
  GROUP BY qa.module_id
)
SELECT
  m.*,
  c.instructor_id,
  c.code AS course_code,
  c.name AS course_name,
  c.semester AS course_semester,
  c.description AS course_description,

  COALESCE(sc.student_count, 0) AS student_count,
  COALESCE(qs.question_count, 0) AS question_count,
  COALESCE(qs.max_score, 0) AS max_score,
  COALESCE(qs.mc_count, 0) AS mc_count,
  COALESCE(qs.tf_count, 0) AS tf_count,
  COALESCE(qs.sa_count, 0) AS sa_count,

  COALESCE(a1.attempt_count, 0) AS attempt_count,
  COALESCE(a1.completed_attempt_count, 0) AS completed_attempt_count,
  COALESCE(a1.average_score, 0) AS average_score,
  a1.last_attempt_at,
  a1.last_completed_at,

  CASE
    WHEN COALESCE(a1.attempt_count, 0) = 0 THEN 0
    ELSE (COALESCE(a1.completed_attempt_count, 0)::numeric / a1.attempt_count)
  END AS completion_rate,

  CASE
    WHEN COALESCE(qs.max_score, 0) = 0 THEN 0
    ELSE (COALESCE(a1.average_score, 0)::numeric / qs.max_score)
  END AS average_percent

FROM public.course_modules m
JOIN public.courses c ON c.id = m.course_id
LEFT JOIN student_counts sc ON sc.course_id = m.course_id
LEFT JOIN question_stats qs ON qs.module_id = m.id
LEFT JOIN attempt_stats a1 ON a1.module_id = m.id
WHERE m.type = 'Quiz';




-- This view provides detailed submission info for instructors
-- It includes nested student profile and assignment with course info
-- This will help reduce complex joins in application queries
CREATE OR REPLACE VIEW public.v_instructor_submission_detail AS
SELECT
  -- submission core (matches Submission type)
  s.id,
  s.assignment_id,
  s.student_id,
  s.circuit_id,
  s.status,
  s.submitted_at,
  s.grade,
  s.feedback,
  s.graded_at,
  s.graded_by,
  s.created_at,
  s.updated_at,

  -- new fields from migration
  s.content,
  s.attachment_url,

  -- nested student object (profiles)
  jsonb_build_object(
    'id', p.id,
    'role', p.role,
    'full_name', p.full_name,
    'email', p.email,
    'avatar_url', p.avatar_url,
    'bio', p.bio,
    'last_active', p.last_active,
    'created_at', p.created_at,
    'updated_at', p.updated_at
  ) AS student,

  -- nested assignment object + nested course object
  jsonb_build_object(
    'id', a.id,
    'course_id', a.course_id,
    'title', a.title,
    'description', a.description,
    'instructions', a.instructions,
    'due_date', a.due_date,
    'max_points', a.max_points,
    'status', a.status,
    'template_id', a.template_id,
    'created_at', a.created_at,
    'updated_at', a.updated_at,
    'attachment_url', a.attachment_url,
    'course', jsonb_build_object(
      'id', c.id,
      'code', c.code,
      'name', c.name,
      'description', c.description,
      'semester', c.semester,
      'instructor_id', c.instructor_id,
      'status', c.status,
      'created_at', c.created_at,
      'updated_at', c.updated_at
    )
  ) AS assignment

FROM public.submissions s
JOIN public.profiles p
  ON p.id = s.student_id
JOIN public.assignments a
  ON a.id = s.assignment_id
JOIN public.courses c
  ON c.id = a.course_id;



-- Okay, so I think I will use this like everywhere 
-- It will simplify the RPC function first of all (I tried reading it and got a seizure, AI can really be a great tool sometimes Imagine I had to write that)
-- Also it will make /courses easier to do and design for my vision
-- Also obviously super useful for /course/:id 
-- SO YEAH, this should have basically everything we need in one place without complex joins
-- It includes next upcoming event (assignment due or quiz open/close), overdue flag, enrollment info, and course stats
CREATE OR REPLACE VIEW public.student_course_overview AS
WITH base AS (
  SELECT
    ce.student_id,
    cwc.*,
    ce.progress,
    ce.final_grade,
    p.full_name AS instructor_name,
    p.email AS instructor_email
  FROM public.course_enrollments ce
  JOIN public.courses_with_counts cwc ON cwc.id = ce.course_id
  LEFT JOIN public.profiles p ON p.id = cwc.instructor_id
  WHERE cwc.status = 'active'
),
assignment_events AS (
  SELECT
    b.student_id,
    b.id AS course_id,
    'assignment'::TEXT AS kind,
    a.title AS title,
    a.due_date AS event_date,
    'due'::TEXT AS label,
    (a.due_date < NOW()) AS is_overdue
  FROM base b
  JOIN public.assignments a ON a.course_id = b.id
  LEFT JOIN public.submissions s
    ON s.assignment_id = a.id
   AND s.student_id = b.student_id
  WHERE a.status = 'published'
    AND a.due_date IS NOT NULL
    AND (s.status IS NULL OR s.status NOT IN ('submitted', 'graded'))
),
quiz_events AS (
  SELECT
    b.student_id,
    b.id AS course_id,
    'quiz'::TEXT AS kind,
    m.title AS title,
    CASE
      WHEN m.starts_at IS NOT NULL AND m.starts_at > NOW() THEN m.starts_at
      WHEN m.ends_at IS NOT NULL THEN m.ends_at
      ELSE NULL
    END AS event_date,
    CASE
      WHEN m.starts_at IS NOT NULL AND m.starts_at > NOW() THEN 'opens'
      WHEN m.ends_at IS NOT NULL THEN 'closes'
      ELSE NULL
    END AS label,
    (m.ends_at IS NOT NULL AND m.ends_at < NOW()) AS is_overdue
  FROM base b
  JOIN public.course_modules m ON m.course_id = b.id
  LEFT JOIN public.quiz_attempts qa
    ON qa.module_id = m.id
   AND qa.student_id = b.student_id
  WHERE m.type = 'Quiz'
    AND m.status = 'Published'
    AND qa.completed_at IS NULL
),
all_events AS (
  SELECT * FROM assignment_events
  UNION ALL
  SELECT * FROM quiz_events
),
overdue_flags AS (
  SELECT
    student_id,
    course_id,
    BOOL_OR(is_overdue) AS has_overdue
  FROM all_events
  GROUP BY student_id, course_id
)
SELECT
  b.student_id,
  b.id,
  b.code,
  b.name,
  b.description,
  b.semester,
  b.instructor_id,
  b.status,
  b.created_at,
  b.updated_at,
  b.student_count,
  b.total_assignments,
  b.progress,
  b.final_grade,
  b.instructor_name,
  b.instructor_email,
  COALESCE(of1.has_overdue, false) AS has_overdue,
  (b.created_at >= NOW() - INTERVAL '7 days') AS is_new,
  (
    SELECT jsonb_build_object(
      'kind', e.kind,
      'title', e.title,
      'date', e.event_date,
      'label', e.label
    )
    FROM all_events e
    WHERE e.student_id = b.student_id
      AND e.course_id = b.id
      AND e.event_date IS NOT NULL
      AND e.event_date >= NOW()
    ORDER BY e.event_date ASC
    LIMIT 1
  ) AS next_event
FROM base b
LEFT JOIN overdue_flags of1
  ON of1.student_id = b.student_id
 AND of1.course_id = b.id;


-- Student assignments with submission info (per enrolled student)
-- Course metadata is limited to code and name for assignment lists
CREATE OR REPLACE VIEW public.student_assignments_with_submission AS
SELECT
  ce.student_id,
  ce.course_id AS course_id,
  c.code AS course_code,
  c.name AS course_name,

  a.id,
  a.title,
  a.description,
  a.instructions,
  a.due_date,
  a.max_points,
  a.status,
  a.template_id,
  a.created_at,
  a.updated_at,
  a.attachment_url,

  s.id AS submission_id,
  s.status AS submission_status,
  s.content AS submission_content,
  s.attachment_url AS submission_attachment_url,
  s.circuit_id AS submission_circuit_id,
  s.created_at AS submission_created_at,
  s.updated_at AS submission_updated_at,
  s.submitted_at AS submission_submitted_at,
  s.graded_at AS submission_graded_at,
  s.graded_by AS submission_graded_by,
  grader.full_name AS submission_graded_by_name,
  s.grade AS submission_grade,
  s.feedback AS submission_feedback

FROM public.course_enrollments ce
JOIN public.courses c ON c.id = ce.course_id

LEFT JOIN public.assignments a
  ON a.course_id = ce.course_id
 AND a.status = 'published'

LEFT JOIN public.submissions s
  ON s.assignment_id = a.id
 AND s.student_id = ce.student_id

LEFT JOIN public.profiles grader
  ON grader.id = s.graded_by;
