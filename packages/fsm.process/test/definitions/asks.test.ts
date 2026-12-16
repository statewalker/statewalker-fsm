import { describe, expect, it } from "vitest";
import { buildLibrary, validateLibrary } from "../../src/definitions/index.ts";
import { nodeBundler } from "../../src/node/index.ts";
import { type Files, validLibrary, withFile, withJson } from "./fixtures.ts";

const issuesOf = (files: Files, rule: string) =>
  validateLibrary(files)
    .issues.filter((i) => i.rule === rule && i.severity === "error")
    .map((i) => i.message);

const stateOf = (chart: any, key: string) => chart.states.find((s: any) => s.key === key);

/** The library with `asks` on Review's Draft state. */
const withAsks = (asks: unknown, files: Files = validLibrary()) =>
  withJson(files, "Review/process.fsm.json", (chart) => {
    stateOf(chart, "Draft").asks = asks;
  });

const draftOf = (files: Files) =>
  stateOf(validateLibrary(files).processes.get("Review")?.chart, "Draft");

describe("a state's asks (H1)", () => {
  it("accepts questions with a schema in the subset, and keeps it", () => {
    const schema = {
      type: "object",
      properties: {
        title: { type: "string", title: "Title", minLength: 1 },
        amount: { type: "number", minimum: 0 },
        count: { type: "integer", maximum: 9 },
        urgent: { type: "boolean" },
        when: { type: "string", format: "date" },
        size: { type: "string", enum: ["S", "M", "L"] },
      },
      required: ["title"],
    };
    const files = withAsks({
      details: { kind: "questions", message: "Describe it", schema, default: { title: "x" } },
    });
    expect(issuesOf(files, "H1")).toEqual([]);
    expect(draftOf(files).asks.details).toEqual({
      kind: "questions",
      message: "Describe it",
      schema,
      default: { title: "x" },
    });
  });

  it("gives an approval its schema: a decision and a comment", () => {
    const files = withAsks({ ok: { kind: "approval", message: "Approve?" } });
    expect(issuesOf(files, "H1")).toEqual([]);
    expect(draftOf(files).asks.ok.schema).toEqual({
      type: "object",
      properties: {
        decision: { type: "string", title: "Decision", enum: ["approve", "reject"] },
        comment: { type: "string", title: "Comment" },
      },
      required: ["decision"],
    });
  });

  it("gives a choice its schema from its options, with other when allowed", () => {
    const files = withAsks({
      pick: {
        kind: "choice",
        message: "Which one?",
        options: ["red", { value: "blue", label: "Blue" }],
        other: true,
      },
    });
    expect(issuesOf(files, "H1")).toEqual([]);
    const pick = draftOf(files).asks.pick;
    expect(pick.options).toEqual([
      { value: "red", label: "red" },
      { value: "blue", label: "Blue" },
    ]);
    expect(pick.schema).toEqual({
      type: "object",
      properties: {
        choice: { type: "string", title: "Choice", enum: ["red", "blue", "other"] },
        other: { type: "string", title: "Other" },
      },
      required: ["choice"],
    });
  });

  it("gives files their schema: a list of file references within the limits", () => {
    const files = withAsks({
      scans: {
        kind: "files",
        message: "Upload the scans",
        maxFiles: 3,
        maxSize: 1048576,
        accept: ["application/pdf", "image/*", ".txt"],
      },
    });
    expect(issuesOf(files, "H1")).toEqual([]);
    const scans = draftOf(files).asks.scans;
    expect(scans.files).toEqual({
      maxFiles: 3,
      maxSize: 1048576,
      accept: ["application/pdf", "image/*", ".txt"],
    });
    expect(scans.schema).toEqual({
      type: "object",
      properties: {
        files: {
          type: "array",
          title: "Files",
          minItems: 1,
          maxItems: 3,
          items: { type: "object" },
        },
      },
      required: ["files"],
    });
  });

  it("gives an edit-document the document's path and a text answer", () => {
    const files = withAsks({
      draft: { kind: "edit-document", message: "Edit the draft", path: "draft.md" },
    });
    expect(issuesOf(files, "H1")).toEqual([]);
    const draft = draftOf(files).asks.draft;
    expect(draft.document).toEqual({ path: "draft.md" });
    expect(draft.schema).toEqual({
      type: "object",
      properties: { text: { type: "string", title: "Document" } },
      required: ["text"],
    });
  });

  it.each([
    ["an unknown kind", { kind: "poll", message: "?" }, /kind/],
    ["files with maxFiles below 1", { kind: "files", message: "?", maxFiles: 0 }, /maxFiles/],
    [
      "files with a size that is not bytes",
      { kind: "files", message: "?", maxSize: 1.5 },
      /maxSize/,
    ],
    [
      "files with an accept that is not types",
      { kind: "files", message: "?", accept: ["pdf"] },
      /accept/,
    ],
    ["files with a schema", { kind: "files", message: "?", schema: {} }, /schema/],
    ["an edit-document without a path", { kind: "edit-document", message: "?" }, /path/],
    [
      "an edit-document out of its files",
      { kind: "edit-document", message: "?", path: "../x.md" },
      /path/,
    ],
    ["no message", { kind: "approval" }, /message/],
    ["questions without a schema", { kind: "questions", message: "?" }, /schema/],
    [
      "a nested object",
      {
        kind: "questions",
        message: "?",
        schema: { type: "object", properties: { a: { type: "object" } } },
      },
      /a: /,
    ],
    [
      "a number enum",
      {
        kind: "questions",
        message: "?",
        schema: { type: "object", properties: { a: { type: "number", enum: [1, 2] } } },
      },
      /enum/,
    ],
    [
      "an unknown keyword",
      {
        kind: "questions",
        message: "?",
        schema: { type: "object", properties: { a: { type: "string", pattern: "x" } } },
      },
      /pattern/,
    ],
    [
      "a required property it does not define",
      {
        kind: "questions",
        message: "?",
        schema: { type: "object", properties: {}, required: ["a"] },
      },
      /required/,
    ],
    [
      "a default that does not fit",
      {
        kind: "questions",
        message: "?",
        schema: { type: "object", properties: { a: { type: "number" } } },
        default: { a: "x" },
      },
      /default/,
    ],
    ["a choice without options", { kind: "choice", message: "?" }, /options/],
    [
      "a choice with an option named other and other allowed",
      { kind: "choice", message: "?", options: ["other"], other: true },
      /other/,
    ],
    [
      "an unknown answerer kind",
      { kind: "approval", message: "?", addressee: { kinds: ["robot"] } },
      /robot/,
    ],
    [
      "roles that are not strings",
      { kind: "approval", message: "?", addressee: { roles: [1] } },
      /roles/,
    ],
    [
      "actors named in the chart (ctx.form's to names them)",
      { kind: "approval", message: "?", addressee: { actors: [{ kind: "person", id: "bob" }] } },
      /actors/,
    ],
  ])("refuses %s", (_name, ask, message) => {
    const problems = issuesOf(withAsks({ a: ask }), "H1");
    expect(problems.length).toBeGreaterThan(0);
    expect(problems.join("\n")).toMatch(message);
  });

  it("refuses an id that is not a name", () => {
    expect(issuesOf(withAsks({ "a b": { kind: "approval", message: "?" } }), "H1")).toHaveLength(1);
  });

  it("refuses asks that are not an object", () => {
    expect(issuesOf(withAsks([]), "H1")).toHaveLength(1);
  });
});

