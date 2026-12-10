import { describe, expect, it } from "vitest";
import {
  BUNDLE_FORMAT,
  type Bundler,
  buildLibrary,
  bundleFiles,
  loadBundle,
  type ProcessBundle,
} from "../../src/definitions/index.ts";
import { nodeBundler } from "../../src/node/index.ts";
import { type Files, validLibrary, withFile, withJson } from "./fixtures.ts";

const bundler = nodeBundler();

async function build(files: Files): Promise<Map<string, ProcessBundle>> {
  const result = await buildLibrary(files, { bundler });
  expect(result.issues.filter((i) => i.severity === "error")).toEqual([]);
  return new Map(result.bundles.map((b) => [b.manifest.name, b]));
}

async function importModule(code: string): Promise<Record<string, any>> {
  return import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);
}

describe("buildLibrary", () => {
  it("builds one bundle per process: manifest, chart, prompts and one ES module", async () => {
    const bundles = await build(validLibrary());
    expect([...bundles.keys()].sort()).toEqual(["Check", "Review"]);
    const review = bundles.get("Review") as ProcessBundle;
    expect(review.manifest).toMatchObject({
      bundleFormat: BUNDLE_FORMAT,
      name: "Review",
      version: 1,
      description: "Review a document.",
    });
    // The closure is pinned at build: a parent names each child with its definition hash.
    expect(review.manifest.spawns).toEqual({ Check: bundles.get("Check")?.manifest.hash });
    expect(review.manifest.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(Object.keys(review.manifest.inputs)).toEqual([
      "handlers/actions/draft.ts",
      "lib/files.ts",
      "process.fsm.json",
      "process.json",
      "prompts/Draft.md",
      "prompts/_system.md",
      "triggers/review.ts",
    ]);
    expect(review.chart.key).toBe("Review");
    expect(review.prompts).toEqual({
      _system: "You review documents.\n",
      Draft: "Write the draft about {{doc}}.\n",
    });
    expect(review.module).not.toMatch(/\bimport\b/);
  });

  it("a child's change gives its parent a new hash", async () => {
    const before = await build(validLibrary());
    const after = await build(
      withFile(
        validLibrary(),
        "Check/triggers/run.ts",
        `${validLibrary()["Check/triggers/run.ts"]}// changed\n`,
      ),
    );
    expect(after.get("Check")?.manifest.hash).not.toBe(before.get("Check")?.manifest.hash);
    expect(after.get("Review")?.manifest.hash).not.toBe(before.get("Review")?.manifest.hash);
    expect(after.get("Review")?.manifest.spawns).toEqual({
      Check: after.get("Check")?.manifest.hash,
    });
  });

  it("the module exports the triggers, the handlers by layer and the scripted stand-ins", async () => {
    const files = withFile(
      validLibrary(),
      "Check/scripted/agents.ts",
      `export const Run = { outputs: {} };\n`,
    );
    const bundles = await build(files);
    const review = await importModule((bundles.get("Review") as ProcessBundle).module);
    expect(Object.keys(review.triggers).sort()).toEqual(["Checking", "Draft"]);
    expect(Object.keys(review.handlers)).toEqual(["actions"]);
    expect(typeof review.handlers.actions.Draft).toBe("function");
    expect(review.scripted).toEqual({});
    const check = await importModule((bundles.get("Check") as ProcessBundle).module);
    expect(check.scripted.Run).toEqual({ outputs: {} });
    expect(check.triggers.Run.watch).toEqual([]);
    expect(check.triggers.Run.observe({})).toBe("done");
    // A declaration made with the bundler-served helpers keeps its watch and its rule.
    const draft = review.triggers.Draft;
    expect(draft.watch).toEqual(["file:/draft.md"]);
    expect(draft.observe({ get: () => "# Draft\n" })).toBe("drafted");
    expect(draft.observe({ get: () => undefined })).toBeUndefined();
  });

  it("bundles JSON files of lib/ that the code imports", async () => {
    let files = withFile(validLibrary(), "Check/lib/data.json", `{ "event": "done" }\n`);
    files = withFile(
      files,
      "Check/triggers/run.ts",
      `import data from "../lib/data.json";\nexport const Run = { watch: [], observe: () => (data.event === "done" ? "done" : undefined) };\n`,
    );
    const bundles = await build(files);
    expect((bundles.get("Check") as ProcessBundle).manifest.inputs).toHaveProperty("lib/data.json");
  });

  it("builds nothing from an invalid library", async () => {
    const files = withFile(validLibrary(), "Check/triggers/run.ts", "export const x = 1;\n");
    const result = await buildLibrary(files, { bundler });
    expect(result.valid).toBe(false);
    expect(result.bundles).toEqual([]);
  });

  it("B4: reports what the bundler refuses", async () => {
    const failing: Bundler = async () => {
      throw Object.assign(new Error("syntax"), {
        problems: [{ file: "lib/files.ts", line: 2, message: "Unexpected }" }],
      });
    };
    const result = await buildLibrary(validLibrary(), { bundler: failing });
    expect(result.valid).toBe(false);
    expect(result.issues.filter((i) => i.rule === "B4").map((i) => i.path)).toEqual([
      ["Check/lib/files.ts:2"],
      ["Review/lib/files.ts:2"],
    ]);
  });

  it("the bundler refuses broken code", async () => {
    const files = withFile(validLibrary(), "Review/lib/files.ts", "export const = ;\n");
    const result = await buildLibrary(files, { bundler });
    expect(result.issues.map((i) => i.rule)).toContain("B4");
  });
});

describe("definition hash", () => {
  const hashes = async (files: Files) => {
    const bundles = await build(files);
    return Object.fromEntries([...bundles].map(([name, b]) => [name, b.manifest.hash]));
  };

  it("is the same for the same inputs", async () => {
    expect(await hashes(validLibrary())).toEqual(await hashes(validLibrary()));
  });

  it("changes when any input of the process changes, and only that process's", async () => {
    const base = await hashes(validLibrary());
    const changes: Array<[string, Files]> = [
      ["manifest", withJson(validLibrary(), "Review/process.json", (m) => (m.version = 2))],
      [
        "chart",
        withJson(validLibrary(), "Review/process.fsm.json", (c) => (c.description = "Other.")),
      ],
      ["prompt", withFile(validLibrary(), "Review/prompts/Draft.md", "Other.\n")],
      ["new prompt", withFile(validLibrary(), "Review/prompts/_style.md", "Style.\n")],
      [
        "trigger",
        withFile(
          validLibrary(),
          "Review/triggers/review.ts",
          `${validLibrary()["Review/triggers/review.ts"]}\n`,
        ),
      ],
      [
        "comment in lib",
        withFile(
          validLibrary(),
          "Review/lib/files.ts",
          `// a comment\n${validLibrary()["Review/lib/files.ts"]}`,
        ),
      ],
      [
        "handler",
        withFile(
          validLibrary(),
          "Review/handlers/actions/draft.ts",
          `export async function Draft(): Promise<void> {}\n`,
        ),
      ],
    ];
    for (const [what, files] of changes) {
      const changed = await hashes(files);
      expect(changed.Review, what).not.toBe(base.Review);
      expect(changed.Check, what).toBe(base.Check);
    }
  });

  it("does not change for files that are not part of the definition", async () => {
    const base = await hashes(validLibrary());
    let files = withFile(validLibrary(), "Review/examples/sample.md", "Changed.\n");
    files = withFile(files, "Review/README.md", "Notes.\n");
    files = withFile(files, "README.md", "Changed.\n");
    expect(await hashes(files)).toEqual(base);
  });

  it("does not depend on provenance", async () => {
    const a = await buildLibrary(validLibrary(), { bundler });
    const b = await buildLibrary(validLibrary(), {
      bundler,
      provenance: { repo: "x", commit: "c", tree: "t", path: "processes" },
    });
    expect(b.bundles[0].manifest.provenance).toEqual({
      repo: "x",
      commit: "c",
      tree: "t",
      path: "processes/Check",
    });
    expect(b.bundles.map((x) => x.manifest.hash)).toEqual(a.bundles.map((x) => x.manifest.hash));
  });
});

describe("loadBundle", () => {
  const built = async () => (await build(validLibrary())).get("Review") as ProcessBundle;

  it("loads a bundle back from its files", async () => {
    const bundle = await built();
    const files = bundleFiles(bundle);
    expect(Object.keys(files).sort()).toEqual([
      "process.fsm.json",
      "process.js",
      "process.json",
      "prompts/Draft.md",
      "prompts/_system.md",
    ]);
    const loaded = await loadBundle(files, { hash: bundle.manifest.hash });
    expect(loaded).toEqual(bundle);
  });

  it("refuses a chart that does not parse", async () => {
    const files = { ...bundleFiles(await built()), "process.fsm.json": "{" };
    await expect(loadBundle(files)).rejects.toMatchObject({ code: "chart" });
  });

  it("refuses a bundle whose content does not match its hash", async () => {
    const files = bundleFiles(await built());
    await expect(
      loadBundle({ ...files, "process.js": `${files["process.js"]}\n// changed` }),
    ).rejects.toMatchObject({ code: "hash" });
    await expect(loadBundle({ ...files, "prompts/Draft.md": "changed" })).rejects.toMatchObject({
      code: "hash",
    });
  });

  it("refuses a hash other than the one asked for", async () => {
    const files = bundleFiles(await built());
    await expect(loadBundle(files, { hash: "0".repeat(64) })).rejects.toMatchObject({
      code: "hash",
    });
  });

  it("refuses an unknown bundle format version", async () => {
    const files = bundleFiles(await built());
    const manifest = JSON.parse(files["process.json"]);
    manifest.bundleFormat = BUNDLE_FORMAT + 1;
    await expect(
      loadBundle({ ...files, "process.json": JSON.stringify(manifest) }),
    ).rejects.toMatchObject({ code: "format" });
  });

  it("checks nothing else: a bundle without a trigger still loads", async () => {
    const bundle = await built();
    const files = bundleFiles(bundle);
    const chart = JSON.parse(files["process.fsm.json"]);
    chart.states.push({ key: "Extra" });
    const { hash, ...rest } = { ...bundle.manifest };
    void hash;
    const { definitionHash } = await import("../../src/definitions/index.ts");
    const manifest = {
      ...rest,
      hash: await definitionHash({ ...bundle, chart, manifest: { ...rest, hash: "" } }),
    };
    const loaded = await loadBundle({
      ...files,
      "process.fsm.json": JSON.stringify(chart),
      "process.json": JSON.stringify(manifest),
    });
    expect(loaded.chart.states?.map((s) => s.key)).toContain("Extra");
  });
});
