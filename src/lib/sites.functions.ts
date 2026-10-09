import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const publishSite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ threadId: z.string().uuid(), title: z.string().max(120), html: z.string().min(1).max(1_500_000) }).parse(d),
  )
  .handler(async ({ context, data }) => {
    const { data: existing } = await context.supabase
      .from("published_sites")
      .select("slug")
      .eq("thread_id", data.threadId)
      .maybeSingle();
    const slug = existing?.slug ?? crypto.randomUUID().replace(/-/g, "").slice(0, 10);
    const { error } = await context.supabase.from("published_sites").upsert(
      {
        slug,
        thread_id: data.threadId,
        user_id: context.userId,
        title: data.title || "My project",
        html: data.html,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "slug" },
    );
    if (error) throw new Error("Could not publish");
    return { slug };
  });
