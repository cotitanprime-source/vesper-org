import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const publishSite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        threadId: z.string().uuid(),
        title: z.string().max(120),
        html: z.string().min(1).max(1_500_000),
        slug: z.string().regex(/^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/).optional(),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    const { data: existing } = await context.supabase
      .from("published_sites")
      .select("slug")
      .eq("thread_id", data.threadId)
      .maybeSingle();
    const slug = data.slug ?? existing?.slug ?? crypto.randomUUID().replace(/-/g, "").slice(0, 10);
    const row = {
      slug,
      title: data.title || "My project",
      html: data.html,
      updated_at: new Date().toISOString(),
    };
    const { error } = existing
      ? await context.supabase.from("published_sites").update(row).eq("thread_id", data.threadId)
      : await context.supabase
          .from("published_sites")
          .insert({ ...row, thread_id: data.threadId, user_id: context.userId });
    if (error?.code === "23505") return { slug: null, taken: true };
    if (error) throw new Error("Could not publish");
    return { slug, taken: false };
  });

export const getPublishedSlug = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ threadId: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    const { data: row } = await context.supabase
      .from("published_sites")
      .select("slug")
      .eq("thread_id", data.threadId)
      .maybeSingle();
    return { slug: row?.slug ?? null };
  });
