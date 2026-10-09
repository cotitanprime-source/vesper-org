export type ProjectFile = { path: string; lang: string; content: string };
export type Project =
  | { kind: "web"; html: string }
  | { kind: "plugin"; files: ProjectFile[] };

const FENCE = /```([\w+#-]*)(?::([^\n`]+))?\n([\s\S]*?)```/g;

/** Finds the buildable project in an AI reply: a full HTML page, or a set of named plugin files. */
export function extractProject(text: string): Project | null {
  const files: ProjectFile[] = [];
  let html: string | null = null;
  for (const m of text.matchAll(FENCE)) {
    const lang = (m[1] ?? "").toLowerCase();
    const path = m[2]?.trim();
    const content = m[3] ?? "";
    if (path) files.push({ path, lang, content });
    else if (lang === "html" && /<html|<!doctype/i.test(content)) html = content;
  }
  if (files.length > 0 && files.some((f) => !f.path.endsWith(".html"))) return { kind: "plugin", files };
  const htmlFile = files.find((f) => f.path.endsWith(".html"));
  if (htmlFile) return { kind: "web", html: htmlFile.content };
  return html ? { kind: "web", html } : null;
}
