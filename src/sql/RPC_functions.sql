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
RETURNS JSONB
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
	result JSONB;
BEGIN
	WITH active_courses AS (
		SELECT c.*
		FROM public.courses_with_counts c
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
			COUNT(DISTINCT cm.id)::INT AS total_modules,
			(
				COUNT(DISTINCT cm.id) FILTER (WHERE cm.status = 'Published')
			)::INT AS published_modules
		FROM active_courses ac
		LEFT JOIN public.course_modules cm ON cm.course_id = ac.id
		GROUP BY ac.id
	),
	related_activity AS (
		SELECT DISTINCT al.*
		FROM public.activity_log al
		WHERE al.user_id = p_instructor_id
		   OR al.course_id IN (SELECT id FROM active_courses)
		   OR al.assignment_id IN (SELECT id FROM instructor_assignments)
	),
	course_rows AS (
		SELECT
			ac.id AS course_id,
			ac.code AS course_code,
			ac.name AS course_name,
			ac.status AS course_status,
			ac.description AS course_description,
			ac.semester AS course_semester,
			ac.created_at AS course_created_at,
			ac.updated_at AS course_updated_at,
			COALESCE(ac.student_count, 0) AS student_count,
			COALESCE(ac.total_assignments, 0) AS total_assignments,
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
						da.created_at     AS created_at,
						da.updated_at     AS updated_at,
						da.attachment_url AS attachment_url,
						ac.code          AS course_code,
						ac.name          AS course_name,
						ac.id            AS course_id,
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
		ORDER BY ac.created_at DESC
	)
	SELECT jsonb_build_object(
		'activeCourses',
		COALESCE(
			(
				SELECT jsonb_agg(
					jsonb_build_object(
						'id', cr.course_id,
						'code', cr.course_code,
						'name', cr.course_name,
						'description', cr.course_description,
						'semester', cr.course_semester,
						'instructor_id', p_instructor_id,
						'status', cr.course_status,
						'created_at', cr.course_created_at,
						'updated_at', cr.course_updated_at,
						'student_count', cr.student_count,
						'total_assignments', cr.total_assignments,
						'total_modules', cr.total_modules,
						'published_modules', cr.published_modules
					)
					ORDER BY cr.course_created_at DESC
				)
				FROM course_rows cr
			),
			'[]'::jsonb
		),
		'assignments',
		COALESCE(
			(
				SELECT jsonb_agg(
					jsonb_build_object(
						'id', a->>'assignment_id',
						'course_id', a->>'course_id',
						'title', a->>'title',
						'description', NULL,
						'instructions', NULL,
						'due_date', a->>'due_date',
						'max_points', (a->>'max_points')::INT,
						'status', a->>'status',
						'template_id', a->>'template_id',
						'created_at', a->>'created_at',
						'updated_at', a->>'updated_at',
						'ungraded_count', COALESCE((a->>'ungraded_count')::INT, 0),
						'submission_count', COALESCE((a->>'submission_count')::INT, 0),
						'graded_count', COALESCE((a->>'graded_count')::INT, 0),
						'course_code', a->>'course_code',
						'course_name', a->>'course_name',
						'attachment_url', a->>'attachment_url'
					)
					ORDER BY (a->>'due_date')::TIMESTAMPTZ
				)
				FROM course_rows cr, jsonb_array_elements(cr.assignments) a
			),
			'[]'::jsonb
		),
		'activities',
		COALESCE(
			(
				SELECT jsonb_agg(
					jsonb_build_object(
						'id', act->>'activity_id',
						'user_id', act->>'user_id',
						'course_id', COALESCE(act->>'course_id', cr.course_id::TEXT),
						'assignment_id', act->>'assignment_id',
						'template_id', act->>'template_id',
						'activity_type', act->>'activity_type',
						'description', act->>'description',
						'created_at', act->>'created_at',
						'course_code', COALESCE(act->>'course_code', cr.course_code),
						'course_name', COALESCE(act->>'course_name', cr.course_name)
					)
					ORDER BY (act->>'created_at')::TIMESTAMPTZ DESC
				)
				FROM course_rows cr, jsonb_array_elements(cr.activity) act
			),
			'[]'::jsonb
		)
	) INTO result;
	
	RETURN result;
END;
$$;

