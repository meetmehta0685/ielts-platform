-- A mock test's interview covers all three parts, so it is stored without a part.
ALTER TABLE public.speaking_submissions ALTER COLUMN part DROP NOT NULL;

-- Recordings are never stored.
ALTER TABLE public.speaking_submissions DROP COLUMN audio_url;

-- A SECURITY DEFINER function should not resolve names through the caller's search path.
ALTER FUNCTION public.handle_new_user() SET search_path = '';
