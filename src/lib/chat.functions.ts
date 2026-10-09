/* eslint-disable @typescript-eslint/no-explicit-any */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type ThreadSummary = { id: string; title: string; updated_at: string };
export type StoredMessage = { id: string; role: "user" | "assistant" | "system"; parts: any[] };

export const listThreads = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ThreadSummary[]> => {
    const { data, error } = await context.supabase
      .from("threads")
      .select("id, title, updated_at")
      .order("updated_at", { ascending: false });
    if (error) throw new Error("Could not load chats");
    return data ?? [];
  });

export const createThread = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("threads")
      .insert({ user_id: context.userId })
      .select("id")
      .single();
    if (error || !data) throw new Error("Could not create chat");
    return { id: data.id };
  });

export const getThreadMessages = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ threadId: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }): Promise<{ found: boolean; messages: StoredMessage[] }> => {
    const { data: thread } = await context.supabase
      .from("threads")
      .select("id")
      .eq("id", data.threadId)
      .maybeSingle();
    if (!thread) return { found: false, messages: [] };
    const { data: rows, error } = await context.supabase
      .from("messages")
      .select("message_id, role, parts")
      .eq("thread_id", data.threadId)
      .order("created_at", { ascending: true });
    if (error) throw new Error("Could not load messages");
    return {
      found: true,
      messages: (rows ?? []).map((r) => ({
        id: r.message_id,
        role: r.role as StoredMessage["role"],
        parts: (r.parts as unknown[]) ?? [],
      })),
    };
  });

export const deleteThread = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ threadId: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.from("threads").delete().eq("id", data.threadId);
    if (error) throw new Error("Could not delete chat");
    return { ok: true };
  });