-- function 2
-- Student dashboard overview
CREATE OR REPLACE FUNCTION public.get_student_dashboard_overview(
	p_student_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
	result JSONB;
BEGIN
	WITH active_courses AS (
		SELECT *
		FROM public.student_course_overview sco
		WHERE sco.student_id = p_student_id
	),
	assignments_with_submission AS (
		SELECT
			a.*,
			c.code AS course_code,
			c.name AS course_name,
			s.status AS submission_status,
			s.id AS submission_id,
			s.updated_at AS submission_updated_at
		FROM public.assignments a
		JOIN active_courses c ON c.id = a.course_id
		LEFT JOIN public.submissions s
		  ON s.assignment_id = a.id
		 AND s.student_id = p_student_id
		WHERE a.status = 'published'
	),
	quiz_modules AS (
		SELECT
			m.*,
			c.code AS course_code,
			c.name AS course_name
		FROM public.course_modules m
		JOIN active_courses c ON c.id = m.course_id
		WHERE m.type = 'Quiz'
		  AND m.status = 'Published'
	),
	quiz_attempts AS (
		SELECT qa.*
		FROM public.quiz_attempts qa
		JOIN quiz_modules qm ON qm.id = qa.module_id
		WHERE qa.student_id = p_student_id
	),
	question_counts AS (
		SELECT qq.module_id, COUNT(*)::INT AS question_count
		FROM public.quiz_questions qq
		JOIN quiz_modules qm ON qm.id = qq.module_id
		GROUP BY qq.module_id
	),
	answered_counts AS (
		SELECT qa.attempt_id, COUNT(*)::INT AS answered_count
		FROM public.quiz_answers qa
		JOIN quiz_attempts at ON at.id = qa.attempt_id
		GROUP BY qa.attempt_id
	),
	quiz_rows AS (
		SELECT
			qm.*,
			qa.id AS attempt_id,
			qa.started_at,
			qa.completed_at,
			qa.score,
			qa.max_score,
			COALESCE(qc.question_count, 0) AS question_count,
			COALESCE(ac.answered_count, 0) AS answered_count
		FROM quiz_modules qm
		LEFT JOIN quiz_attempts qa ON qa.module_id = qm.id
		LEFT JOIN question_counts qc ON qc.module_id = qm.id
		LEFT JOIN answered_counts ac ON ac.attempt_id = qa.id
	),
	assignment_feedback AS (
		SELECT
			'assignment'::TEXT AS kind,
			a.title AS title,
			c.id AS course_id,
			c.code AS course_code,
			c.name AS course_name,
			s.grade AS grade,
			a.max_points AS max_score,
			NULL::INT AS percent,
			s.feedback AS feedback,
			COALESCE(s.graded_at, s.updated_at, s.created_at) AS date,
			s.id AS submission_id,
			a.id AS id,
			NULL::UUID AS quiz_id
		FROM public.submissions s
		JOIN public.assignments a ON a.id = s.assignment_id
		JOIN public.courses c ON c.id = a.course_id
		WHERE s.student_id = p_student_id
		  AND s.status = 'graded'
		  AND s.graded_at >= NOW() - INTERVAL '7 days'
	),
	quiz_feedback AS (
		SELECT
			'quiz'::TEXT AS kind,
			qm.title AS title,
			qm.course_id AS course_id,
			qm.course_code AS course_code,
			qm.course_name AS course_name,
			qa.score AS grade,
			qa.max_score AS max_score,
			CASE
				WHEN qa.score IS NOT NULL
				  AND qa.max_score IS NOT NULL
				  AND qa.max_score <> 0
				THEN ROUND((qa.score / qa.max_score) * 100)
				ELSE NULL
			END AS percent,
			NULL::TEXT AS feedback,
			qa.completed_at AS date,
			NULL::UUID AS submission_id,
			qm.id AS quiz_id
		FROM quiz_attempts qa
		JOIN quiz_modules qm ON qm.id = qa.module_id
		WHERE qa.completed_at IS NOT NULL
		  AND qa.completed_at >= NOW() - INTERVAL '7 days'
	),
	recent_feedback AS (
		SELECT * FROM assignment_feedback
		ORDER BY date DESC
		LIMIT 7
	),
	-- All published modules for active courses
	all_course_modules AS (
		SELECT
			cm.*,
			c.code AS course_code,
			c.name AS course_name
		FROM public.course_modules cm
		JOIN active_courses c ON c.id = cm.course_id
		WHERE cm.status = 'Published'
	),
	-- =====================================================================
	-- RESUME WORK LOGIC:
	-- =====================================================================
	-- Finds the SINGLE MOST RECENT opened module across ALL courses
	-- Selection is based on the latest created_at timestamp from activity_log
	-- (NOT based on order_index, but on when the student actually opened it)
	-- This module will appear in the "Resume Work" section
	-- 
	-- Returns resume module for all types (Assignment, Quiz, Lecture, Lab, Slides)
	-- Frontend will prioritize Assignment and Quiz types, but all types are included
	-- =====================================================================
	resume_module_latest AS (
		SELECT
			al.module_id,
			al.course_id,
			al.created_at AS opened_at
		FROM public.activity_log al
		WHERE al.user_id = p_student_id
		  AND al.activity_type = 'open_module'
		  AND al.module_id IS NOT NULL
		ORDER BY al.created_at DESC
		LIMIT 1
	),
	resume_module_details AS (
		SELECT
			rml.module_id,
			rml.course_id,
			acm.title,
			acm.type,
			acm.course_code,
			acm.course_name,
			acm.ends_at,
			rml.opened_at
		FROM resume_module_latest rml
		JOIN all_course_modules acm ON acm.id = rml.module_id
	),
	resume_assignments AS (
		-- Show all assignments with in_progress submissions (drafts), ordered by most recently updated
		SELECT
			aws.submission_id,
			aws.id AS assignment_id,
			aws.course_id,
			aws.title,
			aws.course_code,
			aws.course_name,
			aws.submission_updated_at AS updated_at
		FROM assignments_with_submission aws
		WHERE aws.submission_status::TEXT = 'in_progress'
		  AND aws.submission_id IS NOT NULL
		ORDER BY aws.submission_updated_at DESC
	),
	resume_quizzes AS (
		-- Show all quizzes with incomplete attempts, ordered by most recently started
		SELECT
			qa.id AS attempt_id,
			qr.id AS quiz_id,
			qr.course_id,
			qr.title,
			qr.course_code,
			qr.course_name,
			COALESCE(
				(SELECT COUNT(*)::INT FROM public.quiz_answers qans WHERE qans.attempt_id = qa.id),
				0
			) AS answered_count,
			COALESCE(
				(SELECT COUNT(*)::INT FROM public.quiz_questions qq WHERE qq.module_id = qr.id),
				0
			) AS question_count,
			qa.started_at
		FROM quiz_rows qr
		INNER JOIN public.quiz_attempts qa ON qa.module_id = qr.id 
		  AND qa.student_id = p_student_id 
		  AND qa.completed_at IS NULL
		WHERE (qr.ends_at IS NULL OR qr.ends_at >= NOW())  -- Quiz hasn't ended yet
		ORDER BY qa.started_at DESC
	),
	resume_modules AS (
		-- Resume modules for other types: Lecture, Lab, Slides, etc.
		SELECT
			rmd.module_id,
			rmd.course_id,
			rmd.title,
			rmd.type,
			rmd.course_code,
			rmd.course_name,
			rmd.opened_at
		FROM resume_module_details rmd
		WHERE rmd.type NOT IN ('Assignment', 'Quiz')
	),
	-- =====================================================================
	-- NEXT MODULES LOGIC:
	-- =====================================================================
	-- Returns THREE types of items for "Next Up" section:
	-- 1. ALL incomplete quizzes (quizzes not completed by student)
	-- 2. ALL unsubmitted assignments (assignments not submitted/graded)
	-- 3. Next module per course for OTHER types (Lecture, Lab, Slides, etc.) [based on created_at timestamp from activity_log, NOT order_index]
	-- =====================================================================
	-- 1. ALL INCOMPLETE QUIZZES
	-- Excludes: completed quizzes, quizzes that ended without any attempt
	next_incomplete_quizzes AS (
		SELECT
			qr.id AS module_id,
			qr.course_id,
			qr.title,
			qr.type,
			qr.order_index,
			qr.course_code,
			qr.course_name,
			qr.created_at,
			NULL::UUID AS assignment_id,
			NULL::TIMESTAMPTZ AS due_date,
			NULL::TEXT AS submission_status,
			qa.id AS quiz_attempt_id,
			qr.starts_at AS quiz_starts_at,
			qr.ends_at AS quiz_ends_at
		FROM quiz_rows qr
		LEFT JOIN public.quiz_attempts qa ON qa.module_id = qr.id 
		  AND qa.student_id = p_student_id 
		  AND qa.completed_at IS NULL
		LEFT JOIN public.quiz_attempts qa_any ON qa_any.module_id = qr.id 
		  AND qa_any.student_id = p_student_id
		WHERE qr.completed_at IS NULL  -- Quiz attempt not completed (from quiz_rows)
		  AND (
			qr.ends_at IS NULL  -- Quiz has no end time
			OR qr.ends_at >= NOW()  -- Quiz hasn't ended yet
			OR (qr.ends_at < NOW() AND qa_any.id IS NOT NULL)  -- OR quiz ended but has at least one attempt (incomplete)
		  )
	),
	-- 2. ALL UNSUBMITTED ASSIGNMENTS
	next_unsubmitted_assignments AS (
		SELECT
			NULL::UUID AS module_id,  -- Assignments might not have module_id
			aws.course_id,
			aws.title,
			'Assignment'::public.module_type AS type,
			NULL::INT AS order_index,  -- Assignments might not have order_index
			aws.course_code,
			aws.course_name,
			aws.created_at,
			aws.id AS assignment_id,
			aws.due_date,
			aws.submission_status::TEXT AS submission_status,  -- Cast ENUM to TEXT for UNION compatibility
			NULL::UUID AS quiz_attempt_id,
			NULL::TIMESTAMPTZ AS quiz_starts_at,
			NULL::TIMESTAMPTZ AS quiz_ends_at
		FROM assignments_with_submission aws
		WHERE aws.status = 'published'
		  AND (aws.submission_status IS NULL  -- Not started
		   OR aws.submission_status::TEXT NOT IN ('submitted', 'graded'))  -- In progress but not submitted/graded
	),
	-- 3. NEXT MODULE PER COURSE (for other types: Lecture, Lab, Slides, etc.)
	most_recent_opened_per_course AS (
		SELECT DISTINCT ON (al.course_id)
			al.module_id AS most_recent_module_id,
			al.course_id,
			acm.order_index AS most_recent_order_index,
			al.created_at AS most_recent_opened_at
		FROM public.activity_log al
		JOIN all_course_modules acm ON acm.id = al.module_id
		WHERE al.user_id = p_student_id
		  AND al.activity_type = 'open_module'
		  AND al.module_id IS NOT NULL
		ORDER BY al.course_id, al.created_at DESC
	),
	next_other_modules AS (
		-- Get next module per course for types OTHER than Quiz and Assignment
		SELECT DISTINCT ON (acm.course_id)
			acm.id AS module_id,
			acm.course_id,
			acm.title,
			acm.type,
			acm.order_index,
			acm.course_code,
			acm.course_name,
			acm.created_at,
			NULL::UUID AS assignment_id,
			NULL::TIMESTAMPTZ AS due_date,
			NULL::TEXT AS submission_status,
			NULL::UUID AS quiz_attempt_id,
			NULL::TIMESTAMPTZ AS quiz_starts_at,
			NULL::TIMESTAMPTZ AS quiz_ends_at
		FROM all_course_modules acm
		JOIN most_recent_opened_per_course mro ON mro.course_id = acm.course_id
		LEFT JOIN public.activity_log al ON al.module_id = acm.id AND al.activity_type = 'open_module' AND al.user_id = p_student_id
		WHERE al.module_id IS NULL  -- Not opened yet
		  AND acm.type NOT IN ('Quiz', 'Assignment')  -- Only other types
		  AND acm.order_index IS NOT NULL
		  AND acm.order_index > mro.most_recent_order_index
		ORDER BY acm.course_id, acm.order_index ASC
	),
	next_other_modules_fallback AS (
		SELECT DISTINCT ON (acm.course_id)
			acm.id AS module_id,
			acm.course_id,
			acm.title,
			acm.type,
			acm.order_index,
			acm.course_code,
			acm.course_name,
			acm.created_at,
			NULL::UUID AS assignment_id,
			NULL::TIMESTAMPTZ AS due_date,
			NULL::TEXT AS submission_status,
			NULL::UUID AS quiz_attempt_id,
			NULL::TIMESTAMPTZ AS quiz_starts_at,
			NULL::TIMESTAMPTZ AS quiz_ends_at
		FROM all_course_modules acm
		JOIN most_recent_opened_per_course mro ON mro.course_id = acm.course_id
		LEFT JOIN public.activity_log al ON al.module_id = acm.id AND al.activity_type = 'open_module' AND al.user_id = p_student_id
		WHERE al.module_id IS NULL
		  AND acm.type NOT IN ('Quiz', 'Assignment')
		  AND NOT EXISTS (SELECT 1 FROM next_other_modules nom WHERE nom.course_id = acm.course_id)
		ORDER BY acm.course_id, acm.order_index ASC NULLS LAST, acm.created_at ASC
	),
	next_other_modules_no_recent AS (
		SELECT DISTINCT ON (acm.course_id)
			acm.id AS module_id,
			acm.course_id,
			acm.title,
			acm.type,
			acm.order_index,
			acm.course_code,
			acm.course_name,
			acm.created_at,
			NULL::UUID AS assignment_id,
			NULL::TIMESTAMPTZ AS due_date,
			NULL::TEXT AS submission_status,
			NULL::UUID AS quiz_attempt_id,
			NULL::TIMESTAMPTZ AS quiz_starts_at,
			NULL::TIMESTAMPTZ AS quiz_ends_at
		FROM all_course_modules acm
		LEFT JOIN public.activity_log al ON al.module_id = acm.id AND al.activity_type = 'open_module' AND al.user_id = p_student_id
		WHERE al.module_id IS NULL
		  AND acm.type NOT IN ('Quiz', 'Assignment')
		  AND acm.course_id NOT IN (SELECT course_id FROM most_recent_opened_per_course)
		ORDER BY acm.course_id, acm.order_index ASC NULLS LAST, acm.created_at ASC
	),
	-- Combine all next items
	next_modules_combined AS (
		SELECT * FROM next_incomplete_quizzes
		UNION ALL
		SELECT * FROM next_unsubmitted_assignments
		UNION ALL
		SELECT * FROM next_other_modules
		UNION ALL
		SELECT * FROM next_other_modules_fallback
		UNION ALL
		SELECT * FROM next_other_modules_no_recent
	),
	activity_rows AS (
		SELECT
			al.id AS activity_id,
			al.activity_type,
			al.description,
			al.user_id,
			al.course_id,
			al.assignment_id,
			al.template_id,
			al.module_id,
			al.created_at,
			c.code AS course_code,
			c.name AS course_name
		FROM public.activity_log al
		LEFT JOIN public.courses c ON c.id = al.course_id
		WHERE al.user_id = p_student_id
		ORDER BY al.created_at DESC
		LIMIT 12
	)
	SELECT jsonb_build_object(
		'enrollments',
		COALESCE(
			(
					SELECT jsonb_agg(
						jsonb_build_object(
							'course',
							to_jsonb(ac)
							  - 'student_id'
							  - 'progress'
							  - 'instructor_name'
							  - 'has_overdue'
							  - 'is_new'
							  - 'next_event',
							'progress', ac.progress
						)
						ORDER BY ac.created_at DESC
					)
					FROM active_courses ac
			),
			'[]'::jsonb
		),
		'assignments',
		COALESCE(
			(
				SELECT jsonb_agg(to_jsonb(aws) ORDER BY aws.due_date)
				FROM assignments_with_submission aws
			),
			'[]'::jsonb
		),
		'quizzes',
		COALESCE(
			(
				SELECT jsonb_agg(
					jsonb_build_object(
						'id', qr.id,
						'course_id', qr.course_id,
						'title', qr.title,
						'type', qr.type,
						'status', qr.status,
						'content', qr.content,
						'order_index', qr.order_index,
						'created_at', qr.created_at,
						'updated_at', qr.updated_at,
						'attachment_url', qr.attachment_url,
						'starts_at', qr.starts_at,
						'ends_at', qr.ends_at,
						'template_id', qr.template_id,
						'course_code', qr.course_code,
						'course_name', qr.course_name,
						'attempt',
						CASE
							WHEN qr.attempt_id IS NULL THEN NULL
							ELSE jsonb_build_object(
								'id', qr.attempt_id,
								'started_at', qr.started_at,
								'completed_at', qr.completed_at,
								'score', qr.score,
								'max_score', qr.max_score
							)
						END,
						'question_count', qr.question_count,
						'answered_count', qr.answered_count
					)
					ORDER BY qr.starts_at NULLS LAST, qr.created_at DESC
				)
				FROM quiz_rows qr
			),
			'[]'::jsonb
		),
		'recentFeedback',
		COALESCE(
			(
				SELECT jsonb_agg(to_jsonb(rf) ORDER BY rf.date DESC)
				FROM recent_feedback rf
			),
			'[]'::jsonb
		),
		'resumeAssignments',
		COALESCE(
			(
				SELECT jsonb_agg(to_jsonb(ra) ORDER BY ra.updated_at DESC)
				FROM resume_assignments ra
			),
			'[]'::jsonb
		),
		'resumeQuizzes',
		COALESCE(
			(
				SELECT jsonb_agg(to_jsonb(rq) ORDER BY rq.started_at DESC)
				FROM resume_quizzes rq
			),
			'[]'::jsonb
		),
		'resumeModules',
		COALESCE(
			(
				SELECT jsonb_agg(
					jsonb_build_object(
						'module_id', rm.module_id,
						'course_id', rm.course_id,
						'title', rm.title,
						'type', rm.type,
						'course_code', rm.course_code,
						'course_name', rm.course_name,
						'opened_at', rm.opened_at
					)
					ORDER BY rm.opened_at DESC
				)
				FROM resume_modules rm
			),
			'[]'::jsonb
		),
		'activities',
		COALESCE(
			(
				SELECT jsonb_agg(to_jsonb(ar) ORDER BY ar.created_at DESC)
				FROM activity_rows ar
			),
			'[]'::jsonb
		),
		'nextModules',
		COALESCE(
			(
				SELECT jsonb_agg(
					jsonb_build_object(
						'module_id', nmc.module_id,
						'course_id', nmc.course_id,
						'title', nmc.title,
						'type', nmc.type,
						'order_index', nmc.order_index,
						'course_code', nmc.course_code,
						'course_name', nmc.course_name,
						'created_at', nmc.created_at,
						-- Assignment fields (null if not assignment)
						'assignment_id', nmc.assignment_id,
						'due_date', nmc.due_date,
						'submission_status', nmc.submission_status,
						-- Quiz fields (null if not quiz)
						'quiz_attempt_id', nmc.quiz_attempt_id,
						'quiz_starts_at', nmc.quiz_starts_at,
						'quiz_ends_at', nmc.quiz_ends_at
					)
					ORDER BY nmc.course_id, nmc.order_index NULLS LAST, nmc.created_at ASC
				)
				FROM next_modules_combined nmc
			),
			'[]'::jsonb
		)
	) INTO result;

	RETURN result;
END;
$$;

-- function 3
-- Admin Analytics Dashboard - One-shot fetch for all analytics data
CREATE OR REPLACE FUNCTION public.get_admin_analytics()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
	result JSONB;
BEGIN
	WITH 
	-- Overview Metrics
	overview_metrics AS (
		SELECT
			(SELECT COUNT(*) FROM public.profiles)::INT AS total_users,
			(SELECT COUNT(*) FROM public.profiles WHERE last_active >= NOW() - INTERVAL '1 hour')::INT AS active_users,
			(SELECT COUNT(*) FROM public.courses)::INT AS total_courses,
			(SELECT COUNT(*) FROM public.courses WHERE status = 'active')::INT AS active_courses,
			(SELECT COUNT(*) FROM public.assignments)::INT AS total_assignments,
			(SELECT COUNT(*) FROM public.assignments WHERE status = 'published')::INT AS published_assignments,
			(SELECT COUNT(*) FROM public.submissions)::INT AS total_submissions,
			(SELECT COUNT(*) FROM public.submissions WHERE status = 'graded')::INT AS graded_submissions,
			(SELECT COUNT(*) FROM public.chats)::INT AS total_chats,
			(SELECT COUNT(*) FROM public.messages)::INT AS total_messages
	),
	-- User Engagement Metrics
	user_engagement AS (
		SELECT
			(SELECT COUNT(*) FROM public.profiles WHERE last_active >= NOW() - INTERVAL '1 day')::INT AS daily_active,
			(SELECT COUNT(*) FROM public.profiles WHERE last_active >= NOW() - INTERVAL '7 days')::INT AS weekly_active,
			(SELECT COUNT(*) FROM public.profiles WHERE last_active >= NOW() - INTERVAL '30 days')::INT AS monthly_active,
			(SELECT COUNT(*) FROM public.profiles WHERE created_at >= CURRENT_DATE)::INT AS new_users_today,
			(SELECT COUNT(*) FROM public.profiles WHERE created_at >= CURRENT_DATE - INTERVAL '7 days')::INT AS new_users_this_week,
			(SELECT COUNT(*) FROM public.profiles WHERE created_at >= CURRENT_DATE - INTERVAL '30 days')::INT AS new_users_this_month,
			(SELECT COUNT(*) FROM public.profiles WHERE role = 'student')::INT AS students_count,
			(SELECT COUNT(*) FROM public.profiles WHERE role = 'instructor')::INT AS instructors_count,
			(SELECT COUNT(*) FROM public.profiles WHERE role = 'admin')::INT AS admins_count
	),
	-- Course Popularity
	course_popularity AS (
		SELECT
			c.id::TEXT AS course_id,
			c.code AS course_code,
			c.name AS course_name,
			COALESCE(COUNT(DISTINCT ce.student_id), 0)::INT AS student_count,
			COALESCE(COUNT(DISTINCT a.id), 0)::INT AS assignment_count,
			COALESCE(COUNT(DISTINCT s.id) FILTER (WHERE s.status IN ('submitted', 'graded')), 0)::INT AS submission_count,
			COALESCE(AVG(s.grade) FILTER (WHERE s.status = 'graded' AND s.grade IS NOT NULL), NULL)::NUMERIC(5,2) AS average_grade
		FROM public.courses c
		LEFT JOIN public.course_enrollments ce ON ce.course_id = c.id
		LEFT JOIN public.assignments a ON a.course_id = c.id
		LEFT JOIN public.submissions s ON s.assignment_id = a.id
		GROUP BY c.id, c.code, c.name
		ORDER BY student_count DESC
	),
	-- Submission Trends (Last 7 Days)
	submission_trends AS (
		SELECT
			TO_CHAR(DATE(s.created_at), 'YYYY-MM-DD') AS date,
			COUNT(*) FILTER (WHERE s.status = 'not_started')::INT AS not_started,
			COUNT(*) FILTER (WHERE s.status = 'in_progress')::INT AS in_progress,
			COUNT(*) FILTER (WHERE s.status = 'submitted')::INT AS submitted,
			COUNT(*) FILTER (WHERE s.status = 'graded')::INT AS graded
		FROM public.submissions s
		WHERE s.created_at >= CURRENT_DATE - INTERVAL '7 days'
		GROUP BY DATE(s.created_at)
		ORDER BY DATE(s.created_at) DESC
	),
	-- Submission Status Breakdown
	submission_status AS (
		SELECT
			COUNT(*) FILTER (WHERE status = 'not_started')::INT AS not_started,
			COUNT(*) FILTER (WHERE status = 'in_progress')::INT AS in_progress,
			COUNT(*) FILTER (WHERE status = 'submitted')::INT AS submitted,
			COUNT(*) FILTER (WHERE status = 'graded')::INT AS graded,
			COUNT(*)::INT AS total
		FROM public.submissions
	),
	-- Chat/AI Usage Statistics
	chat_stats AS (
		SELECT
			(SELECT COUNT(*) FROM public.chats)::INT AS total_chats,
			(SELECT COUNT(*) FROM public.messages)::INT AS total_messages,
			CASE 
				WHEN (SELECT COUNT(*) FROM public.chats) > 0 
				THEN ROUND((SELECT COUNT(*)::NUMERIC FROM public.messages) / (SELECT COUNT(*)::NUMERIC FROM public.chats), 1)
				ELSE 0
			END AS average_messages_per_chat,
			(SELECT COUNT(DISTINCT user_id) FROM public.chats)::INT AS unique_users_with_chats,
			(SELECT COUNT(*) FROM public.messages WHERE created_at >= CURRENT_DATE)::INT AS messages_today,
			(SELECT COUNT(*) FROM public.messages WHERE created_at >= CURRENT_DATE - INTERVAL '7 days')::INT AS messages_this_week,
			(SELECT COUNT(*) FROM public.messages WHERE created_at >= CURRENT_DATE - INTERVAL '30 days')::INT AS messages_this_month
	),
	-- Course Status Breakdown
	course_status AS (
		SELECT
			COUNT(*) FILTER (WHERE status = 'active')::INT AS active,
			COUNT(*) FILTER (WHERE status = 'archived')::INT AS archived,
			COUNT(*) FILTER (WHERE status = 'draft')::INT AS draft
		FROM public.courses
	),
	-- Assignment Status Breakdown
	assignment_status AS (
		SELECT
			COUNT(*) FILTER (WHERE status = 'draft')::INT AS draft,
			COUNT(*) FILTER (WHERE status = 'published')::INT AS published,
			COUNT(*) FILTER (WHERE status = 'closed')::INT AS closed
		FROM public.assignments
	)
	SELECT jsonb_build_object(
		'overviewMetrics', (SELECT row_to_json(om.*) FROM overview_metrics om),
		'userEngagement', jsonb_build_object(
			'dailyActive', ue.daily_active,
			'weeklyActive', ue.weekly_active,
			'monthlyActive', ue.monthly_active,
			'newUsersToday', ue.new_users_today,
			'newUsersThisWeek', ue.new_users_this_week,
			'newUsersThisMonth', ue.new_users_this_month,
			'usersByRole', jsonb_build_object(
				'students', ue.students_count,
				'instructors', ue.instructors_count,
				'admins', ue.admins_count
			)
		),
		'coursePopularity', (SELECT jsonb_agg(row_to_json(cp.*)) FROM course_popularity cp),
		'submissionTrends', (SELECT jsonb_agg(row_to_json(st.*)) FROM submission_trends st),
		'submissionStatus', (SELECT row_to_json(ss.*) FROM submission_status ss),
		'chatStats', (SELECT row_to_json(cs.*) FROM chat_stats cs),
		'courseStatus', (SELECT row_to_json(cst.*) FROM course_status cst),
		'assignmentStatus', (SELECT row_to_json(ast.*) FROM assignment_status ast)
	) INTO result
	FROM user_engagement ue, submission_status ss, chat_stats cs, course_status cst, assignment_status ast;
	
	RETURN result;
END;
$$;

-- function 4
-- Get quiz question with all status data in one shot
-- Returns: current question, all questions status, total count, isLast flag
CREATE OR REPLACE FUNCTION public.get_quiz_question_with_status(
	p_quiz_id UUID,
	p_attempt_id UUID,
	p_order_index INTEGER
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
	result JSONB;
BEGIN
	WITH current_question AS (
		SELECT *
		FROM public.quiz_questions
		WHERE module_id = p_quiz_id
		  AND order_index = p_order_index
		LIMIT 1
	),
	all_questions AS (
		SELECT
			qq.id,
			qq.order_index
		FROM public.quiz_questions qq
		WHERE qq.module_id = p_quiz_id
		ORDER BY qq.order_index ASC
	),
	answered_questions AS (
		SELECT DISTINCT qa.question_id
		FROM public.quiz_answers qa
		WHERE qa.attempt_id = p_attempt_id
	),
	questions_status AS (
		SELECT
			aq.id,
			aq.order_index,
			CASE
				WHEN EXISTS (SELECT 1 FROM answered_questions ans WHERE ans.question_id = aq.id)
				THEN 'answered'::TEXT
				ELSE 'unanswered'::TEXT
			END AS status
		FROM all_questions aq
	),
	total_count AS (
		SELECT COUNT(*)::INT AS count
		FROM all_questions
	)
	SELECT jsonb_build_object(
		'question',
		CASE
			WHEN EXISTS (SELECT 1 FROM current_question)
			THEN (SELECT row_to_json(cq.*) FROM current_question cq)
			ELSE NULL
		END,
		'status',
		(SELECT jsonb_agg(row_to_json(qs.*)) FROM questions_status qs),
		'totalQuestions',
		(SELECT count FROM total_count),
		'isLast',
		(SELECT p_order_index >= (SELECT count FROM total_count))
	) INTO result;
	
	RETURN result;
END;
$$;


-- function 5
-- New page, get all "submissions"
-- this include quiz attempts (ungraded) and assignment submissions
CREATE OR REPLACE FUNCTION public.get_instructor_submissions(
    p_instructor_id UUID
)
RETURNS TABLE (
    id UUID,
    type TEXT,
    assignment_id UUID,
    assignment_title TEXT,
    assignment_due_date TIMESTAMPTZ,
    assignment_max_points INTEGER,
    quiz_module_id UUID,
    quiz_title TEXT,
    quiz_ends_at TIMESTAMPTZ,
    quiz_max_score INTEGER,
    student_id UUID,
    student_name TEXT,
    course_id UUID,
    course_code TEXT,
    course_name TEXT,
    status TEXT,
    submitted_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    grade DECIMAL,
    score DECIMAL,
    feedback TEXT,
    graded_at TIMESTAMPTZ
)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    SELECT * FROM (
    -- Assignment submissions
    SELECT 
        s.id,
        'assignment'::TEXT AS type,
        s.assignment_id,
        a.title AS assignment_title,
        a.due_date AS assignment_due_date,
        a.max_points AS assignment_max_points,
        NULL::UUID AS quiz_module_id,
        NULL::TEXT AS quiz_title,
        NULL::TIMESTAMPTZ AS quiz_ends_at,
        NULL::INTEGER AS quiz_max_score,
        s.student_id,
        p.full_name AS student_name,
        c.id AS course_id,
        c.code AS course_code,
        c.name AS course_name,
        s.status::TEXT,
        s.submitted_at,
        NULL::TIMESTAMPTZ AS completed_at,
        s.grade,
        NULL::DECIMAL AS score,
        s.feedback,
        s.graded_at
    FROM public.submissions s
    INNER JOIN public.assignments a ON s.assignment_id = a.id
    INNER JOIN public.courses c ON a.course_id = c.id
    INNER JOIN public.profiles p ON s.student_id = p.id
    WHERE c.instructor_id = p_instructor_id
        AND s.status = 'submitted'  -- Only ungraded submissions
    
    UNION ALL
    
    -- Quiz attempts (only completed and ungraded)
    SELECT 
        qa.id,
        'quiz'::TEXT AS type,
        NULL::UUID AS assignment_id,
        NULL::TEXT AS assignment_title,
        NULL::TIMESTAMPTZ AS assignment_due_date,
        NULL::INTEGER AS assignment_max_points,
        qa.module_id AS quiz_module_id,
        cm.title AS quiz_title,
        cm.ends_at AS quiz_ends_at,
        qa.max_score AS quiz_max_score,
        qa.student_id,
        p2.full_name AS student_name,
        c2.id AS course_id,
        c2.code AS course_code,
        c2.name AS course_name,
        'completed'::TEXT AS status,
        NULL::TIMESTAMPTZ AS submitted_at,
        qa.completed_at,
        NULL::DECIMAL AS grade,
        NULL::DECIMAL AS score,
        NULL::TEXT AS feedback,
        NULL::TIMESTAMPTZ AS graded_at
    FROM public.quiz_attempts qa
    INNER JOIN public.course_modules cm ON qa.module_id = cm.id
    INNER JOIN public.courses c2 ON cm.course_id = c2.id
    INNER JOIN public.profiles p2 ON qa.student_id = p2.id
    WHERE c2.instructor_id = p_instructor_id
        AND qa.completed_at IS NOT NULL
        AND qa.score IS NULL  -- Only ungraded quizzes
    ) AS combined
    ORDER BY 
        COALESCE(combined.submitted_at, combined.completed_at) DESC NULLS LAST;
END;
$$;

-- function 6
-- Admin AI Management - RAG analytics + "I don't know" tracking
CREATE OR REPLACE FUNCTION public.get_admin_ai_management(
	p_unknown_page INTEGER DEFAULT 1,
	p_unknown_page_size INTEGER DEFAULT 10
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
	result JSONB;
	v_unknown_page INTEGER;
	v_unknown_page_size INTEGER;
	v_unknown_offset INTEGER;
BEGIN
	v_unknown_page := GREATEST(p_unknown_page, 1);
	v_unknown_page_size := LEAST(GREATEST(p_unknown_page_size, 1), 50);
	v_unknown_offset := (v_unknown_page - 1) * v_unknown_page_size;

	WITH
	chat_counts AS (
		SELECT
			COUNT(*)::INT AS total_chats,
			COUNT(DISTINCT user_id)::INT AS unique_users_with_chats
		FROM public.chats
	),
	message_counts AS (
		SELECT
			COUNT(*)::INT AS total_messages,
			COUNT(DISTINCT chat_id)::INT AS chats_with_messages,
			COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '1 day')::INT AS messages_today,
			COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '7 days')::INT AS messages_week,
			COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '30 days')::INT AS messages_month,
			COALESCE(ROUND(AVG(LENGTH(content)) FILTER (WHERE role = 'AI')), 0)::INT AS avg_ai_length,
			COALESCE(MAX(LENGTH(content)) FILTER (WHERE role = 'AI'), 0)::INT AS max_ai_length
		FROM public.messages
	),
	slide_stats AS (
		SELECT
			COUNT(*)::INT AS total_decks,
			COUNT(*) FILTER (WHERE file_type = 'pdf')::INT AS pdf_decks,
			COUNT(*) FILTER (WHERE file_type = 'pptx')::INT AS pptx_decks,
			COALESCE(SUM(total_slides), 0)::INT AS total_slides,
			MAX(uploaded_at) AS latest_deck_at
		FROM public.slide_decks
	),
	document_stats AS (
		SELECT
			COUNT(*)::INT AS total_documents,
			COALESCE(SUM(total_pages), 0)::INT AS total_pages,
			COALESCE(SUM(total_chunks), 0)::INT AS total_chunks,
			MAX(uploaded_at) AS latest_document_at
		FROM public.rag_documents
	),
	source_stats AS (
		SELECT
			COUNT(*) FILTER (WHERE role = 'AI')::INT AS ai_total,
			COUNT(*) FILTER (
				WHERE role = 'AI'
				  AND COALESCE(
						jsonb_array_length(
							CASE
								WHEN jsonb_typeof(metadata->'sources') = 'array' THEN metadata->'sources'
								ELSE '[]'::jsonb
							END
						),
						0
					) = 0
			)::INT AS ai_without_sources
		FROM public.messages
	),
	unknown_candidates AS (
		SELECT
			m.id,
			m.chat_id,
			m.content,
			m.created_at,
			lower(
				regexp_replace(
					regexp_replace(m.content, '[^a-zA-Z0-9[:space:]]', '', 'g'),
					'[[:space:]]+',
					' ',
					'g'
				)
			) AS normalized_content
		FROM public.messages m
		WHERE m.role = 'AI'
	),
	unknown_filtered AS (
		SELECT *
		FROM unknown_candidates
		WHERE normalized_content LIKE '%i dont know%'
		   OR normalized_content LIKE '%i do not know%'
	),
	unknown_count AS (
		SELECT COUNT(*)::INT AS total
		FROM unknown_filtered
	),
	unknown_rows AS (
		SELECT
			uf.id AS message_id,
			uf.chat_id,
			uf.content AS ai_content,
			uf.created_at AS ai_created_at,
			um.content AS prompt_content,
			um.created_at AS prompt_created_at
		FROM unknown_filtered uf
		LEFT JOIN LATERAL (
			SELECT content, created_at
			FROM public.messages um
			WHERE um.chat_id = uf.chat_id
			  AND um.role = 'USER'
			  AND um.created_at <= uf.created_at
			ORDER BY um.created_at DESC
			LIMIT 1
		) um ON true
		ORDER BY uf.created_at DESC
		LIMIT v_unknown_page_size
		OFFSET v_unknown_offset
	)
	SELECT jsonb_build_object(
		'overview', jsonb_build_object(
			'totalChats', cc.total_chats,
			'totalMessages', mc.total_messages,
			'avgMessagesPerChat',
			CASE
				WHEN mc.chats_with_messages = 0 THEN 0
				ELSE ROUND(mc.total_messages::numeric / mc.chats_with_messages, 1)
			END,
			'uniqueUsersWithChats', cc.unique_users_with_chats,
			'messagesToday', mc.messages_today,
			'messagesThisWeek', mc.messages_week,
			'messagesThisMonth', mc.messages_month
		),
		'slides', jsonb_build_object(
			'totalDecks', ss.total_decks,
			'pdfDecks', ss.pdf_decks,
			'pptxDecks', ss.pptx_decks,
			'totalSlides', ss.total_slides,
			'latestIngestAt', ss.latest_deck_at
		),
		'documents', jsonb_build_object(
			'totalDocuments', ds.total_documents,
			'totalPages', ds.total_pages,
			'totalChunks', ds.total_chunks,
			'latestIngestAt', ds.latest_document_at
		),
		'quality', jsonb_build_object(
			'unknownCount', uc.total,
			'aiWithoutSources', src.ai_without_sources,
			'avgAiLength', mc.avg_ai_length,
			'maxAiLength', mc.max_ai_length,
			'sourceCoverage',
			CASE
				WHEN src.ai_total = 0 THEN 0
				ELSE ROUND(
					((src.ai_total - src.ai_without_sources)::numeric / src.ai_total) * 100,
					1
				)
			END
		),
		'unknownMessages',
		COALESCE(
			(
				SELECT jsonb_agg(
					jsonb_build_object(
						'messageId', ur.message_id,
						'chatId', ur.chat_id,
						'aiContent', ur.ai_content,
						'aiCreatedAt', ur.ai_created_at,
						'promptContent', ur.prompt_content,
						'promptCreatedAt', ur.prompt_created_at
					)
					ORDER BY ur.ai_created_at DESC
				)
				FROM unknown_rows ur
			),
			'[]'::jsonb
		)
	) INTO result
	FROM chat_counts cc, message_counts mc, slide_stats ss, document_stats ds, source_stats src, unknown_count uc;

	RETURN result;
