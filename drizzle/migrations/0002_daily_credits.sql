CREATE TABLE public.credit_usage (
  user_id uuid NOT NULL,
  day date NOT NULL DEFAULT (now() AT TIME ZONE 'utc')::date,
  used integer NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);
GRANT SELECT ON public.credit_usage TO authenticated;
GRANT ALL ON public.credit_usage TO service_role;
ALTER TABLE public.credit_usage ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own usage read" ON public.credit_usage FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.use_credit()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); d date := (now() AT TIME ZONE 'utc')::date; n integer;
BEGIN
  IF uid IS NULL THEN RETURN -1; END IF;
  INSERT INTO credit_usage(user_id, day, used) VALUES (uid, d, 1)
  ON CONFLICT (user_id, day) DO UPDATE SET used = credit_usage.used + 1
  WHERE credit_usage.used < 20
  RETURNING used INTO n;
  IF n IS NULL THEN RETURN -1; END IF;
  RETURN 20 - n;
END $$;
REVOKE ALL ON FUNCTION public.use_credit() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.use_credit() TO authenticated;