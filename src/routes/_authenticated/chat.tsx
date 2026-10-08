import { createFileRoute, Link, Outlet, useNavigate, useParams } from "@tanstack/react-router";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { LogOut, Menu, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { createThread, deleteThread, listThreads } from "@/lib/chat.functions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import mark from "@/assets/vesper-mark.png";

export const threadsQuery = queryOptions({ queryKey: ["threads"], queryFn: () => listThreads() });

export const Route = createFileRoute("/_authenticated/chat")({
  head: () => ({
    meta: [
      { title: "Chats — Vesper AI" },
      { name: "description", content: "Your conversations with Vesper." },
      { property: "og:title", content: "Chats — Vesper AI" },
      { property: "og:description", content: "Your conversations with Vesper." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ChatLayout,
});

function ChatLayout() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const params = useParams({ strict: false }) as { threadId?: string };
  const { data: threads = [] } = useQuery(threadsQuery);
  const create = useServerFn(createThread);
  const remove = useServerFn(deleteThread);
  const [open, setOpen] = useState(false);

  async function newChat() {
    try {
      const { id } = await create();
      await qc.invalidateQueries({ queryKey: ["threads"] });
      setOpen(false);
      navigate({ to: "/chat/$threadId", params: { threadId: id } });
    } catch {
      toast.error("Could not start a new chat.");
    }
  }

  async function del(id: string) {
    try {
      await remove({ data: { threadId: id } });
      await qc.invalidateQueries({ queryKey: ["threads"] });
      if (params.threadId === id) navigate({ to: "/chat" });
    } catch {
      toast.error("Could not delete that chat.");
    }
  }

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-transform md:static md:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex items-center justify-between px-4 py-4">
          <Link to="/" className="flex items-center gap-2">
            <img src={mark} alt="" width={28} height={28} className="size-7" />
            <span className="font-display text-xl">Vesper</span>
          </Link>
          <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setOpen(false)} aria-label="Close menu">
            <X />
          </Button>
        </div>
        <div className="px-3">
          <Button onClick={newChat} className="w-full justify-start gap-2">
            <Plus /> New chat
          </Button>
        </div>
        <nav className="mt-4 flex-1 space-y-0.5 overflow-y-auto px-2">
          {threads.length === 0 && <p className="px-3 py-2 text-sm text-muted-foreground">No chats yet.</p>}
          {threads.map((t) => (
            <div
              key={t.id}
              className={cn(
                "group flex items-center rounded-lg text-sm hover:bg-sidebar-accent",
                params.threadId === t.id && "bg-sidebar-accent text-sidebar-accent-foreground",
              )}
            >
              <Link
                to="/chat/$threadId"
                params={{ threadId: t.id }}
                onClick={() => setOpen(false)}
                className="min-w-0 flex-1 truncate px-3 py-2"
              >
                {t.title}
              </Link>
              <button
                type="button"
                onClick={() => del(t.id)}
                aria-label="Delete chat"
                className="mr-1 rounded p-1.5 text-muted-foreground opacity-100 hover:text-destructive md:opacity-0 md:group-hover:opacity-100"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          ))}
        </nav>
        <div className="border-t border-sidebar-border p-3">
          <Button variant="ghost" className="w-full justify-start gap-2 text-muted-foreground" onClick={signOut}>
            <LogOut /> Sign out
          </Button>
        </div>
      </aside>
      {open && <div className="fixed inset-0 z-30 bg-background/60 md:hidden" onClick={() => setOpen(false)} />}

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-2 border-b px-3 py-2 md:hidden">
          <Button variant="ghost" size="icon" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu />
          </Button>
          <span className="font-display text-lg">Vesper</span>
        </div>
        <Outlet />
      </div>
    </div>
  );
}
