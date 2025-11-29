-- These functions will be generated with the help of AI. for complicated JOIN statements & Aggregations
-- They will be used for performance optimization and to avoid repetitive code.

-- The way I generate those:
-- 1. I look at a page, and see that it has multiple SQL queries
-- 2. I look into the best way to join tables / aggregate the data [look for common fields, etc.]
-- 3. I Audit with an AI chatbot that has the db structure as context.
-- 4. I give it my instructions, and it generates the function.

-- as for calling the functions: https://supabase.com/docs/reference/javascript/rpc

-- function 1
-- it should have =>  
-- call course table, with active courses for said instructor [use the profile id or instructor id]
-- call assignments table that are CLOSE or after due date [3 days < period] and tied to courses that the instructor teachers
-- call activity_log for => 
-- 1. his user_id 
-- 2. course_id that is tied to the instructor via the id 
-- 3. assignments that are tied to his courses
-- for the instructor dashboard

CREATE OR REPLACE FUNCTION public.get_instructor_dashboard_overview(
	p_instructor_id UUID
)
RETURNS TABLE (
	course_id UUID,
	course_code TEXT,
	course_name TEXT,
	course_status public.course_status,
	course_description TEXT,
	course_semester TEXT,
	course_created_at TIMESTAMPTZ,
	course_updated_at TIMESTAMPTZ,
	student_count INTEGER,
	total_assignments INTEGER,
	total_modules INTEGER,
	published_modules INTEGER,
	assignments jsonb,
	activity jsonb
)
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
	RETURN QUERY
	WITH active_courses AS (
		SELECT c.*
		FROM public.courses c
		WHERE c.instructor_id = p_instructor_id
		  AND c.status = 'active'
	),
	instructor_assignments AS (
		SELECT a.*
		FROM public.assignments a
		JOIN active_courses ac ON ac.id = a.course_id
	),
	assignment_stats AS (
		SELECT
			ia.id AS assignment_id,
			(
				COUNT(*) FILTER (
					WHERE s.grade IS NULL
					  AND s.status IN ('submitted', 'in_progress')
				)
			)::INT AS ungraded_count,
			(
				COUNT(*) FILTER (
					WHERE s.status IN ('submitted', 'graded', 'in_progress')
				)
			)::INT AS submission_count,
			(
				COUNT(*) FILTER (
					WHERE s.status = 'graded'
				)
			)::INT AS graded_count
		FROM instructor_assignments ia
		LEFT JOIN public.submissions s ON s.assignment_id = ia.id
		GROUP BY ia.id
	),
	due_assignments AS (
		SELECT ia.*
		FROM instructor_assignments ia
		WHERE ia.due_date IS NOT NULL
		  AND ia.status <> 'draft'
		  AND ia.due_date <= NOW() + INTERVAL '3 days'
	),
	course_stats AS (
		SELECT
			ac.id AS course_id,
			COUNT(DISTINCT ce.student_id)::INT AS student_count,
			COUNT(DISTINCT ia.id)::INT AS total_assignments,
			COUNT(DISTINCT cm.id)::INT AS total_modules,
			(
				COUNT(DISTINCT cm.id) FILTER (WHERE cm.status = 'Published')
			)::INT AS published_modules
		FROM active_courses ac
		LEFT JOIN public.course_enrollments ce ON ce.course_id = ac.id
		LEFT JOIN instructor_assignments ia ON ia.course_id = ac.id
		LEFT JOIN public.course_modules cm ON cm.course_id = ac.id
		GROUP BY ac.id
	),
	related_activity AS (
		SELECT DISTINCT al.*
		FROM public.activity_log al
		WHERE al.user_id = p_instructor_id
		   OR al.course_id IN (SELECT id FROM active_courses)
		   OR al.assignment_id IN (SELECT id FROM instructor_assignments)
	)
	SELECT
		ac.id AS course_id,
		ac.code AS course_code,
		ac.name AS course_name,
		ac.status AS course_status,
		ac.description AS course_description,
		ac.semester AS course_semester,
		ac.created_at AS course_created_at,
		ac.updated_at AS course_updated_at,
		COALESCE(cs.student_count, 0) AS student_count,
		COALESCE(cs.total_assignments, 0) AS total_assignments,
		COALESCE(cs.total_modules, 0) AS total_modules,
		COALESCE(cs.published_modules, 0) AS published_modules,
		COALESCE(
			(
				SELECT jsonb_agg(to_jsonb(assignment_row) ORDER BY assignment_row.due_date)
				FROM (
					SELECT
						da.id             AS assignment_id,
						da.title          AS title,
						da.status         AS status,
						da.due_date       AS due_date,
						da.max_points     AS max_points,
						da.template_id    AS template_id,
						ac.code          AS course_code,
						ac.name          AS course_name,
						COALESCE(ast.ungraded_count, 0) AS ungraded_count,
						COALESCE(ast.submission_count, 0) AS submission_count,
						COALESCE(ast.graded_count, 0) AS graded_count,
						(da.due_date < NOW()) AS is_overdue,
						FLOOR(EXTRACT(EPOCH FROM (da.due_date - NOW())) / 86400)::INT AS days_until_due
					FROM due_assignments da
					LEFT JOIN assignment_stats ast ON ast.assignment_id = da.id
					WHERE da.course_id = ac.id
				) AS assignment_row
			),
			'[]'::jsonb
		) AS assignments,
		COALESCE(
			(
				SELECT jsonb_agg(to_jsonb(activity_row) ORDER BY activity_row.created_at DESC)
				FROM (
					SELECT
						ra.id            AS activity_id,
						ra.activity_type,
						ra.description,
						ra.user_id,
						ra.course_id,
						ra.assignment_id,
						ra.template_id,
						ra.created_at,
						ac.code          AS course_code,
						ac.name          AS course_name
					FROM related_activity ra
					WHERE ra.course_id = ac.id
					   OR (
							ra.course_id IS NULL
						AND ra.assignment_id IN (
								SELECT ia.id FROM instructor_assignments ia WHERE ia.course_id = ac.id
							)
					   )
					ORDER BY ra.created_at DESC
					LIMIT 20
				) AS activity_row
			),
			'[]'::jsonb
		) AS activity
	FROM active_courses ac
	LEFT JOIN course_stats cs ON cs.course_id = ac.id
	ORDER BY ac.created_at DESC;
END;
$$;

