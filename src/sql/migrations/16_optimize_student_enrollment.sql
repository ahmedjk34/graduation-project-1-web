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

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_course_enrollments_course_student 
ON public.course_enrollments(course_id, student_id);

CREATE INDEX IF NOT EXISTS idx_profiles_role_email 
ON public.profiles(role, email) WHERE role = 'student';
