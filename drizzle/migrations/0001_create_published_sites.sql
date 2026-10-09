CREATE TABLE public.published_sites (
  slug text PRIMARY KEY,
  user_id uuid NOT NULL,
  thread_id uuid NOT NULL UNIQUE,
  title text NOT NULL DEFAULT 'My project',
  html text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.published_sites TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.published_sites TO authenticated;
GRANT ALL ON public.published_sites TO service_role;
ALTER TABLE public.published_sites ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view published sites" ON public.published_sites FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Owners insert" ON public.published_sites FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Owners update" ON public.published_sites FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Owners delete" ON public.published_sites FOR DELETE TO authenticated USING (auth.uid() = user_id);