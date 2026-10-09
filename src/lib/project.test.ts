import { describe, expect, it } from "vitest";
import { extractProject } from "./project";

describe("extractProject", () => {
  it("finds a full html page as a website", () => {
    const p = extractProject("Here:\n```html\n<!DOCTYPE html><html><body>Hi</body></html>\n```");
    expect(p).toEqual({ kind: "web", html: "<!DOCTYPE html><html><body>Hi</body></html>\n" });
  });
  it("treats named java/yml files as a Minecraft plugin", () => {
    const p = extractProject("```java:src/Main.java\nclass Main {}\n```\n```yaml:plugin.yml\nname: X\n```");
    expect(p?.kind).toBe("plugin");
    expect(p?.kind === "plugin" && p.files.map((f) => f.path)).toEqual(["src/Main.java", "plugin.yml"]);
  });
  it("returns null for plain chat", () => {
    expect(extractProject("Hello there")).toBeNull();
  });
});

import { stripCode } from "./project";
describe("stripCode", () => {
  it("hides finished code blocks", () => {
    expect(stripCode("Done!\n```html\n<html></html>\n```\nEnjoy")).toEqual({ text: "Done!\n\nEnjoy", hadCode: true, building: false });
  });
  it("hides a code block that is still being written", () => {
    expect(stripCode("Building\n```java:A.java\nclass A")).toEqual({ text: "Building", hadCode: true, building: true });
  });
});
