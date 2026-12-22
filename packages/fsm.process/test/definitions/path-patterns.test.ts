// A declared file path may be a pattern (statewalker-fsm#428): `*` and `?` within one segment, `**`
// as a whole segment for any number of segments. One module owns the syntax and the matching.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import {
  declaredFileOf,
  isPathPattern,
  listMatching,
  matchesPathPattern,
  pathPatternProblem,
  patternFolder,
} from "../../src/definitions/path-patterns.ts";

describe("isPathPattern", () => {
  it("is true for a path with * or ?, false for a plain path", () => {
    expect(isPathPattern("issues/*.md")).toBe(true);
    expect(isPathPattern("docs/adr/**")).toBe(true);
    expect(isPathPattern("draft-?.md")).toBe(true);
    expect(isPathPattern("draft.md")).toBe(false);
    expect(isPathPattern("a/b/c.json")).toBe(false);
  });
});

describe("pathPatternProblem", () => {
  it("accepts plain paths and well-formed patterns", () => {
    for (const p of ["draft.md", "issues/*.md", "docs/adr/**", "a/**/b/*.md", "x/?.txt"]) {
      expect(pathPatternProblem(p)).toBeUndefined();
    }
  });
  it("keeps the instance-path rule (P5) for patterns", () => {
    expect(pathPatternProblem("/issues/*.md")).toContain('starts with "/"');
    expect(pathPatternProblem("../*.md")).toContain('".."');
    expect(pathPatternProblem("issues//*.md")).toContain("empty segment");
  });
  it("refuses ** inside a segment", () => {
    expect(pathPatternProblem("docs/a**/x")).toContain('"**"');
    expect(pathPatternProblem("docs/**.md")).toContain('"**"');
  });
  it("keeps [ ] { } literal: an existing path holding them stays valid and exact", () => {
    expect(pathPatternProblem("notes/[draft].md")).toBeUndefined();
    expect(pathPatternProblem("issues/{a,b}/*.md")).toBeUndefined();
    expect(isPathPattern("notes/[draft].md")).toBe(false);
    expect(matchesPathPattern("notes/[draft].md", "notes/[draft].md")).toBe(true);
    expect(matchesPathPattern("notes/[draft].md", "notes/d.md")).toBe(false);
    expect(matchesPathPattern("issues/{a,b}/*.md", "issues/{a,b}/1.md")).toBe(true);
    expect(matchesPathPattern("issues/{a,b}/*.md", "issues/a/1.md")).toBe(false);
  });
});

describe("matchesPathPattern", () => {
  it("* matches within one segment", () => {
    expect(matchesPathPattern("issues/*.md", "issues/12-a.md")).toBe(true);
    expect(matchesPathPattern("issues/*.md", "issues/x/12-a.md")).toBe(false);
    expect(matchesPathPattern("issues/*.md", "issues/12-a.txt")).toBe(false);
    expect(matchesPathPattern("issues/*.md", "other/12-a.md")).toBe(false);
  });
  it("? matches one character", () => {
    expect(matchesPathPattern("d-?.md", "d-1.md")).toBe(true);
    expect(matchesPathPattern("d-?.md", "d-12.md")).toBe(false);
  });
  it("** matches any number of segments", () => {
    expect(matchesPathPattern("docs/adr/**", "docs/adr/0001-x.md")).toBe(true);
    expect(matchesPathPattern("docs/adr/**", "docs/adr/a/b/c.md")).toBe(true);
    expect(matchesPathPattern("docs/adr/**", "docs/other.md")).toBe(false);
    expect(matchesPathPattern("a/**/c.md", "a/c.md")).toBe(true);
    expect(matchesPathPattern("a/**/c.md", "a/x/y/c.md")).toBe(true);
    expect(matchesPathPattern("a/**/c.md", "a/x/y/d.md")).toBe(false);
  });
  it("treats regex characters in a pattern literally", () => {
    expect(matchesPathPattern("a.b/*.md", "a.b/x.md")).toBe(true);
    expect(matchesPathPattern("a.b/*.md", "aXb/x.md")).toBe(false);
    expect(matchesPathPattern("a+(b)/*", "a+(b)/x")).toBe(true);
  });
  it("is plain equality for a plain path, ignoring a leading slash or ./", () => {
    expect(matchesPathPattern("draft.md", "draft.md")).toBe(true);
    expect(matchesPathPattern("draft.md", "/draft.md")).toBe(true);
    expect(matchesPathPattern("./draft.md", "draft.md")).toBe(true);
    expect(matchesPathPattern("draft.md", "drafts.md")).toBe(false);
  });
});

describe("patternFolder", () => {
  it("is the literal folder before the first wildcard segment", () => {
    expect(patternFolder("issues/*.md")).toBe("issues");
    expect(patternFolder("docs/adr/**")).toBe("docs/adr");
    expect(patternFolder("a/*/b/*.md")).toBe("a");
    expect(patternFolder("*.md")).toBe("");
  });
});

describe("declaredFileOf", () => {
  const specs = [{ path: "draft.md" }, { path: "issues/*.md", commit: "on-write" as const }];
  it("finds the entry that declares a path: exactly or by pattern", () => {
    expect(declaredFileOf(specs, "draft.md")?.path).toBe("draft.md");
    expect(declaredFileOf(specs, "issues/1-a.md")?.path).toBe("issues/*.md");
    expect(declaredFileOf(specs, "scratch.md")).toBeUndefined();
  });
});

describe("listMatching", () => {
  it("lists the files a pattern matches, sorted, from the folder before its wildcard", async () => {
    const files = new MemFilesApi();
    const put = (p: string) => files.write(`/data/${p}`, [new TextEncoder().encode("x")]);
    await put("issues/2-b.md");
    await put("issues/1-a.md");
    await put("issues/notes.txt");
    await put("issues/deep/3.md");
    await put("other.md");
    expect(await listMatching(files, "/data", "issues/*.md")).toEqual([
      "issues/1-a.md",
      "issues/2-b.md",
    ]);
    expect(await listMatching(files, "/data", "issues/**")).toEqual([
      "issues/1-a.md",
      "issues/2-b.md",
      "issues/deep/3.md",
      "issues/notes.txt",
    ]);
    expect(await listMatching(files, "/data", "none/*.md")).toEqual([]);
    expect(await listMatching(files, "/data", "*.md")).toEqual(["other.md"]);
  });
});
