import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { useServerFn } from "@tanstack/react-start";
import { Download, Globe, MessageSquare, Copy, FileCode } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getPublishedSlug, publishSite } from "@/lib/sites.functions";
import type { Project } from "@/lib/project";

export function ProjectPanel({
  project,
  threadId,
  title,
  onChat,
}: {
  project: Project | null;
  threadId: string;
  title: string;
  onChat: () => void;
}) {
  const publish = useServerFn(publishSite);
  const [busy, setBusy] = useState(false);
  const getSlug = useServerFn(getPublishedSlug);
  const [link, setLink] = useState<string | null>(null);
  const [name, setName] = useState("");

  useEffect(() => {
    getSlug({ data: { threadId } })
      .then(({ slug }) => {
        if (slug) {
          setName(slug);
          setLink(`${window.location.origin}/site/${slug}`);
        }
      })
      .catch(() => {});
  }, [threadId, getSlug]);

  const cleanName = name.toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").slice(0, 40);
  const nameOk = cleanName === "" || /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/.test(cleanName);

  async function doPublish() {
    if (project?.kind !== "web") return;
    setBusy(true);
    try {
      if (!nameOk) {
        toast.error("Name must be 3–40 letters, numbers or dashes.");
        return;
      }
      const res = await publish({ data: { threadId, title, html: project.html, ...(cleanName ? { slug: cleanName } : {}) } });
      if (res.taken || !res.slug) {
        toast.error("That name is already taken. Try another.");
        return;
      }
      const slug = res.slug;
      setName(slug);
      const url = `${window.location.origin}/site/${slug}`;
      setLink(url);
      await navigator.clipboard?.writeText(url).catch(() => {});
      toast.success("Published! Link copied.");
    } catch {
      toast.error("Could not publish. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function download() {
    if (project?.kind !== "plugin") return;
    const JSZip = (await import("jszip")).default;
    const zip = new JSZip();
    project.files.forEach((f) => zip.file(f.path, f.content));
    const blob = await zip.generateAsync({ type: "blob" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "minecraft-plugin.zip";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <div className="min-h-0 flex-1">
        {!project && (
          <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-muted-foreground">
            <Globe className="size-10" />
            <p>No project yet. Ask Vesper to build a website, game or Minecraft plugin.</p>
          </div>
        )}
        {project?.kind === "web" && (
          <iframe
            title="Project preview"
            srcDoc={project.html}
            sandbox="allow-scripts allow-forms allow-modals allow-popups"
            className="size-full border-0 bg-card"
          />
        )}
        {project?.kind === "plugin" && (
          <div className="h-full space-y-4 overflow-y-auto p-4">
            <p className="text-sm text-muted-foreground">
              Minecraft plugins can't run in the browser. Download the files and build them with Maven, then put the jar in your server's plugins folder.
            </p>
            {project.files.map((f) => (
              <div key={f.path} className="rounded-xl border bg-card">
                <div className="flex items-center gap-2 border-b px-3 py-2 text-sm">
                  <FileCode className="size-4" /> {f.path}
                </div>
                <pre className="max-h-80 overflow-auto p-3 text-xs"><code>{f.content}</code></pre>
              </div>
            ))}
          </div>
        )}
      </div>
      {project?.kind === "web" && (
        <div className="space-y-1 border-t px-3 py-2">
          <div className="flex items-center rounded-md border bg-card text-sm">
            <span className="pl-3 text-muted-foreground">/site/</span>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="your-site-name"
              aria-label="Site link name"
              className="border-0 bg-transparent px-1 shadow-none focus-visible:ring-0"
            />
          </div>
          {!nameOk && <p className="text-xs text-destructive">3–40 letters, numbers or dashes.</p>}
          {link && (
            <div className="flex items-center gap-2 text-xs">
              <a href={link} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate text-primary underline">{link}</a>
              <Button size="sm" variant="ghost" onClick={() => navigator.clipboard?.writeText(link)} aria-label="Copy link"><Copy /></Button>
            </div>
          )}
        </div>
      )}
      <div className="grid grid-cols-2 gap-2 border-t p-3">
        {project?.kind === "plugin" ? (
          <Button onClick={download} className="gap-2"><Download /> Download</Button>
        ) : (
          <Button onClick={doPublish} disabled={project?.kind !== "web" || busy} className="gap-2">
            <Globe /> {busy ? "Publishing…" : link ? "Update" : "Publish"}
          </Button>
        )}
        <Button variant="secondary" onClick={onChat} className="gap-2"><MessageSquare /> Chat</Button>
      </div>
    </div>
  );
}
