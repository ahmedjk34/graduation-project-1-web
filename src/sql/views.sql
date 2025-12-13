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
