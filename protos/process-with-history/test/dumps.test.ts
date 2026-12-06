// Dumps and restores: every step is a commit of the workspace; a run resumes from any commit, on a
// new branch, with changed inputs, changed answers, or a changed process (migrations).

import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { ProcessDump } from "../contract/context.ts";
import {
  type AgentCli,
  checkResumePoint,
  copyDefinition,
  GitStore,
  inputProviderLayer,
  journalLayer,
  type Layer,
  loadProcess,
  migrateDump,
  type ProcessStateConfig,
  resumeProcess,
  runProcess,
  ScriptedInputProvider,
  validateProcess,
  Workspace,
} from "../engine/index.ts";
import type { Data } from "../processes/metrics-analysis/lib/compute.ts";
import { Q } from "../processes/metrics-analysis/lib/model.ts";
import { METRICS, recorder, tempWorkspace } from "./helpers.ts";

const DOCSET = join(METRICS, "examples/docset");
const answer = (a: string) =>
  inputProviderLayer(
    new ScriptedInputProvider({
      questions: (r) => ({
        answers: Object.fromEntries(
          (r.payload.questions as { id: string }[]).map((q) => [q.id, a]),
        ),
      }),
    }),
  );

async function dumpedRun(options: { process?: string; vars?: Record<string, unknown> } = {}) {
  const workspace = tempWorkspace(DOCSET);
  const rec = recorder();
  const result = await runProcess({
    process: options.process ?? METRICS,
    workspace,
    agent: "scripted",
    vars: options.vars,
    layers: [answer("latest"), journalLayer(), rec.layer],
    git: true,
  });
  return {
    result,
    workspace,
    store: new GitStore(workspace),
    ws: new Workspace(workspace),
    events: rec.events(),
  };
}

async function resume(
  workspace: string,
  options: Partial<Parameters<typeof resumeProcess>[0]> & { layers?: Layer[] } = {},
) {
  const rec = recorder();
  const result = await resumeProcess({
    process: METRICS,
    workspace,
    agent: "scripted",
    ...options,
    layers: [...(options.layers ?? [answer("latest")]), journalLayer(), rec.layer],
  });
  return { result, events: rec.events(), transitions: rec.transitions };
}

const backlog3 = (ws: Workspace) =>
  ws.readJson<Data>(Q.data)?.tabs.release_history.rows?.[2].backlog.value;

/** A writable copy of the metrics process (definition only), outside any git repository. */
function processCopy(): string {
  const dir = join(mkdtempSync(join(tmpdir(), "process-def-")), "metrics-analysis");
  copyDefinition(METRICS, dir);
  return dir;
}

describe("every step is a commit", () => {
  it("commits the start, each step with its dump and stage record, and the end", async () => {
    const run = await dumpedRun();
    expect(run.result.status).toBe("completed");
    const steps = run.store.steps();
    expect(steps.map((s) => s.kind)).toEqual(["start", ...run.events.map(() => "step"), "end"]);
    expect(
      steps.filter((s) => s.kind === "step").map((s) => `${s.state?.split("/").at(-1)}:${s.event}`),
    ).toEqual(run.events);
    expect(run.store.isDirty()).toBe(false);

    const ask = steps.find((s) => s.state?.endsWith("/AskAnalyst")) as (typeof steps)[number];
    const dump = JSON.parse(
      run.store.git("show", `${ask.commit}:.process/state.json`),
    ) as ProcessDump;
    expect(dump.step).toBe(ask.step);
    expect(dump.at).toEqual({
      mode: "after",
      stack: ["MetricsAnalysis", "FillTabs", "AskAnalyst"],
      event: "answersGiven",
    });
    expect(dump.entered).toEqual({
      MetricsAnalysis: "",
      FillTabs: "documentsFound",
      AskAnalyst: "questionsRaised",
    });
    expect(dump.definition.hash).toMatch(/^[0-9a-f]{40}$/);
    const files = run.store.git("show", "--name-only", "--format=", ask.commit).split("\n");
    expect(files).toEqual(
      expect.arrayContaining([
        ".qa/answers.json",
        ".process/state.json",
        ".process/journal.jsonl",
        `.process/stages/${String(ask.step).padStart(3, "0")}-AskAnalyst/input-response.json`,
      ]),
    );
    const message = run.store.git("log", "-1", "--format=%B", ask.commit);
    expect(message).toContain(`Process-Definition: ${dump.definition.hash}`);
    expect(message).toContain("State: MetricsAnalysis/FillTabs/AskAnalyst");
    expect(JSON.parse(run.store.git("show", "HEAD:.process/state.json")).status).toBe("completed");
  });

  it("embeds the definition when its own repository cannot bring it back, so a commit is self-sufficient", async () => {
    const run = await dumpedRun({ process: processCopy() });
    const dump = run.store.readDump() as ProcessDump;
    expect(dump.definition.git).toBeUndefined();
    expect(dump.definition.embedded).toBe(true);
    expect(run.ws.exists(".process/definition/process.fsm.json")).toBe(true);
    // Resume an alternative with the definition the commit carries.
    const alt = await resume(run.workspace, {
      process: join(run.workspace, ".process/definition"),
      redo: 1,
    });
    expect(alt.result.status).toBe("completed");
    expect(alt.result.migration?.changed).toBe(false);
  });
});

