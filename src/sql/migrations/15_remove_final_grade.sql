-- Migration: Remove final_grade column from course_enrollments table
-- This migration removes the final_grade column and its associated index

-- Drop the index first (if it exists)
DROP INDEX IF EXISTS public.idx_enrollments_final_grade;

-- Remove the CHECK constraint that references final_grade
ALTER TABLE public.course_enrollments 
DROP CONSTRAINT IF EXISTS course_enrollments_final_grade_check;

-- Remove the final_grade column
ALTER TABLE public.course_enrollments 
DROP COLUMN IF EXISTS final_grade;