END;
$$;


-- Migration: Optimize student enrollment operations with views and RPC functions
-- This reduces multiple queries to single optimized calls

-- View: instructor_course_enrollments_with_stats
-- Combines enrollments, profiles, and assignment stats in one query
CREATE OR REPLACE VIEW public.instructor_course_enrollments_with_stats AS
SELECT
  ce.id AS enrollment_id,
  ce.course_id,
  ce.student_id,
  ce.progress,
  ce.enrolled_at,
  
  -- Student profile data
  p.full_name AS student_name,
  p.email AS student_email,
  p.avatar_url AS student_avatar_url,
  p.last_active,
  
  -- Course info (for authorization checks)
  c.instructor_id,
  
  -- Assignment stats
  COALESCE(
    (SELECT COUNT(*) FROM public.assignments a 
     WHERE a.course_id = ce.course_id AND a.status = 'published'),
    0
  )::INT AS assignments_total,
  
  COALESCE(
    (SELECT COUNT(DISTINCT s.assignment_id)
     FROM public.submissions s
     INNER JOIN public.assignments a ON a.id = s.assignment_id
     WHERE s.student_id = ce.student_id
       AND a.course_id = ce.course_id
       AND a.status = 'published'
       AND s.status IN ('submitted', 'graded')),
    0
  )::INT AS assignments_completed

