-- Required for UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Custom types for type safety and data validation
CREATE TYPE public.user_role AS ENUM ('student', 'instructor', 'admin');
CREATE TYPE public.assignment_status AS ENUM ('draft', 'published', 'closed');
CREATE TYPE public.submission_status AS ENUM ('not_started', 'in_progress', 'submitted', 'graded');
CREATE TYPE public.template_difficulty AS ENUM ('beginner', 'intermediate', 'advanced');
CREATE TYPE public.course_status AS ENUM ('active', 'archived', 'draft');
CREATE TYPE public.module_type AS ENUM ('Lecture', 'Lab', 'Quiz', 'Assignment' , 'Slides');
CREATE TYPE public.module_status AS ENUM ('Published', 'Draft');

-- Core user table
CREATE TABLE public.profiles (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role        public.user_role NOT NULL DEFAULT 'student',
    full_name   TEXT NOT NULL,
    email       TEXT NOT NULL UNIQUE,
    avatar_url  TEXT,
    bio         TEXT,
    last_active TIMESTAMPTZ,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Courses
CREATE TABLE public.courses (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code          TEXT NOT NULL UNIQUE,
    name          TEXT NOT NULL,
    description   TEXT,
    semester      TEXT,
    instructor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    status        public.course_status NOT NULL DEFAULT 'active',
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Course modules
CREATE TABLE public.course_modules (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id     UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
    title         TEXT NOT NULL,
    type          public.module_type NOT NULL,
    status        public.module_status NOT NULL DEFAULT 'Draft',
    content       TEXT,
    order_index   INTEGER,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Add attachment_url column to course_modules (from migration)
ALTER TABLE public.course_modules 
ADD COLUMN IF NOT EXISTS attachment_url TEXT;

-- Add starts_at and ends_at columns to course_modules [for quizzes]
ALTER TABLE public.course_modules
ADD COLUMN starts_at TIMESTAMPTZ,
ADD COLUMN ends_at   TIMESTAMPTZ;

-- Add template_id column to course_modules [for lab modules]
ALTER TABLE public.course_modules
ADD COLUMN IF NOT EXISTS template_id UUID REFERENCES public.circuit_templates(id) ON DELETE SET NULL;


-- Course enrollments
CREATE TABLE public.course_enrollments (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id   UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
    student_id  UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    progress    INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
    final_grade DECIMAL(3,2),
    enrolled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(course_id, student_id),
    CHECK (final_grade IS NULL OR (final_grade >= 0 AND final_grade <= 4))
);

-- Circuit templates
CREATE TABLE public.circuit_templates (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name          TEXT NOT NULL,
    description   TEXT,
    course_id     UUID REFERENCES public.courses(id) ON DELETE CASCADE,
    difficulty    public.template_difficulty NOT NULL DEFAULT 'beginner',
    circuit_data  JSONB NOT NULL,
    thumbnail_url TEXT,
    is_public     BOOLEAN NOT NULL DEFAULT TRUE,
    created_by    UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Assignments
CREATE TABLE public.assignments (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id    UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
    title        TEXT NOT NULL,
    description  TEXT,
    instructions TEXT,
    due_date     TIMESTAMPTZ,
    max_points   INTEGER NOT NULL DEFAULT 100,
    status       public.assignment_status NOT NULL DEFAULT 'draft',
    template_id  UUID REFERENCES public.circuit_templates(id) ON DELETE SET NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Circuits
CREATE TABLE public.circuits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid()
);

-- Quiz questions (from migration)
CREATE TABLE IF NOT EXISTS public.quiz_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    module_id UUID NOT NULL REFERENCES public.course_modules(id) ON DELETE CASCADE,
    question_text TEXT NOT NULL,
    question_type TEXT NOT NULL CHECK (question_type IN ('multiple_choice', 'true_false', 'short_answer')),
    options JSONB,
    correct_answer TEXT NOT NULL,
    points INTEGER NOT NULL DEFAULT 1,
    order_index INTEGER NOT NULL,
    explanation TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Student quiz attempts (from migration)
CREATE TABLE IF NOT EXISTS public.quiz_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    module_id UUID NOT NULL REFERENCES public.course_modules(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    score DECIMAL(5,2),
    max_score INTEGER,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    UNIQUE(module_id, student_id)
);

-- Individual question answers (from migration)
CREATE TABLE IF NOT EXISTS public.quiz_answers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    attempt_id UUID NOT NULL REFERENCES public.quiz_attempts(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES public.quiz_questions(id) ON DELETE CASCADE,
    student_answer TEXT NOT NULL,
    is_correct BOOLEAN,
    points_earned DECIMAL(5,2),
    answered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(attempt_id, question_id)
);

-- Slide decks metadata (from migration)
CREATE TABLE IF NOT EXISTS public.slide_decks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deck_id TEXT UNIQUE NOT NULL,
    filename TEXT NOT NULL,
    file_type TEXT NOT NULL CHECK (file_type IN ('pdf', 'pptx')),
    attachment_url TEXT,
    total_slides INTEGER,
    uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    uploaded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
    metadata JSONB,
    CONSTRAINT idx_slide_decks_deck_id UNIQUE (deck_id)
);

-- RAG document ingestion metadata (books / regular PDFs)
CREATE TABLE IF NOT EXISTS public.rag_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    filename TEXT NOT NULL,
    file_type TEXT NOT NULL,
    attachment_url TEXT,
    total_pages INTEGER,
    total_chunks INTEGER,
    uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    uploaded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    metadata JSONB
);

-- Submissions
CREATE TABLE public.submissions (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assignment_id UUID NOT NULL REFERENCES public.assignments(id) ON DELETE CASCADE,
    student_id    UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    circuit_id    UUID REFERENCES public.circuits(id) ON DELETE SET NULL,
    status        public.submission_status NOT NULL DEFAULT 'not_started',
    submitted_at  TIMESTAMPTZ,
    grade         DECIMAL(5,2),
    feedback      TEXT,
    graded_at     TIMESTAMPTZ,
    graded_by     UUID REFERENCES public.profiles(id),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (assignment_id, student_id)
);

-- Activity log
CREATE TABLE public.activity_log (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id       UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    course_id     UUID REFERENCES public.courses(id) ON DELETE CASCADE,
    assignment_id UUID REFERENCES public.assignments(id) ON DELETE SET NULL,
    template_id   UUID REFERENCES public.circuit_templates(id) ON DELETE SET NULL,
    activity_type TEXT NOT NULL,
    description   TEXT NOT NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Chats
CREATE TABLE public.chats (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    name       TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Messages
CREATE TABLE public.messages (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chat_id    UUID NOT NULL REFERENCES public.chats(id) ON DELETE CASCADE,
    role       TEXT NOT NULL CHECK (role IN ('USER', 'AI')),
    content    TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    metadata   JSONB
);

-- Indexes [AI prompted]
CREATE INDEX idx_profiles_role ON public.profiles(role);
CREATE INDEX idx_profiles_last_active ON public.profiles(last_active);

CREATE INDEX idx_courses_instructor ON public.courses(instructor_id);
CREATE INDEX idx_courses_status ON public.courses(status);

CREATE INDEX idx_modules_course ON public.course_modules(course_id);
CREATE INDEX idx_modules_status ON public.course_modules(status);
CREATE INDEX idx_modules_order ON public.course_modules(course_id, order_index);

-- Indexes for quiz/slide tables (from migration)
CREATE INDEX IF NOT EXISTS idx_quiz_questions_module ON public.quiz_questions(module_id);
CREATE INDEX IF NOT EXISTS idx_quiz_questions_order ON public.quiz_questions(module_id, order_index);
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_student ON public.quiz_attempts(student_id);
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_module ON public.quiz_attempts(module_id);
CREATE INDEX IF NOT EXISTS idx_quiz_answers_attempt ON public.quiz_answers(attempt_id);
CREATE INDEX IF NOT EXISTS idx_slide_decks_uploaded_by ON public.slide_decks(uploaded_by);
CREATE INDEX IF NOT EXISTS idx_slide_decks_file_type ON public.slide_decks(file_type);

CREATE INDEX IF NOT EXISTS idx_rag_documents_uploaded_by ON public.rag_documents(uploaded_by);
CREATE INDEX IF NOT EXISTS idx_rag_documents_uploaded_at ON public.rag_documents(uploaded_at DESC);

CREATE INDEX idx_enrollments_student ON public.course_enrollments(student_id);
CREATE INDEX idx_enrollments_course ON public.course_enrollments(course_id);
CREATE INDEX idx_enrollments_final_grade ON public.course_enrollments(final_grade) WHERE final_grade IS NOT NULL;

CREATE INDEX idx_templates_course ON public.circuit_templates(course_id);
CREATE INDEX idx_templates_created_by ON public.circuit_templates(created_by);
CREATE INDEX idx_templates_public ON public.circuit_templates(is_public);

CREATE INDEX idx_assignments_course ON public.assignments(course_id);
CREATE INDEX idx_assignments_status ON public.assignments(status);

CREATE INDEX idx_submissions_assignment ON public.submissions(assignment_id);
CREATE INDEX idx_submissions_student ON public.submissions(student_id);

CREATE INDEX idx_activity_course ON public.activity_log(course_id);
CREATE INDEX idx_activity_user ON public.activity_log(user_id);
CREATE INDEX idx_activity_created ON public.activity_log(created_at DESC);

CREATE INDEX idx_chats_user_id ON public.chats(user_id);
CREATE INDEX idx_chats_created_at ON public.chats(created_at DESC);

CREATE INDEX idx_messages_chat_id ON public.messages(chat_id);
CREATE INDEX idx_messages_created_at ON public.messages(created_at);

-- Triggers & functions
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

CREATE TRIGGER set_updated_at_profiles
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_updated_at_courses
    BEFORE UPDATE ON public.courses
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_updated_at_modules
    BEFORE UPDATE ON public.course_modules
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_updated_at_templates
    BEFORE UPDATE ON public.circuit_templates
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_updated_at_assignments
    BEFORE UPDATE ON public.assignments
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_updated_at_submissions
    BEFORE UPDATE ON public.submissions
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_updated_at_chats
    BEFORE UPDATE ON public.chats
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Trigger for quiz_questions (from migration)
CREATE TRIGGER IF NOT EXISTS set_updated_at_quiz_questions
    BEFORE UPDATE ON public.quiz_questions
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE FUNCTION public.handle_submission_status()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.submitted_at IS NOT NULL AND (OLD.submitted_at IS NULL) THEN
        NEW.status := 'submitted';
    END IF;

    IF NEW.grade IS NOT NULL AND (OLD.grade IS DISTINCT FROM NEW.grade) THEN
        NEW.status := 'graded';
        NEW.graded_at := NOW();
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER update_submission_status
    BEFORE UPDATE ON public.submissions
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_submission_status();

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
