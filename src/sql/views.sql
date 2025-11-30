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
