import { Blocks, Globe, AppWindow, ImageIcon } from "lucide-react";
import { useEffect, useState } from "react";

const CARDS = [
  { icon: Globe, title: "Website", desc: "Landing pages, portfolios, stores", prompt: "Build a beautiful landing page for my bakery" },
  { icon: AppWindow, title: "App / Game", desc: "Tools, dashboards, browser games", prompt: "Make a snake game" },
  { icon: Blocks, title: "Minecraft plugin", desc: "Spigot / Paper, Java 17", prompt: "Create a Minecraft plugin that gives a diamond on join" },
  { icon: ImageIcon, title: "Image", desc: "Logos, posters, wallpapers", prompt: "Create an image of a starry night over mountains" },
];

export function CreateCards({ onPick }: { onPick: (prompt: string) => void }) {
  return (
    <div className="mt-6 grid w-full max-w-xl grid-cols-1 gap-3 sm:grid-cols-2">
      {CARDS.map((c) => (
        <button
          key={c.title}
          type="button"
          onClick={() => onPick(c.prompt)}
          className="group relative overflow-hidden rounded-2xl border bg-card p-4 text-left transition-all hover:-translate-y-0.5 hover:border-primary hover:shadow-lg"
        >
          <span className="pointer-events-none absolute -right-8 -top-8 size-24 rounded-full bg-primary/10 blur-xl" />
          <c.icon className="mb-3 size-5 text-primary" />
          <b className="block text-sm text-foreground">{c.title}</b>
          <span className="mt-1 block text-xs text-muted-foreground">{c.desc}</span>
        </button>
      ))}
    </div>
  );
}

const STEPS = ["Understanding your idea", "Composing the scene", "Painting details", "Final touches"];

export function ImageStage() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 4000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="w-full max-w-md overflow-hidden rounded-2xl border bg-card shadow-lg">
      <div className="flex items-center gap-2 border-b px-3 py-2 text-xs text-muted-foreground">
        <span className="size-3 rounded-full bg-primary shadow-[0_0_12px_var(--color-primary)]" />
        Vesper is creating
        <strong className="ml-auto text-foreground">Image</strong>
      </div>
      <div className="relative aspect-[2/1] overflow-hidden bg-background">
        <div className="absolute -inset-1/3 animate-spin bg-[conic-gradient(from_180deg,transparent,var(--color-primary),transparent_40%)] opacity-20 [animation-duration:5s]" />
        <div className="absolute left-1/2 top-1/2 size-24 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,var(--color-foreground),var(--color-primary)_25%,transparent_65%)] opacity-70 blur-[1px]" />
      </div>
      <ul className="space-y-1 px-3 py-2">
        {STEPS.map((s, i) => (
          <li key={s} className={`flex items-center gap-2 text-xs ${i < step ? "text-muted-foreground" : i === step ? "text-foreground" : "text-muted-foreground/50"}`}>
            <span className={`grid size-4 place-items-center rounded-full border text-[9px] ${i < step ? "border-primary bg-primary text-primary-foreground" : ""}`}>{i < step ? "✓" : i + 1}</span>
            {s}
          </li>
        ))}
      </ul>
    </div>
  );
}

export const isImageRequest = (t: string) =>
  /\b(image|img|photo|picture|pic|logo|wallpaper|poster|drawing|draw|tasveer|tasvir)\b/i.test(t) &&
  !/\b(website|site|web\s?app|app|game|plugin|html|minecraft|page)\b/i.test(t);
