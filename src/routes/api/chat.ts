import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { convertToModelMessages, createUIMessageStream, createUIMessageStreamResponse, type UIMessage } from "ai";
import type { Database } from "@/integrations/supabase/types";

const SYSTEM = `You are Vesper, an AI builder. You chat helpfully and you build things.

When the user asks for a website, web app or browser game:
- Reply with one short sentence, then ONE complete self-contained file in a fenced block tagged \`\`\`html (start with <!DOCTYPE html>).
- Put all CSS in <style> and all JS in <script>. You may use CDN links (e.g. Tailwind CDN). Make it beautiful, responsive and mobile friendly.
- When asked to change it, always return the FULL updated file again.

When the user asks for a Minecraft plugin (Spigot/Paper, Java 17):
- Give every file in its own fenced block with the path after a colon, like \`\`\`java:src/main/java/com/example/myplugin/MyPlugin.java, \`\`\`yaml:src/main/resources/plugin.yml and \`\`\`xml:pom.xml.
- Always include pom.xml, plugin.yml and all Java classes, then a few lines on how to build it.

Otherwise answer clearly and concisely with markdown.

Speed matters: start writing right away, keep code compact (no long comments, no repeated boilerplate, no placeholder lorem text blocks), and keep explanations to 1-2 short sentences.`;