const surface = [
  { id: "root", component: "Card", child: "body" },
  { id: "body", component: "Text", text: { "@path": "/message" } },
];

describe("hand-written surfaces (H2)", () => {
  const asked = () => withAsks({ ok: { kind: "approval", message: "Approve?" } });

  it("accepts surfaces/<State>.json mapping the state's asks to components", () => {
    const files = withFile(asked(), "Review/surfaces/Draft.json", JSON.stringify({ ok: surface }));
    expect(issuesOf(files, "H2")).toEqual([]);
  });

  it.each([
    ["a state that does not exist", "Other", { ok: surface }, /state/],
    ["an ask the state does not declare", "Draft", { nope: surface }, /nope/],
    ["components without a root", "Draft", { ok: [surface[1]] }, /root/],
    [
      "components that are not objects with an id and a component",
      "Draft",
      { ok: [1] },
      /component/,
    ],
  ])("refuses %s", (_name, state, content, message) => {
    const files = withFile(asked(), `Review/surfaces/${state}.json`, JSON.stringify(content));
    expect(issuesOf(files, "H2").join("\n")).toMatch(message);
  });

  it("refuses a file that does not parse", () => {
    const files = withFile(asked(), "Review/surfaces/Draft.json", "{");
    expect(issuesOf(files, "H2")).toHaveLength(1);
  });

  it("bundles them, and they count in the definition hash", async () => {
    const plain = await buildLibrary(asked(), { bundler: nodeBundler() });
    const files = withFile(asked(), "Review/surfaces/Draft.json", JSON.stringify({ ok: surface }));
    const built = await buildLibrary(files, { bundler: nodeBundler() });
    expect(built.valid).toBe(true);
    const review = built.bundles.find((b) => b.manifest.name === "Review");
    expect(review?.surfaces).toEqual({ Draft: { ok: surface } });
    const before = plain.bundles.find((b) => b.manifest.name === "Review");
    expect(review?.manifest.hash).not.toBe(before?.manifest.hash);
  });
});

describe("a bundle's surfaces in its stored form", () => {
  it("round-trips through bundleFiles and loadBundle", async () => {
    const { bundleFiles, loadBundle } = await import("../../src/definitions/index.ts");
    const files = withFile(
      withAsks({ ok: { kind: "approval", message: "Approve?" } }),
      "Review/surfaces/Draft.json",
      JSON.stringify({ ok: surface }),
    );
    const built = await buildLibrary(files, { bundler: nodeBundler() });
    const review = built.bundles.find((b) => b.manifest.name === "Review");
    if (!review) throw new Error("no bundle");
    const stored = bundleFiles(review);
    expect(Object.keys(stored)).toContain("surfaces/Draft.json");
    const loaded = await loadBundle(stored, { hash: review.manifest.hash });
    expect(loaded.surfaces).toEqual(review.surfaces);
  });
});
