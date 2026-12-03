#!/usr/bin/env node
// The engine's CLI: validate, draw and run any process folder.

import { cpSync, existsSync, readdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { type AgentCli, ClaudeCli, CommandCli } from "./agents/cli.ts";
import { runProcess } from "./index.ts";
import { ScriptedInputProvider, TerminalInputProvider, UNATTENDED } from "./inputs/providers.ts";
import { buildChartModel, chartPage } from "./layers/chart.ts";
import { agentAsHumanLayer, ChartLayer, consoleLoggerLayer, inputProviderLayer, journalLayer } from "./layers/index.ts";
import { loadProcess } from "./loader.ts";
import type { Layer } from "./types.ts";
import { validateProcess } from "./validate.ts";

const USAGE = `process engine — run a process folder (chart, triggers/, handlers/, prompts/) as a hierarchical state machine

  engine validate <process-dir> [--verbose]
  engine chart    <process-dir> [--out chart.html]
  engine run      <process-dir> --workspace <dir> [options]

run options:
  --seed <dir>      copy a docset into the workspace when it is empty
  --agent <a>       who runs the states that have a prompt: claude (default) | scripted | none
                    | "cmd:<command line>" ({promptFile} is replaced by the prompt's path, else stdin)
  --model <m>       model for the Claude CLI
  --input <spec>    who answers input requests: terminal (default) | agent | scripted,
                    or per kind: "questions=agent,approval=terminal,files=terminal"
  --var <k=v>       initial process variable (repeatable)
  --no-chart        no .process/chart.html
  --quiet           no console log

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
      quiet: { type: "boolean" },
      verbose: { type: "boolean" },
    },
  });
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
    writeFileSync(out, chartPage(buildChartModel(def.config), { title: def.name, active: [], visited: [], timeline: [], live: false }));
    console.log(`Wrote ${out}`);
    return;
  }
  if (command !== "run") throw new Error(`Unknown command ${command}\n\n${USAGE}`);
  if (!values.workspace) throw new Error("--workspace is required");

  const workspace = resolve(values.workspace);
  const empty = !existsSync(workspace) || readdirSync(workspace).length === 0;
  if (values.seed && empty) cpSync(resolve(values.seed), workspace, { recursive: true });

  const cli = (readOnly: boolean): AgentCli =>
    values.agent?.startsWith("cmd:")
      ? new CommandCli(values.agent.slice(4))
      : new ClaudeCli({ model: values.model, allowedTools: readOnly ? ["Read", "Glob", "Grep"] : undefined });
  const agent = values.agent === "scripted" || values.agent === "none" ? values.agent : cli(false);

  const layers: Layer[] = [inputProviderLayer(new TerminalInputProvider())];
  const spec = values.input ?? "terminal";
  const perKind: Record<string, string> = spec.includes("=")
    ? Object.fromEntries(spec.split(",").map((p) => p.split("=").map((s) => s.trim()) as [string, string]))
    : { questions: spec, approval: spec, files: spec };
  for (const [kind, who] of Object.entries(perKind)) {
    if (who === "agent") layers.push(agentAsHumanLayer(cli(true), [kind]));
    else if (who === "scripted") layers.push(inputProviderLayer(new ScriptedInputProvider({ [kind]: UNATTENDED[kind] })));
    else if (who !== "terminal") throw new Error(`Unknown input provider "${who}" for ${kind}`);
  }
  const observers: Layer[] = values.quiet ? [] : [consoleLoggerLayer()];
  layers.push(journalLayer());
  if (!values["no-chart"]) layers.push(new ChartLayer());

  const vars = Object.fromEntries(
    (values.var ?? []).map((kv) => {
      const [k, ...v] = kv.split("=");
      const raw = v.join("=");
      return [k, raw === "true" ? true : raw === "false" ? false : raw];
    }),
  );
  const result = await runProcess({ process: def, workspace, agent, observers, layers, vars });
  console.log(`\nWorkspace: ${workspace}\nChart:     ${resolve(workspace, ".process/chart.html")}`);
  console.log(`Result:    ${result.status}${result.status === "failed" ? ` — ${JSON.stringify(result.vars.failure)}` : ""}`);
  process.exitCode = result.status === "completed" ? 0 : 1;
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