describe("restore at any step and run on", () => {
  it("continues after a step: the rest of the run is the same, on a new branch", async () => {
    const run = await dumpedRun();
    const r = await resume(run.workspace, { after: 9, branch: "alt/again" });
    expect(r.result.branch).toBe("alt/again");
    expect(r.transitions[0]).toMatchObject({ key: "FillTab", event: "tabWritten", resumed: true });
    expect(r.events.slice(1)).toEqual(run.events.slice(9));
    expect(run.store.git("show", "alt/again:.qa/table.md")).toBe(
      run.store.git("show", "main:.qa/table.md"),
    );
    expect(run.store.steps("main").at(-1)?.kind).toBe("end");
  });

  it("runs the analyst's step again with another answer: an alternative scenario", async () => {
    const run = await dumpedRun();
    const ask = run.store.steps().find((s) => s.state?.endsWith("/AskAnalyst"))?.step as number;
    const r = await resume(run.workspace, {
      redo: ask,
      branch: "alt/older-backlog",
      layers: [answer("release history date")],
    });
    expect(r.events[1]).toBe("AskAnalyst:answersGiven");
    expect(backlog3(run.ws)).toBe(368.9);
    expect(
      JSON.parse(run.store.git("show", "main:.qa/data.json")).tabs.release_history.rows[2].backlog
        .value,
    ).toBe(389.7);
    // Stage records continue the numbering of the run they branch from.
    expect(
      run.ws.exists(
        `.process/stages/${String(ask).padStart(3, "0")}-AskAnalyst/input-response.json`,
      ),
    ).toBe(true);
  });

  it("runs on with edited inputs, recording the edit as its own commit", async () => {
    const run = await dumpedRun();
    const at = run.store.stepCommit(2);
    run.store.branchAt(at.commit, "alt/addendum");
    writeFileSync(
      join(run.workspace, "documents/addendum.md"),
      "# Addendum\n\nThe Team pledge is 15 million units.\n",
    );
    const r = await resume(run.workspace);
    expect(r.events).toContain("CheckProvenance:auditClean");
    const kinds = run.store.steps().map((s) => s.kind);
    expect(kinds.slice(3, 5)).toEqual(["edit", "resume"]);
    expect(run.store.git("log", "--format=%b", "-1", run.store.steps()[3].commit)).toContain(
      "documents/addendum.md",
    );
  });

  it("runs again from the start (redo 1)", async () => {
    const run = await dumpedRun();
    const r = await resume(run.workspace, { redo: 1 });
    expect(r.events).toEqual(run.events);
  });

  it("refuses to branch from a workspace with uncommitted changes", async () => {
    const run = await dumpedRun();
    writeFileSync(join(run.workspace, "documents/x.md"), "x");
    await expect(resume(run.workspace, { after: 3 })).rejects.toThrow("uncommitted changes");
  });
});

