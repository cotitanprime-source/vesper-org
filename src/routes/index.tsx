import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import mark from "@/assets/vesper-mark.png";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Vesper AI — your evening-calm assistant" },
      { name: "description", content: "Chat with Vesper, a calm and sharp AI assistant. Your chats are saved to your account." },
      { property: "og:title", content: "Vesper AI — your evening-calm assistant" },
      { property: "og:description", content: "Chat with Vesper, a calm and sharp AI assistant. Your chats are saved to your account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
  }, []);

  return (
    <main className="bg-dusk flex min-h-screen flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2">
          <img src={mark} alt="" width={32} height={32} className="size-8" />
          <span className="font-display text-2xl">Vesper</span>
        </div>
        {signedIn ? (
          <Button asChild variant="secondary" size="sm">
            <Link to="/chat">Open chats</Link>
          </Button>
        ) : (
          <Button asChild variant="ghost" size="sm">
            <Link to="/auth">Sign in</Link>
          </Button>
        )}
      </header>

      <section className="mx-auto flex max-w-2xl flex-1 flex-col items-center justify-center px-6 pb-24 text-center">
        <img src={mark} alt="Vesper star" width={160} height={160} className="star-glow size-36 animate-in fade-in zoom-in-90 duration-700" />
        <h1 className="font-display mt-6 text-5xl leading-tight sm:text-7xl">
          Think out loud,<br />
          <em className="text-primary">after hours.</em>
        </h1>
        <p className="mt-5 max-w-md text-muted-foreground">
          Vesper is a calm, sharp AI assistant. Ask anything, keep separate chats, and pick up where you left off on any device.
        </p>
        <Button asChild size="lg" className="mt-8 rounded-full px-8">
          <Link to={signedIn ? "/chat" : "/auth"}>{signedIn ? "Continue chatting" : "Start chatting"}</Link>
        </Button>
      </section>
    </main>
  );
}
