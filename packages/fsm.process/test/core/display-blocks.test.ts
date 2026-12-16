// Display blocks: markdown, progress, file and citation. A file block names a file of the run; the
// engine fills in its file reference when it publishes the block.
import { describe, expect, it } from "vitest";
import type { AccessPolicy, Engine, EngineEvents } from "../../src/core/index.ts";
import { engineFor, library, until, user } from "../helpers.ts";

const everyone: AccessPolicy = { can: () => true, hasRole: () => false };
const sha256 = async (text: string) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)))]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

const work = {
  key: "Work",
  events: { done: "Done." },
  outputs: { variables: [{ name: "w", required: false }] },
};

function showLibrary(body: string) {
  return library(
    [work],
    [
      ["", "*", "Work"],
      ["Work", "done", ""],
    ],
    {
      "handlers/main/work.ts": `export async function Work(ctx: any) {\n${body}\n  ctx.action("finish");\n}\n`,
      "triggers/work.ts": `export const Work = { watch: ["form:actions"], observe: (d: any) => (d.get("form:actions")?.actions?.finish?.run ? "done" : undefined) };\n`,
    },
  );
}

const shown = (engine: Engine) => {
  const records: EngineEvents["state.data"][] = [];
  engine.bus.on("state.data", (e) => {
    if (e.change === "shown") records.push(e);
  });
  return records;
};

describe("display blocks", () => {
  it("shows progress and citations as given", async () => {
    const { engine, hash } = await engineFor(
      showLibrary(`  ctx.show("status", [
    { kind: "progress", value: 0.5, label: "Halfway" },
    { kind: "progress" },
    { kind: "citation", title: "The policy", quote: "Expenses over 100 need approval.", url: "https://example.com/policy" },
    { kind: "citation", title: "Our notes", url: "run:root/data/notes.md" },
  ]);`),
      { policy: everyone },
    );
    await engine.start({ process: hash, actor: user, runId: "r1" });
    const data = engine.data("r1");
    await until(() => !!data?.list().some((i) => i.record.key === "status"));
    const status = data?.list().find((i) => i.record.key === "status")?.record;
    expect(status).toMatchObject({
      blocks: [
        { kind: "progress", value: 0.5, label: "Halfway" },
        { kind: "progress" },
        {
          kind: "citation",
          title: "The policy",
          quote: "Expenses over 100 need approval.",
          url: "https://example.com/policy",
        },
        { kind: "citation", title: "Our notes", url: "run:root/data/notes.md" },
      ],
    });
  });

  it("fills in a file block's reference from the instance's file", async () => {
    const { engine, hash } = await engineFor(
      showLibrary(`  await ctx.files.write("out/report.md", "# Report\\n");
  ctx.show("result", [{ kind: "markdown", text: "Here it is:" }, { kind: "file", path: "out/report.md", label: "The report" }]);`),
      { policy: everyone },
    );
    const records = shown(engine);
    await engine.start({ process: hash, actor: user, runId: "r1" });
    await until(() => records.some((r) => r.record.key === "result"));
    const record = records.find((r) => r.record.key === "result")?.record;
    expect(record).toMatchObject({
      blocks: [
        { kind: "markdown", text: "Here it is:" },
        {
          kind: "file",
          path: "out/report.md",
          label: "The report",
          file: {
            uri: "run:root/data/out/report.md",
            name: "report.md",
            size: 9,
            type: "text/markdown",
            hash: await sha256("# Report\n"),
          },
        },
      ],
    });
  });

  it.each([
    ["an unknown kind", `{ kind: "chart" }`],
    ["progress out of range", `{ kind: "progress", value: 2 }`],
    ["a citation without a title", `{ kind: "citation", quote: "x" }`],
    [
      "a citation linking out by another scheme",
      `{ kind: "citation", title: "x", url: "javascript:alert(1)" }`,
    ],
    // Made at run time: the build's P5 refuses the literal "../x.md" (statewalker-fsm#305).
    ["a file block leaving the instance", `{ kind: "file", path: ".." + "/x.md" }`],
    ["a file block naming another run's scheme", `{ kind: "file", uri: "file:///etc/passwd" }`],
    ["a file block with a missing file", `{ kind: "file", path: "missing.md" }`],
  ])("refuses %s: the visit fails", async (_name, block) => {
    const failing = library(
      [work],
      [
        ["", "*", "Work"],
        ["Work", "done", ""],
        ["*", "failed", ""],
      ],
      {
        "handlers/main/work.ts": `export async function Work(ctx: any) {\n  ctx.show("x", [${block}]);\n  await new Promise((r) => ctx.signal.addEventListener("abort", r));\n}\n`,
        "triggers/work.ts": `export const Work = { watch: [], observe: () => undefined };\n`,
      },
    );
    const { engine, hash, steps } = await engineFor(failing, { policy: everyone });
    await engine.start({ process: hash, actor: user, runId: "r1" });
    await until(() => steps.length > 0);
    expect(steps[0]).toMatchObject({ event: "failed" });
  });
});
