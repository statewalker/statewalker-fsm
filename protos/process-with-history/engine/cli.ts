#!/usr/bin/env node
// The engine's CLI: validate, draw and run any process folder.

import { appendFileSync, cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { type AgentCli, ClaudeCli, CommandCli } from "./agents/cli.ts";
import { definitionRef } from "./definition.ts";
import { GitStore } from "./git.ts";
import { runProcess } from "./index.ts";
import { ScriptedInputProvider, TerminalInputProvider, UNATTENDED } from "./inputs/providers.ts";
import { buildChartModel, chartPage } from "./layers/chart.ts";
import {
  agentAsHumanLayer,
  ChartLayer,
  consoleLoggerLayer,
  inputProviderLayer,
  journalLayer,
} from "./layers/index.ts";
import { loadProcess } from "./loader.ts";
import { resumeProcess } from "./resume.ts";
import type { Layer } from "./types.ts";
import { validateProcess } from "./validate.ts";

const USAGE = `process engine — run a process folder (chart, triggers/, handlers/, prompts/) as a hierarchical state machine

  engine validate <process-dir> [--verbose]
  engine chart    <process-dir> [--out chart.html]
  engine run      <process-dir> --workspace <dir> [options]
  engine history  <workspace>                         the steps committed on the current branch, and the branches
  engine restore  <workspace> --step <n> [--branch b] check out the end of step n on a new branch (edit, then resume)
  engine resume   <process-dir> --workspace <dir> [--after <n> | --redo <n>] [--branch b]
                  [--migrate auto|none|agent] [run options]
                  run on from the dump in the workspace (after the last step, after step n, or step n again)

run options:
  --seed <dir>      copy a docset into the workspace when it is empty
  --agent <a>       who runs the states that have a prompt: claude (default) | scripted | none
                    | "cmd:<command line>" ({promptFile} is replaced by the prompt's path, else stdin)
  --model <m>       model for the Claude CLI
  --input <spec>    who answers input requests: terminal (default) | agent | scripted,
                    or per kind: "questions=agent,approval=terminal,files=terminal"
  --var <k=v>       initial process variable (repeatable; a JSON object or array is parsed)
  --no-chart        no .process/chart.html
  --no-git          do not commit each step into the workspace's git history
  --embed-definition auto|always|never   copy the definition into each commit (auto: when it is not clean in git)
  --scenario <s>    a label recorded in each commit
  --quiet           no console log (.process/run.log is still written)

Processes in this repository: processes/template-build, processes/metrics-analysis`;

async function main() {
  const [command, dir, ...rest] = process.argv.slice(2);
  if (!command || !dir) {
    console.log(USAGE);
    process.exitCode = command ? 1 : 0;
    return;
  }
  const { values } = parseArgs({
    args: rest,
    options: {
      out: { type: "string" },
      workspace: { type: "string" },
      seed: { type: "string" },
      agent: { type: "string", default: "claude" },
      model: { type: "string" },
      input: { type: "string", default: "terminal" },
      var: { type: "string", multiple: true },
      "no-chart": { type: "boolean" },
      "no-git": { type: "boolean" },
      "embed-definition": { type: "string" },
      scenario: { type: "string" },
      step: { type: "string" },
      after: { type: "string" },
      redo: { type: "string" },
      branch: { type: "string" },
      migrate: { type: "string", default: "auto" },
      quiet: { type: "boolean" },
      verbose: { type: "boolean" },
    },
  });
  if (command === "history" || command === "restore") {
    const store = new GitStore(resolve(dir));
    if (!store.isRepo()) throw new Error(`${dir} holds no dumped run`);
    if (command === "restore") {
      if (values.step === undefined) throw new Error("--step is required");
      const at = store.stepCommit(Number(values.step));
      const branch = values.branch ?? `alt/step-${values.step}-${Date.now().toString(36)}`;
      store.branchAt(at.commit, branch);
      console.log(`On branch ${branch} at the end of step ${values.step} (${at.subject}).`);
      console.log(`Edit inputs if you like, then: engine resume <process-dir> --workspace ${dir}`);
      return;
    }
    console.log(`Branch ${store.branch()}   (branches: ${store.branches().join(", ")})\n`);
    for (const s of store.steps())
      console.log(
        `${s.commit.slice(0, 8)}  ${String(s.step).padStart(3)}  ${s.kind.padEnd(7)} ${s.state ? `${s.state} ⇒ ${s.event}` : s.subject}  [def ${s.definition?.slice(0, 8) ?? "?"}]`,
      );
    return;
  }

  const def = await loadProcess(resolve(dir));

  if (command === "validate") {
    const v = validateProcess(def, values.verbose);
    console.log(v.report);
    console.log(v.valid ? "\nVALID" : "\nINVALID");
    process.exitCode = v.valid ? 0 : 1;
    return;
  }
  if (command === "chart") {
    const out = resolve(values.out ?? "chart.html");
    writeFileSync(
      out,
      chartPage(buildChartModel(def.config), {
        title: def.name,
        active: [],
        visited: [],
        timeline: [],
        live: false,
      }),
    );
    console.log(`Wrote ${out}`);
    return;
  }
  if (command !== "run" && command !== "resume")
    throw new Error(`Unknown command ${command}\n\n${USAGE}`);
  if (!values.workspace) throw new Error("--workspace is required");

  const workspace = resolve(values.workspace);
  const empty = !existsSync(workspace) || readdirSync(workspace).length === 0;
  if (command === "run" && values.seed && empty)
    cpSync(resolve(values.seed), workspace, { recursive: true });
  if (
    command === "run" &&
    !values["no-git"] &&
    existsSync(join(workspace, ".git")) &&
    new GitStore(workspace).hasCommits()
  )
    throw new Error(
      `${workspace} already holds a dumped run: resume it (engine resume), or use a new workspace`,
    );

  const cli = (readOnly: boolean): AgentCli =>
    values.agent?.startsWith("cmd:")
      ? new CommandCli(values.agent.slice(4))
      : new ClaudeCli({
          model: values.model,
          allowedTools: readOnly ? ["Read", "Glob", "Grep"] : undefined,
        });
  const agent = values.agent === "scripted" || values.agent === "none" ? values.agent : cli(false);

  const layers: Layer[] = [inputProviderLayer(new TerminalInputProvider())];
  const spec = values.input ?? "terminal";
  const perKind: Record<string, string> = spec.includes("=")
    ? Object.fromEntries(
        spec.split(",").map((p) => p.split("=").map((s) => s.trim()) as [string, string]),
      )
    : { questions: spec, approval: spec, files: spec };
  for (const [kind, who] of Object.entries(perKind)) {
    if (who === "agent") layers.push(agentAsHumanLayer(cli(true), [kind]));
    else if (who === "scripted")
      layers.push(inputProviderLayer(new ScriptedInputProvider({ [kind]: UNATTENDED[kind] })));
    else if (who !== "terminal") throw new Error(`Unknown input provider "${who}" for ${kind}`);
  }
  // The log goes to the console and to .process/run.log, which each step's commit carries.
  const logFile = join(workspace, ".process/run.log");
  mkdirSync(join(workspace, ".process"), { recursive: true });
  const print = (line: string) => {
    if (!values.quiet) console.log(line);
    appendFileSync(logFile, `${line}\n`);
  };
  const observers: Layer[] = [consoleLoggerLayer(print)];
  layers.push(journalLayer());
  if (!values["no-chart"]) layers.push(new ChartLayer());

  const vars = Object.fromEntries(
    (values.var ?? []).map((kv) => {
      const [k, ...v] = kv.split("=");
      const raw = v.join("=");
      if (/^[[{]/.test(raw)) return [k, JSON.parse(raw)]; // JSON objects and arrays: --var faults='{"wrongValue":true}'
      return [k, raw === "true" ? true : raw === "false" ? false : raw];
    }),
  );
  const embed = values["embed-definition"] as "auto" | "always" | "never" | undefined;
  const git = values["no-git"]
    ? false
    : { embedDefinition: embed ?? "auto", scenario: values.scenario };
  let result: Awaited<ReturnType<typeof runProcess>>;
  if (command === "run")
    result = await runProcess({ process: def, workspace, agent, observers, layers, vars, git });
  else {
    const r = await resumeProcess({
      process: def,
      workspace,
      agent,
      observers,
      layers,
      vars,
      git: git || undefined,
      after: values.after !== undefined ? Number(values.after) : undefined,
      redo: values.redo !== undefined ? Number(values.redo) : undefined,
      branch: values.branch,
      migrate:
        values.migrate === "agent"
          ? {
              agent: new ClaudeCli({
                model: values.model,
                allowedTools: ["Read", "Write", "Glob", "Grep"],
              }),
            }
          : (values.migrate as "auto" | "none"),
    });
    if (r.migration?.changed)
      console.log(
        `\nMigrated the dump: ${r.migration.notes.join("; ")}${r.migration.file ? ` (wrote ${r.migration.file}: review and commit it)` : ""}`,
      );
    console.log(`Branch:    ${r.branch}`);
    result = r;
  }
  console.log(`\nWorkspace: ${workspace}\nChart:     ${resolve(workspace, ".process/chart.html")}`);
  if (git)
    console.log(
      `History:   engine history ${workspace}   (definition ${definitionRef(def).hash.slice(0, 12)})`,
    );
  console.log(
    `Result:    ${result.status}${result.status === "failed" ? ` — ${JSON.stringify(result.vars.failure)}` : ""}`,
  );
  process.exitCode = result.status === "completed" ? 0 : 1;
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
