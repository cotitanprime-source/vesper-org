import { Check, Loader2, Circle } from "lucide-react";

type State = "pending" | "active" | "done";

/** Live work plan shown while Vesper builds. Each step reflects real progress in the streamed reply. */
export function BuildProgress({ text, building }: { text: string; building: boolean }) {
  const isPlugin = /```[\w+#-]*:[^\n`]+\n/.test(text);
  const open = text.lastIndexOf("```");
  const codeLines = building ? text.slice(open).split("\n").length - 1 : 0;
  const files = (text.match(/```[\w+#-]*:([^\n`]+)\n/g) ?? []).length;

  const steps: { title: string; detail: string; state: State }[] = [
    { title: "Understand the request", detail: "Read what you asked for", state: "done" },
    {
      title: isPlugin ? "Plan plugin files" : "Plan the layout",
      detail: isPlugin ? "Package, commands and permissions" : "Structure and mobile layout",
      state: "done",
    },
    {
      title: isPlugin ? "Write plugin code" : "Write the code",
      detail: building
        ? isPlugin
          ? `File ${Math.max(files, 1)} · ${codeLines} lines`
          : `${codeLines} lines written`
        : "Finished",
      state: building ? "active" : "done",
    },
    {
      title: isPlugin ? "Prepare download" : "Prepare live preview",
      detail: isPlugin ? "Bundle files into a zip" : "Load it on the Preview screen",
      state: building ? "pending" : "done",
    },
  ];

  return (
    <div className="rounded-xl border bg-card p-3 text-sm" aria-live="polite">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-semibold tracking-widest text-primary">WORK PLAN</span>
        <span className="text-xs text-muted-foreground">{building ? "Live" : "Done"}</span>
      </div>
      <ol className="space-y-2">
        {steps.map((s) => (
          <li key={s.title} className="flex items-start gap-3">
            <span
              className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full ${
                s.state === "done"
                  ? "bg-primary/20 text-primary"
                  : s.state === "active"
                    ? "bg-accent text-accent-foreground"
                    : "bg-muted text-muted-foreground"
              }`}
            >
              {s.state === "done" ? <Check className="size-3.5" /> : s.state === "active" ? <Loader2 className="size-3.5 animate-spin" /> : <Circle className="size-3" />}
            </span>
            <div className="min-w-0">
              <div className={s.state === "pending" ? "text-muted-foreground" : "text-foreground"}>{s.title}</div>
              <div className="text-xs text-muted-foreground">{s.detail}</div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
