import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useEffect, useMemo, useRef, useState } from "react";
import { extractProject, stripCode } from "@/lib/project";
import { ProjectPanel } from "@/components/ProjectPanel";
import { BuildProgress } from "@/components/BuildProgress";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { getThreadMessages } from "@/lib/chat.functions";
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import { Reasoning, ReasoningContent, ReasoningTrigger } from "@/components/ai-elements/reasoning";
import {
  PromptInput,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputActionMenu,
  PromptInputActionMenuTrigger,
  PromptInputActionMenuContent,
  PromptInputActionMenuItem,
  PromptInputActionAddAttachments,
  usePromptInputAttachments,
  type PromptInputMessage,
} from "@/components/ai-elements/prompt-input";
import { Blocks, Globe, AppWindow, X, FileText } from "lucide-react";

type Mode = "plugin" | "website" | "app" | null;
const MODES = {
  plugin: { label: "Minecraft plugin", icon: Blocks, prefix: "Create a Minecraft plugin: " },
  website: { label: "Website", icon: Globe, prefix: "Build a website: " },
  app: { label: "App", icon: AppWindow, prefix: "Build a web app: " },
} as const;

function AttachmentChips() {
  const a = usePromptInputAttachments();
  if (a.files.length === 0) return null;
  return (
    <div className="flex w-full flex-wrap gap-2 px-3 pt-3">
      {a.files.map((f) => (
        <div key={f.id} className="relative">
          {f.mediaType?.startsWith("image/") ? (
            <img src={f.url} alt={f.filename ?? ""} className="size-14 rounded-lg border object-cover" />
          ) : (
            <div className="flex h-14 max-w-40 items-center gap-1 rounded-lg border px-2 text-xs"><FileText className="size-4 shrink-0" /><span className="truncate">{f.filename}</span></div>
          )}
          <button type="button" onClick={() => a.remove(f.id)} aria-label="Remove file" className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-secondary text-secondary-foreground">
            <X className="size-3" />
          </button>
        </div>
      ))}
    </div>
  );
}
import { Shimmer } from "@/components/ai-elements/shimmer";
import mark from "@/assets/vesper-mark.png";

const messagesQuery = (threadId: string) =>
  queryOptions({
    queryKey: ["messages", threadId],
    queryFn: () => getThreadMessages({ data: { threadId } }),
    staleTime: Infinity,
  });

export const Route = createFileRoute("/_authenticated/chat/$threadId")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(messagesQuery(params.threadId)),
  component: ThreadPage,
  errorComponent: () => (
    <div className="flex flex-1 items-center justify-center p-6 text-center text-muted-foreground">
      This chat couldn't be loaded. <Link to="/chat" className="ml-1 text-primary underline">Back to chats</Link>
    </div>
  ),
  notFoundComponent: () => <div className="p-6 text-muted-foreground">Chat not found.</div>,
});

function ThreadPage() {
  const { threadId } = Route.useParams();
  return <ChatWindow key={threadId} threadId={threadId} />;
}

import { CreateCards, ImageStage, isImageRequest } from "@/components/PremiumCreate";

