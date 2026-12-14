DROP POLICY IF EXISTS "Anyone can view published sites" ON public.published_sites;
CREATE POLICY "Owners read published sites" ON public.published_sites
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);
REVOKE SELECT ON TABLE public.published_sites FROM anon;

CREATE OR REPLACE FUNCTION public.get_published_site_html(p_slug text)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT ps.html
  FROM public.published_sites AS ps
  WHERE ps.slug = p_slug
    AND p_slug ~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$'
  LIMIT 1
$function$;
REVOKE ALL ON FUNCTION public.get_published_site_html(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_published_site_html(text) TO anon, authenticated;