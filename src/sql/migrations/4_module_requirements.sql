ALTER TABLE public.course_modules 
ADD COLUMN attachment_url TEXT;

-- Quiz questions
CREATE TABLE public.quiz_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    module_id UUID NOT NULL REFERENCES public.course_modules(id) ON DELETE CASCADE,
    question_text TEXT NOT NULL,
    question_type TEXT NOT NULL CHECK (question_type IN ('multiple_choice', 'true_false', 'short_answer')),
    options JSONB, -- For multiple choice: ["Option A", "Option B", "Option C", "Option D"]
    correct_answer TEXT NOT NULL, -- For MC: "A", for T/F: "true"/"false", for short: the answer
    points INTEGER NOT NULL DEFAULT 1,
    order_index INTEGER NOT NULL,
    explanation TEXT, -- Optional: shown after answering
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Student quiz attempts
CREATE TABLE public.quiz_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    module_id UUID NOT NULL REFERENCES public.course_modules(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    score DECIMAL(5,2),
    max_score INTEGER,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    UNIQUE(module_id, student_id) -- One attempt per student per quiz
);

-- Individual question answers
CREATE TABLE public.quiz_answers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    attempt_id UUID NOT NULL REFERENCES public.quiz_attempts(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES public.quiz_questions(id) ON DELETE CASCADE,
    student_answer TEXT NOT NULL,
    is_correct BOOLEAN,
    points_earned DECIMAL(5,2),
    answered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(attempt_id, question_id)
);

-- Table to store slide deck metadata and link to ChromaDB and our python backend
CREATE TABLE public.slide_decks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deck_id TEXT UNIQUE NOT NULL,           -- This is the deck_id from ChromaDB (e.g., "pptx_deck_abc123")
    filename TEXT NOT NULL,                 -- Original filename (e.g., "lecture_1.pptx")
    file_type TEXT NOT NULL CHECK (file_type IN ('pdf', 'pptx')),
    attachment_url TEXT,                    -- URL to file in Supabase Storage (if stored)
    total_slides INTEGER,                   -- Number of slides in deck
    uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    uploaded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    metadata JSONB,                         -- Store additional info (e.g., title, description)

    CONSTRAINT idx_slide_decks_deck_id UNIQUE (deck_id)
);


-- Indexes
CREATE INDEX idx_quiz_questions_module ON public.quiz_questions(module_id);
CREATE INDEX idx_quiz_questions_order ON public.quiz_questions(module_id, order_index);
CREATE INDEX idx_quiz_attempts_student ON public.quiz_attempts(student_id);
CREATE INDEX idx_quiz_attempts_module ON public.quiz_attempts(module_id);
CREATE INDEX idx_quiz_answers_attempt ON public.quiz_answers(attempt_id);
CREATE INDEX idx_slide_decks_uploaded_by ON public.slide_decks(uploaded_by);
CREATE INDEX idx_slide_decks_file_type ON public.slide_decks(file_type);

-- Triggers
CREATE TRIGGER set_updated_at_quiz_questions
    BEFORE UPDATE ON public.quiz_questions
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();