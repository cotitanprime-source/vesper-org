import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useEffect, useMemo, useRef } from "react";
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
  type PromptInputMessage,
} from "@/components/ai-elements/prompt-input";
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

const SUGGESTIONS = ["Plan a quiet weekend in the mountains", "Explain black holes simply", "Help me write a polite follow-up email"];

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
    const text = msg.text?.trim();
    if (!text || busy) return;
    sendMessage({ text });
  }

  const lastIsUser = messages[messages.length - 1]?.role === "user";

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Conversation className="min-h-0 flex-1">
        <ConversationContent className="mx-auto w-full max-w-3xl px-4 py-8">
          {messages.length === 0 ? (
            <ConversationEmptyState>
              <img src={mark} alt="" width={96} height={96} className="star-glow size-20" />
              <h2 className="font-display mt-4 text-4xl text-foreground">What's on your mind?</h2>
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => sendMessage({ text: s })}
                    className="rounded-full border px-4 py-2 text-sm text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
                  >
                    {s}
                  </button>
                ))}
              </div>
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
                        <MessageResponse key={i}>{p.text}</MessageResponse>
                      ) : (
                        <p key={i} className="whitespace-pre-wrap">{p.text}</p>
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
            <div className="text-sm text-muted-foreground">
              <Shimmer>Thinking…</Shimmer>
            </div>
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className="mx-auto w-full max-w-3xl px-4 pb-4">
        <PromptInput onSubmit={submit} className="rounded-2xl bg-card">
          <PromptInputTextarea ref={textareaRef} autoFocus placeholder="Message Vesper…" />
          <PromptInputFooter className="justify-end">
            <PromptInputSubmit status={status} onStop={stop} />
          </PromptInputFooter>
        </PromptInput>
        <p className="mt-2 text-center text-xs text-muted-foreground">Vesper can make mistakes. Check important info.</p>
      </div>
    </div>
  );
}
