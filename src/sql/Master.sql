-- Required for UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Custom types for type safety and data validation
CREATE TYPE public.user_role AS ENUM ('student', 'instructor', 'admin');
CREATE TYPE public.assignment_status AS ENUM ('draft', 'published', 'closed');
CREATE TYPE public.submission_status AS ENUM ('not_started', 'in_progress', 'submitted', 'graded');
CREATE TYPE public.template_difficulty AS ENUM ('beginner', 'intermediate', 'advanced');
CREATE TYPE public.course_status AS ENUM ('active', 'archived', 'draft');
CREATE TYPE public.module_type AS ENUM ('Lecture', 'Lab', 'Quiz', 'Assignment');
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