function json(status: number, error: string) {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function textOf(m: UIMessage) {
  return m.parts
    .map((p) => (p.type === "text" ? p.text : ""))
    .join(" ")
    .trim();
}

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const url = process.env["SUPABASE_URL"];
        const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
        const apiKey = process.env["LOVABLE_API_KEY"];
        if (!url || !key || !apiKey) return json(500, "Server is not configured.");

        const auth = request.headers.get("authorization") ?? "";
        const token = auth.replace(/^Bearer\s+/i, "");
        if (!token) return json(401, "Please sign in.");

        const supabase = createClient<Database>(url, key, {
          auth: { persistSession: false, autoRefreshToken: false },
          global: {
            fetch: (input, init) => {
              const h = new Headers(init?.headers);
              h.set("apikey", key);
              h.set("Authorization", `Bearer ${token}`);
              return fetch(input, { ...init, headers: h });
            },
          },
        });
        const { data: userData, error: userErr } = await supabase.auth.getUser(token);
        if (userErr || !userData.user) return json(401, "Please sign in.");
        const userId = userData.user.id;

        let body: { messages?: UIMessage[]; threadId?: string };
        try {
          body = await request.json();
        } catch {
          return json(400, "Invalid request.");
        }
        const messages = Array.isArray(body.messages) ? body.messages : [];
        const threadId = typeof body.threadId === "string" ? body.threadId : "";
        if (!threadId || messages.length === 0) return json(400, "Invalid request.");

        const { data: thread, error: tErr } = await supabase
          .from("threads")
          .select("id, title")
          .eq("id", threadId)
          .maybeSingle();
        if (tErr) return json(500, "Could not load this chat.");
        if (!thread) return json(404, "Chat not found.");

        const last = messages[messages.length - 1]!;
        if (last.role === "user") {
          const { error } = await supabase.from("messages").upsert(
            {
              thread_id: threadId,
              user_id: userId,
              message_id: last.id,
              role: "user",
              parts: last.parts as never,
            },
            { onConflict: "thread_id,message_id", ignoreDuplicates: true },
          );
          if (error) {
            console.error("save user message", error);
            return json(500, "Could not save your message.");
          }
          const patch: { updated_at: string; title?: string } = {
            updated_at: new Date().toISOString(),
          };
          if (thread.title === "New chat") {
            const t = textOf(last);
            if (t) patch.title = t.length > 60 ? `${t.slice(0, 57)}…` : t;
          }
          await supabase.from("threads").update(patch).eq("id", threadId);
        }

        if (last.role === "user") {
          const { data: left, error: cErr } = await supabase.rpc("use_credit");
          if (cErr) return json(500, "Could not check your credits.");
          if ((left ?? -1) < 0)
            return json(402, "Your 20 daily credits are used up. They refresh at midnight UTC (5:30 AM India time).");
        }

        const lastText = last.role === "user" ? textOf(last) : "";
        const wantsImage =
          /\b(image|img|photo|picture|pic|logo|wallpaper|poster|drawing|draw|tasveer|tasvir)\b/i.test(lastText) &&
          !/\b(website|site|web\s?app|app|game|plugin|html|minecraft|page)\b/i.test(lastText);

        if (wantsImage) {
          const saveAssistant = async (m: UIMessage) => {
            const { error } = await supabase.from("messages").upsert(
              { thread_id: threadId, user_id: userId, message_id: m.id, role: "assistant", parts: m.parts as never },
              { onConflict: "thread_id,message_id" },
            );
            if (error) console.error("save assistant message", error);
          };
          const stream = createUIMessageStream({
            originalMessages: messages,
            generateId: () => crypto.randomUUID(),
            execute: async ({ writer }) => {
              const res = await fetch("https://ai.gateway.lovable.dev/v1/images/generations", {
                method: "POST",
                headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", "X-Lovable-AIG-SDK": "fetch" },
                body: JSON.stringify({ model: "openai/gpt-image-2.5-sunburst", prompt: lastText, n: 1, size: "1024x1024" }),
              });
              if (!res.ok) {
                if (res.status === 402) throw new Error("402");
                if (res.status === 429) throw new Error("429");
                throw new Error(`image ${res.status}`);
              }
              const j = (await res.json()) as { data?: { b64_json?: string; url?: string }[] };
              const d = j.data?.[0];
              const img = d?.b64_json ? `data:image/png;base64,${d.b64_json}` : d?.url;
              if (!img) throw new Error("no image");
              const mediaType = "image/png";
              const id = crypto.randomUUID();
              writer.write({ type: "text-start", id });
              writer.write({ type: "text-delta", id, delta: "Here's your image." });
              writer.write({ type: "text-end", id });
              writer.write({ type: "file", url: img, mediaType });
            },
            onError: (err) => {
              const msg = String((err as { message?: string })?.message ?? "");
              if (msg.includes("402")) return "AI credits are used up. Please add credits to keep chatting.";
              if (msg.includes("429")) return "Too many requests right now. Please wait a moment and try again.";
              return "Vesper couldn't create that image. Please try again.";
            },
            onFinish: async ({ responseMessage }) => {
              if (responseMessage?.parts.some((p) => p.type === "file")) await saveAssistant(responseMessage);
            },
          });
          return createUIMessageStreamResponse({ stream });
        }

        const { createResponsesCall } = await import("@/lib/ai/responses.server");
        const { withLovableAiGatewayRunIdHeader } = await import("@/lib/ai/run-id.server");
        const { result, runIdFetch } = createResponsesCall(
          request,
          { baseURL: "https://ai.gateway.lovable.dev/v1", apiKey, model: "openai/gpt-6-astra" },
          // Only send recent turns: shorter input = faster replies. Older full-file code is replaced by newer versions anyway.
          await convertToModelMessages(messages.slice(-8)),
          SYSTEM,
        );

        const response = result.toUIMessageStreamResponse({
          originalMessages: messages,
          sendReasoning: true,
          generateMessageId: () => crypto.randomUUID(),
          onError: (err) => {
            console.error("chat stream error", err);
            const e = err as { message?: string; statusCode?: number };
            const msg = `${e?.statusCode ?? ""} ${e?.message ?? ""}`;
            if (msg.includes("402") || /credits/i.test(msg)) return "AI credits are used up. Please add credits to keep chatting.";
            if (msg.includes("429")) return "Too many requests right now. Please wait a moment and try again.";
            return "Vesper couldn't answer just now. Please try again.";
          },
          onFinish: async ({ responseMessage }) => {
            if (!responseMessage || responseMessage.parts.length === 0) return;
            const { error } = await supabase.from("messages").upsert(
              {
                thread_id: threadId,
                user_id: userId,
                message_id: responseMessage.id,
                role: "assistant",
                parts: responseMessage.parts as never,
              },
              { onConflict: "thread_id,message_id" },
            );
            if (error) console.error("save assistant message", error);
          },
        });
        return withLovableAiGatewayRunIdHeader(response, runIdFetch);
      },
    },
  },
});
