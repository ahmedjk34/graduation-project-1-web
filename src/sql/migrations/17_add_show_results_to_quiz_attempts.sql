-- Add show_results flag to quiz_attempts table
-- This allows instructors to control when students can view their graded quiz results

ALTER TABLE public.quiz_attempts
ADD COLUMN IF NOT EXISTS show_results BOOLEAN NOT NULL DEFAULT FALSE;

-- Add index for efficient querying
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_show_results ON public.quiz_attempts(show_results);