function ChatWindow({ threadId }: { threadId: string }) {
  const qc = useQueryClient();
  const { data } = useSuspenseQuery(messagesQuery(threadId));
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        body: { threadId },
        headers: async (): Promise<Record<string, string>> => {
          const { data: s } = await supabase.auth.getSession();
          return s.session ? { Authorization: `Bearer ${s.session.access_token}` } : {};
        },
      }),
    [threadId],
  );

  const { messages, sendMessage, status, stop } = useChat({
    id: threadId,
    messages: data.messages as UIMessage[],
    transport,
    onError: (err) => {
      let msg = err.message;
      try {
        msg = JSON.parse(err.message).error ?? msg;
      } catch {
        /* plain text */
      }
      toast.error(msg || "Something went wrong.");
    },
    onFinish: ({ messages: all }) => {
      qc.setQueryData(messagesQuery(threadId).queryKey, { found: true, messages: all as never });
      qc.invalidateQueries({ queryKey: ["threads"] });
    },
  });

  const busy = status === "submitted" || status === "streaming";
  const [view, setView] = useState<"chat" | "preview">("chat");
  const [mode, setMode] = useState<Mode>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);

  const projects = useMemo(() => {
    const out: { id: string; project: NonNullable<ReturnType<typeof extractProject>>; title: string }[] = [];
    messages.forEach((m, i) => {
      if (m.role !== "assistant") return;
      const text = m.parts.map((p) => (p.type === "text" ? p.text : "")).join("\n");
      const found = extractProject(text);
      if (!found) return;
      const prev = messages[i - 1];
      const t = prev ? prev.parts.map((p) => (p.type === "text" ? p.text : "")).join(" ").slice(0, 80) : "";
      out.push({ id: m.id, project: found, title: t });
    });
    return out;
  }, [messages]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const latest = projects[projects.length - 1];
  const current = projects.find((p) => p.id === selectedId) ?? latest;
  const project = current?.project ?? null;
  const title = current?.title ?? "";

  const lastIdRef = useRef<string | undefined>(latest?.id);
  useEffect(() => {
    if (busy) return;
    if (latest && latest.id !== lastIdRef.current) {
      setSelectedId(latest.id);
      setView("preview");
    }
    lastIdRef.current = latest?.id;
  }, [busy, latest]);

  useEffect(() => {
    if (!busy) textareaRef.current?.focus();
  }, [busy]);

  if (!data.found) {
    return (
      <div className="flex flex-1 items-center justify-center text-muted-foreground">
        Chat not found. <Link to="/chat" className="ml-1 text-primary underline">Back to chats</Link>
      </div>
    );
  }

  function submit(msg: PromptInputMessage) {
    const raw = msg.text?.trim() ?? "";
    const files = msg.files ?? [];
    if ((!raw && files.length === 0) || busy) return;
    const text = (mode ? MODES[mode].prefix : "") + (raw || "Look at the attached file.");
    sendMessage(files.length ? { text, files } : { text });
    setMode(null);
  }

  const lastIsUser = messages[messages.length - 1]?.role === "user";

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex justify-center gap-1 border-b p-1.5">
        {(["chat", "preview"] as const).map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => setView(v)}
            className={`rounded-full px-4 py-1 text-sm capitalize transition-colors ${view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            {v}
          </button>
        ))}
      </div>
      <div
        className="relative min-h-0 flex-1 overflow-hidden"
        onTouchStart={(e) => {
          const t = e.touches[0];
          if (t) touch.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchEnd={(e) => {
          const s = touch.current;
          const t = e.changedTouches[0];
          touch.current = null;
          if (!s || !t) return;
          const dx = t.clientX - s.x;
          if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(t.clientY - s.y) * 1.5) setView(dx < 0 ? "preview" : "chat");
        }}
      >
        <div
          className="flex h-full w-[200%] transition-transform duration-300"
          style={{ transform: view === "preview" ? "translateX(-50%)" : "translateX(0)" }}
        >
          <div className="flex h-full w-1/2 min-w-0 flex-col">
      <Conversation className="min-h-0 flex-1">
        <ConversationContent className="mx-auto w-full max-w-3xl px-4 py-8">
          {messages.length === 0 ? (
            <ConversationEmptyState>
              <img src={mark} alt="" width={96} height={96} className="star-glow size-20" />
              <h2 className="font-display mt-4 text-4xl text-foreground">What's on your mind?</h2>
              <CreateCards onPick={(s) => sendMessage({ text: s })} />
            </ConversationEmptyState>
          ) : (
            messages.map((m) => (
              <Message key={m.id} from={m.role}>
                <MessageContent
                  className={
                    m.role === "user"
                      ? "group-[.is-user]:bg-primary group-[.is-user]:text-primary-foreground"
                      : "bg-transparent px-0"
                  }
                >
                  {m.parts.map((p, i) => {
                    if (p.type === "text")
                      return m.role === "assistant" ? (
                        <AssistantText key={i} text={p.text} onOpen={() => { setSelectedId(m.id); setView("preview"); }} />
                      ) : (
                        <p key={i} className="whitespace-pre-wrap">{p.text}</p>
                      );
                    if (p.type === "file" && p.mediaType.startsWith("image/"))
                      return (
                        <a key={i} href={p.url} target="_blank" rel="noreferrer" download="vesper-image.png" className="block">
                          <img src={p.url} alt="Generated image" className="mt-2 w-56 max-w-full rounded-xl border object-cover" loading="lazy" />
                        </a>
                      );
                    if (p.type === "reasoning" && p.text)
                      return (
                        <Reasoning key={i} isStreaming={status === "streaming" && i === m.parts.length - 1}>
                          <ReasoningTrigger />
                          <ReasoningContent>{p.text}</ReasoningContent>
                        </Reasoning>
                      );
                    return null;
                  })}
                </MessageContent>
              </Message>
            ))
          )}
          {busy && lastIsUser && (
            isImageRequest(messages[messages.length - 1]!.parts.map((p) => (p.type === "text" ? p.text : "")).join(" ")) ? (
              <ImageStage />
            ) : (
              <div className="text-sm text-muted-foreground">
                <Shimmer>Working on it…</Shimmer>
              </div>
            )
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className="mx-auto w-full max-w-3xl px-4 pb-4">
        <PromptInput
          onSubmit={submit}
          className="rounded-2xl bg-card"
          accept="image/*"
          multiple
          maxFiles={5}
          maxFileSize={8 * 1024 * 1024}
          onError={(e) => toast.error(e.message)}
        >
          <AttachmentChips />
          <PromptInputTextarea
            ref={textareaRef}
            autoFocus
            placeholder={mode ? `Describe your ${MODES[mode].label.toLowerCase()}…` : "Message Vesper…"}
          />
          <PromptInputFooter className="justify-between">
            <div className="flex items-center gap-1">
              <PromptInputActionMenu>
                <PromptInputActionMenuTrigger aria-label="More options" />
                <PromptInputActionMenuContent>
                  <PromptInputActionAddAttachments label="Upload files" />
                  {(Object.keys(MODES) as (keyof typeof MODES)[]).map((k) => {
                    const M = MODES[k];
                    return (
                      <PromptInputActionMenuItem key={k} onSelect={() => { setMode(k); textareaRef.current?.focus(); }}>
                        <M.icon className="mr-2 size-4" /> {M.label}
                      </PromptInputActionMenuItem>
                    );
                  })}
                </PromptInputActionMenuContent>
              </PromptInputActionMenu>
              {mode && (
                <button type="button" onClick={() => setMode(null)} className="flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-1 text-xs text-primary">
                  {MODES[mode].label} <X className="size-3" />
                </button>
              )}
            </div>
            <PromptInputSubmit status={status} onStop={stop} />
          </PromptInputFooter>
        </PromptInput>
        <p className="mt-2 text-center text-xs text-muted-foreground">
          <CreditsLeft refresh={status} /> · Swipe left to see your project.
        </p>
      </div>
          </div>
          <div className="flex h-full w-1/2 min-w-0 flex-col">
            {projects.length > 1 && (
              <div className="flex gap-1.5 overflow-x-auto border-b px-2 py-1.5">
                {projects.map((p, n) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedId(p.id)}
                    className={`max-w-48 shrink-0 truncate rounded-full border px-3 py-1 text-xs ${p.id === current?.id ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground"}`}
                  >
                    {n + 1}. {p.title || "Project"}
                  </button>
                ))}
              </div>
            )}
            <div className="min-h-0 flex-1">
              <ProjectPanel key={current?.id ?? "none"} project={project} threadId={threadId} title={title} onChat={() => setView("chat")} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CreditsLeft({ refresh }: { refresh: string }) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const day = new Date().toISOString().slice(0, 10);
    supabase
      .from("credit_usage")
      .select("used")
      .eq("day", day)
      .maybeSingle()
      .then(({ data }) => setLeft(20 - (data?.used ?? 0)));
  }, [refresh]);
  if (left === null) return null;
  return <span>{Math.max(0, left)}/20 credits today</span>;
}

function AssistantText({ text, onOpen }: { text: string; onOpen: () => void }) {
  const { text: clean, hadCode, building } = stripCode(text);
  return (
    <div className="space-y-3">
      {clean && <MessageResponse>{clean}</MessageResponse>}
      {hadCode &&
        (building ? (
          <BuildProgress text={text} building />
        ) : (
          <button
            type="button"
            onClick={onOpen}
            className="w-full rounded-xl border bg-card px-4 py-3 text-left text-sm transition-colors hover:border-primary"
          >
            ✓ Project ready — <span className="text-primary">open preview</span>
          </button>
        ))}
    </div>
  );
}
