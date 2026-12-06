// The engine on a process written for the test: a process folder is plain files, and the engine
// runs whatever chart, triggers, handlers and prompts it holds.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadProcess, runProcess, validateProcess } from "../engine/index.ts";
import { METRICS, recorder, tempWorkspace } from "./helpers.ts";

function writeProcess(files: Record<string, string>): string {
  const dir = tempWorkspace(false);
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(join(dir, path, ".."), { recursive: true });
    writeFileSync(join(dir, path), content);
  }
  return dir;
}

const CHART = {
  key: "Mini",
  transitions: [
    ["", "*", "Wait"],
    ["Wait", "ready", "Write"],
    ["Write", "written", ""],
    ["*", "failed", ""],
  ],
  states: [
    {
      key: "Wait",
      outputs: { files: [{ path: "flag.txt" }] },
      events: { ready: "flag.txt exists" },
    },
    {
      key: "Write",
      outputs: { files: [{ path: "out.txt", required: true }] },
      events: { written: "out.txt exists", failed: "it does not" },
    },
  ],
};

const MINI = {
  "process.fsm.json": JSON.stringify(CHART),
  // A trigger that waits: it polls the workspace until another actor writes flag.txt.
  "triggers/all.ts": `
export async function* wait(ctx) {
  while (!ctx.files.exists("flag.txt")) await new Promise((r) => setTimeout(r, 5));
  yield { event: "ready", reason: "flag seen" };
}
export async function* write(ctx) {
  yield ctx.files.exists("out.txt") ? "written" : { event: "failed", reason: "no out.txt" };
}
`,
  // Layer "1-log": runs first; its "all" export handles every state and returns an exit function.
  "handlers/1-log/log.ts": `
export const trace = [];
export function all(ctx) {
  trace.push("enter " + ctx.state.key);
  return () => { trace.push("exit " + ctx.state.key); };
}
`,
  // Layer "2-work": the Wait state's work happens later (another actor); Write writes its output.
  "handlers/2-work/work.ts": `
export function Wait(ctx) {
  setTimeout(() => ctx.files.writeText("flag.txt", "1"), 20);
}
export function Write(ctx) {
  ctx.files.writeText("out.txt", "done after " + ctx.event);
}
`,
};

describe("the engine runs any process folder", () => {
  it("loads layers in folder order, runs exit functions on exit, and waits on async triggers", async () => {
    const dir = writeProcess(MINI);
    const def = await loadProcess(dir);
    expect(def.layers.map((l) => l.name)).toEqual(["log", "work"]);
    const rec = recorder();
    const workspace = tempWorkspace(false);
    const result = await runProcess({
      process: def,
      workspace,
      agent: "none",
      layers: [rec.layer],
    });
    expect(result.status).toBe("completed");
    expect(rec.events()).toEqual(["Wait:ready", "Write:written"]);
    const { trace } = await import(join(dir, "handlers/1-log/log.ts"));
    expect(trace).toEqual([
      "enter Mini",
      "enter Wait",
      "exit Wait",
      "enter Write",
      "exit Write",
      "exit Mini",
    ]);
  });

  it("validates a process folder's binding to its chart (P1–P6)", async () => {
    const dir = writeProcess({
      ...MINI,
      "triggers/all.ts":
        'import { x } from "../../engine/index.ts";\nexport async function* wait() { yield "ready"; yield "bogus"; }\n',
      "handlers/2-work/work.ts": "export function Nope() {}\n",
      "prompts/Ghost.md": "Do things.",
    });
    const v = validateProcess(await loadProcess(dir).catch(() => loadWithoutImports(dir)));
    const rules = v.process.map((i) => `${i.rule} ${i.message}`);
    expect(rules).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/^P1 no trigger "write"/),
        expect.stringMatching(/^P2 trigger "wait" yields undeclared events: bogus/),
        expect.stringMatching(/^P3 prompts\/Ghost.md names no state/),
        expect.stringMatching(/^P3 work.ts exports Nope/),
        expect.stringMatching(/^P6 all.ts imports "..\/..\/engine\/index.ts"/),
      ]),
    );
    expect(v.valid).toBe(false);
  });

  it("keeps the shipped processes free of engine imports", async () => {
    const def = await loadProcess(METRICS);
    for (const src of def.sources)
      expect(src.text, src.file).not.toMatch(/from\s+["'][^"']*engine\//);
    expect(
      def.sources
        .filter((s) => s.kind === "trigger")
        .every((s) => /export async function\*/.test(s.text)),
    ).toBe(true);
  });
});

// The broken process imports a module that does not resolve from a temp dir: validate its text.
async function loadWithoutImports(dir: string) {
  const { readFileSync } = await import("node:fs");
  const triggerFile = join(dir, "triggers/all.ts");
  const workFile = join(dir, "handlers/2-work/work.ts");
  return {
    name: "Mini",
    dir,
    config: CHART as never,
    triggers: { wait: async function* () {} },
    layers: [{ name: "work", handlers: { Nope: () => {} } }],
    prompts: { Ghost: "Do things." },
    sources: [
      { file: triggerFile, text: readFileSync(triggerFile, "utf8"), kind: "trigger" as const },
      { file: workFile, text: readFileSync(workFile, "utf8"), kind: "handler" as const },
    ],
  };
}