describe("resume with a changed process", () => {
  it("carries a dump over a compatible change without a migration", async () => {
    const proc = processCopy();
    const run = await dumpedRun({ process: proc });
    const chart = JSON.parse(readFileSync(join(proc, "process.fsm.json"), "utf8"));
    chart.description += " (reworded)";
    writeFileSync(join(proc, "process.fsm.json"), JSON.stringify(chart, null, 2));
    const r = await resume(run.workspace, { process: proc, after: 10 });
    expect(r.result.status).toBe("completed");
    expect(r.result.migration).toMatchObject({ changed: true, applied: [], problems: [] });
    expect(run.store.steps().map((s) => s.kind)).toContain("migrate");
  });

  /**
   * A new version of the process in a new folder (as a checkout of another definition commit would
   * be: modules are cached by path): RuleFindings renamed RuleExceptions (chart, prompt, stand-in),
   * keeping its trigger; version 2.
   */
  function renameRuleFindings(old: string): string {
    const proc = join(mkdtempSync(join(tmpdir(), "process-def-v2-")), "metrics-analysis");
    copyDefinition(old, proc);
    const chartFile = join(proc, "process.fsm.json");
    const text = readFileSync(chartFile, "utf8").replaceAll('"RuleFindings"', '"RuleExceptions"');
    const chart = JSON.parse(text) as ProcessStateConfig & { version?: number };
    chart.version = 2;
    const audit = chart.states?.find((s) => s.key === "Audit");
    const rule = audit?.states?.find((s) => s.key === "RuleExceptions") as ProcessStateConfig;
    rule.trigger = "ruleFindings";
    writeFileSync(chartFile, JSON.stringify(chart, null, 2));
    renameSync(join(proc, "prompts/RuleFindings.md"), join(proc, "prompts/RuleExceptions.md"));
    const scripted = join(proc, "scripted/agents.ts");
    writeFileSync(
      scripted,
      readFileSync(scripted, "utf8").replace(
        "export function RuleFindings(",
        "export function RuleExceptions(",
      ),
    );
    return proc;
  }

  async function runToFindings(proc: string) {
    const run = await dumpedRun({ process: proc, vars: { faults: { wrongValue: true } } });
    const found = run.store.steps().find((s) => s.event === "findingsFound")?.step as number;
    return { run, found };
  }

  it("needs a migration for a renamed state, and resumes with it", async () => {
    const { run, found } = await runToFindings(processCopy());
    // v2 is made from the definition the dump carries: the workspace commit is self-sufficient.
    const proc = renameRuleFindings(join(run.workspace, ".process/definition"));
    expect(validateProcess(await loadProcess(proc)).valid).toBe(true);
    await expect(
      resume(run.workspace, { process: proc, after: found, branch: "alt/no-migration" }),
    ).rejects.toThrow("Audit has no state RuleFindings");
    run.store.git("checkout", "-q", "main");

    mkdirSync(join(proc, "migrations"));
    writeFileSync(
      join(proc, "migrations/001-rename-rule-findings.ts"),
      `export const from = 1;
export const to = 2;
export const description = "RuleFindings is now RuleExceptions";
export const states = { "MetricsAnalysis/Audit/RuleFindings": "MetricsAnalysis/Audit/RuleExceptions" };
`,
    );
    const r = await resume(run.workspace, { process: proc, after: found, branch: "alt/migrated" });
    expect(r.result.migration?.notes).toEqual([
      "applied 001-rename-rule-findings.ts: RuleFindings is now RuleExceptions",
    ]);
    expect(r.transitions[0]).toMatchObject({
      key: "RuleExceptions",
      event: "findingsFound",
      resumed: true,
    });
    expect(r.events.slice(1, 3)).toEqual(["Refine:refined", "Compute:tableFilled"]);
    expect(r.events).toContain("RuleExceptions:auditClean");
    const dump = run.store.readDump() as ProcessDump;
    expect(dump.counters.visits.RuleExceptions).toBe(2);
    expect(dump.counters.visits.RuleFindings).toBeUndefined();
  });

  it("has an agent write the migration when none fits", async () => {
    const { run, found } = await runToFindings(processCopy());
    // v2 is made from the definition the dump carries: the workspace commit is self-sufficient.
    const proc = renameRuleFindings(join(run.workspace, ".process/definition"));
    const prompts: string[] = [];
    const agent: AgentCli = {
      name: "fake-migrator",
      async invoke(call) {
        prompts.push(call.prompt);
        const file = (call.prompt.match(/Write `(migrations\/[^`]+)`/) as RegExpMatchArray)[1];
        const from = (
          call.prompt.match(/export const from = "([0-9a-f]+)"/) as RegExpMatchArray
        )[1];
        writeFileSync(
          join(call.cwd, file),
          `import type { MigrateFn } from "../../../contract/context.ts";
export const from = "${from}";
export const to = 2;
export const description = "agent: RuleFindings was renamed RuleExceptions";
export const states: Record<string, string> = { "MetricsAnalysis/Audit/RuleFindings": "MetricsAnalysis/Audit/RuleExceptions" };
export const migrate: MigrateFn = (dump) => dump;
`,
        );
        return { ok: true, text: '{"status": "done"}', data: { status: "done" } };
      },
    };
    const r = await resume(run.workspace, { process: proc, after: found, migrate: { agent } });
    expect(r.result.status).toBe("completed");
    expect(prompts[0]).toContain("Audit has no state RuleFindings");
    expect(prompts[0]).toContain("## The old chart (outline)");
    expect(prompts[0]).toMatch(/RuleExceptions {2}events: auditClean/);
    expect(r.result.migration?.file).toMatch(/^migrations\/001-from-[0-9a-f]{8}\.ts$/);
    expect(existsSync(join(proc, r.result.migration?.file as string))).toBe(true);
    expect(validateProcess(await loadProcess(proc)).process).toEqual([]);
  });
});

describe("migration rules", () => {
  const chart = (inner: string): ProcessStateConfig => ({
    key: "R",
    transitions: [
      ["", "*", inner],
      [inner, "done", ""],
    ],
    states: [
      {
        key: inner,
        transitions: [
          ["", "*", "L"],
          ["L", "ok", ""],
        ],
        states: [{ key: "L", events: { ok: "" } }],
      },
    ],
  });
  const dump = (stack: string[]): ProcessDump => ({
    format: 1,
    definition: { name: "R", version: 1, hash: "old" },
    status: "running",
    step: 1,
    at: { mode: "after", stack, event: "ok" },
    entered: { R: "", X: "", L: "" },
    counters: { attempts: { L: 1, X: 1 }, visits: { L: 1 }, reasons: {} },
    vars: {},
  });

  it("checks a resume point against a chart", () => {
    expect(checkResumePoint(chart("X"), dump(["R", "X", "L"]).at)).toEqual([]);
    expect(
      checkResumePoint(chart("X"), { mode: "after", stack: ["R", "X", "L"], event: "nope" }),
    ).toEqual([
      'R/X/L: does not declare event "nope"',
      'R/X/L: X has no transition for L on "nope"',
    ]);
    expect(
      checkResumePoint(chart("X"), { mode: "enter", stack: ["R", "X"], enteredBy: "" }),
    ).toEqual(["R/X: not a leaf"]);
  });

  it("moves a state whose key is unique in the new chart, and drops counters of states that are gone", async () => {
    const dir = mkdtempSync(join(tmpdir(), "mig-"));
    writeFileSync(join(dir, "process.fsm.json"), JSON.stringify(chart("Y")));
    const def = await loadProcess(dir);
    const r = await migrateDump(dump(["R", "X", "L"]), def, new Workspace(dir));
    expect(r.problems).toEqual([]);
    expect(r.dump.at?.stack).toEqual(["R", "Y", "L"]);
    expect(r.notes).toEqual(["auto: R/X/L → R/Y/L", "dropped attempts of X"]);
  });
});
