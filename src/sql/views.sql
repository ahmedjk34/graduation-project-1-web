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