FROM public.course_enrollments ce
INNER JOIN public.profiles p ON p.id = ce.student_id
INNER JOIN public.courses c ON c.id = ce.course_id;

-- RPC Function: enroll_student_in_course
-- Handles all validation and enrollment in a single atomic operation
CREATE OR REPLACE FUNCTION public.enroll_student_in_course(
  p_course_id UUID,
  p_student_id UUID,
  p_instructor_id UUID
)
RETURNS TABLE (
  enrollment_id UUID,
  enrolled_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_course_instructor_id UUID;
  v_student_role TEXT;
  v_existing_enrollment_id UUID;
  v_enrollment_id UUID;
  v_enrolled_at TIMESTAMPTZ;
BEGIN
  -- Single query: Get course instructor_id AND verify course exists
  SELECT c.instructor_id INTO v_course_instructor_id
  FROM public.courses c
  WHERE c.id = p_course_id;
  
  IF v_course_instructor_id IS NULL THEN
    RAISE EXCEPTION 'Course not found';
  END IF;
  
  IF v_course_instructor_id != p_instructor_id THEN
    RAISE EXCEPTION 'Unauthorized: You do not have access to this course';
  END IF;
  
  -- Single query: Get student role AND verify student exists
  SELECT p.role INTO v_student_role
  FROM public.profiles p
  WHERE p.id = p_student_id;
  
  IF v_student_role IS NULL THEN
    RAISE EXCEPTION 'Student not found';
  END IF;
  
  IF v_student_role != 'student' THEN
    RAISE EXCEPTION 'User is not a student';
  END IF;
  
  -- Check if already enrolled
  SELECT ce.id INTO v_existing_enrollment_id
  FROM public.course_enrollments ce
  WHERE ce.course_id = p_course_id
    AND ce.student_id = p_student_id;
  
  IF v_existing_enrollment_id IS NOT NULL THEN
    RAISE EXCEPTION 'Student is already enrolled in this course';
  END IF;
  
  -- Insert and return
  INSERT INTO public.course_enrollments (course_id, student_id, progress)
  VALUES (p_course_id, p_student_id, 0)
  RETURNING course_enrollments.id, course_enrollments.enrolled_at
  INTO v_enrollment_id, v_enrolled_at;
  
  RETURN QUERY
  SELECT v_enrollment_id AS enrollment_id, v_enrolled_at;
END;
$$;

-- RPC Function: remove_student_from_course
-- Handles validation and removal in a single atomic operation
CREATE OR REPLACE FUNCTION public.remove_student_from_course(
  p_course_id UUID,
  p_student_id UUID,
  p_instructor_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_course_instructor_id UUID;
BEGIN
  -- Verify ownership
  SELECT c.instructor_id INTO v_course_instructor_id
  FROM public.courses c
  WHERE c.id = p_course_id;
  
  IF v_course_instructor_id IS NULL THEN
    RAISE EXCEPTION 'Course not found';
  END IF;
  
  IF v_course_instructor_id != p_instructor_id THEN
    RAISE EXCEPTION 'Unauthorized: You do not have access to this course';
  END IF;
  
  -- Delete enrollment
  DELETE FROM public.course_enrollments
  WHERE course_id = p_course_id
    AND student_id = p_student_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Student is not enrolled in this course';
  END IF;
END;
$$;

-- RPC Function: search_available_students
-- Searches students excluding already enrolled ones, with proper authorization
CREATE OR REPLACE FUNCTION public.search_available_students(
  p_course_id UUID,
  p_instructor_id UUID,
  p_search_term TEXT,
  p_limit INTEGER DEFAULT 3
)
RETURNS TABLE (
  id UUID,
  full_name TEXT,
  email TEXT,
  avatar_url TEXT,
  role TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_course_instructor_id UUID;
  v_is_uuid BOOLEAN;
BEGIN
  -- Verify ownership
  SELECT c.instructor_id INTO v_course_instructor_id
  FROM public.courses c
  WHERE c.id = p_course_id;
  
  IF v_course_instructor_id IS NULL THEN
    RAISE EXCEPTION 'Course not found';
  END IF;
  
  IF v_course_instructor_id != p_instructor_id THEN
    RAISE EXCEPTION 'Unauthorized: You do not have access to this course';
  END IF;
  
  -- Check if search term is UUID
  v_is_uuid := p_search_term ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
  
  -- Search students, excluding already enrolled ones
  RETURN QUERY
  SELECT
    p.id,
    p.full_name,
    p.email,
    p.avatar_url,
    p.role::TEXT
  FROM public.profiles p
  WHERE p.role = 'student'
    AND (
      CASE
        WHEN v_is_uuid THEN
          p.id::TEXT = p_search_term
          OR p.full_name ILIKE '%' || p_search_term || '%'
          OR p.email ILIKE '%' || p_search_term || '%'
        ELSE
          p.full_name ILIKE '%' || p_search_term || '%'
          OR p.email ILIKE '%' || p_search_term || '%'
      END
    )
    AND NOT EXISTS(
      SELECT 1 FROM public.course_enrollments ce
      WHERE ce.course_id = p_course_id
        AND ce.student_id = p.id
    )
  ORDER BY
    CASE WHEN v_is_uuid AND p.id::TEXT = p_search_term THEN 1 ELSE 2 END,
    p.full_name
  LIMIT p_limit;
END;
$$;
