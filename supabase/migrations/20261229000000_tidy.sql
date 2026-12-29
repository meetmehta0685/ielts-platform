-- A mock test's interview covers all three parts, so it is stored without a part.
ALTER TABLE public.speaking_submissions ALTER COLUMN part DROP NOT NULL;

-- Recordings are never stored.
ALTER TABLE public.speaking_submissions DROP COLUMN audio_url;

-- Work is only saved once it is marked.
ALTER TABLE public.writing_submissions ALTER COLUMN band_score SET NOT NULL;
ALTER TABLE public.speaking_submissions ALTER COLUMN band_score SET NOT NULL;

-- The exam profile is created when the learner fills it in, and names live with the account.
DROP TRIGGER on_auth_user_created ON auth.users;
DROP FUNCTION public.handle_new_user();
ALTER TABLE public.profiles DROP COLUMN full_name;
DELETE FROM public.profiles WHERE exam_date IS NULL;
ALTER TABLE public.profiles ALTER COLUMN exam_date SET NOT NULL, ALTER COLUMN weak_areas SET NOT NULL;

-- New Supabase projects no longer give signed-in users access to tables by default. RLS still limits the rows.
GRANT SELECT, INSERT, UPDATE ON public.profiles, public.chat_sessions, public.study_plans TO authenticated;
GRANT SELECT, INSERT ON public.chat_messages, public.writing_submissions, public.speaking_submissions,
    public.reading_attempts, public.listening_attempts TO authenticated;
