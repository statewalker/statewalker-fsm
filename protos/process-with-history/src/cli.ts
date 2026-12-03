#!/usr/bin/env node
// template-fsm CLI: validate the process, draw it, run it.

import { cpSync, existsSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { type AgentCli, ClaudeCli, CommandCli } from "./agents/cli.ts";
import { type ScriptedFaults, templateScriptedStages } from "./agents/scripted-template.ts";
import { loadProcess } from "./config.ts";
import { runTemplateBuild, validateTemplateProcess } from "./index.ts";
import { type ScriptedAnswer, ScriptedInputProvider, TerminalInputProvider } from "./inputs/providers.ts";
import { buildChartModel, chartPage } from "./layers/chart.ts";
import {
  agentAsHumanLayer,
  agentCliLayer,
  ChartLayer,
  consoleLoggerLayer,
  inputProviderLayer,
  journalLayer,
  scriptedAgentLayer,
} from "./layers/index.ts";
import type { Layer } from "./types.ts";

const USAGE = `template-fsm — the template-generation stage as a hierarchical state machine

  template-fsm validate [--process <file>] [--verbose]
  template-fsm chart    [--process <file>] [--out chart.html]
  template-fsm run      --workspace <dir> [options]

run options:
  --seed <dir>          copy a docset (examples/, desk_rules.md) into an empty workspace
  --agent <a>           who runs agent stages: claude (default) | scripted | "cmd:<command line>"
                        (a command line may use {promptFile}; otherwise the prompt goes to stdin)
  --model <m>           model for the Claude CLI (agent stages and agent input)
  --input <spec>        who answers input stages: terminal (default) | agent | scripted,
                        or per kind: "questions=agent,review=terminal,files=terminal"
  --var <k=v>           initial process variable (repeatable), e.g. --var forceRebuild=true
  --faults <list>       scripted agent faults: skipDeskRules,repairDoesNothing,emptyOutlineOnce,noQuestions
  --no-chart            do not write .process/chart.html
  --quiet               no console log
`;

async function main() {
  const [command, ...rest] = process.argv.slice(2);
  const { values } = parseArgs({
    args: rest,
    options: {
      process: { type: "string" },
      out: { type: "string" },
      workspace: { type: "string" },
      seed: { type: "string" },
      agent: { type: "string", default: "claude" },
      model: { type: "string" },
      input: { type: "string", default: "terminal" },
      var: { type: "string", multiple: true },
      faults: { type: "string" },
      "no-chart": { type: "boolean" },
      quiet: { type: "boolean" },
      verbose: { type: "boolean" },
    },
  });
  const config = loadProcess(values.process ? resolve(values.process) : undefined);

  if (command === "validate") {
    const v = validateTemplateProcess(config, values.verbose);
    console.log(v.report);
    console.log(v.valid ? "\nVALID" : "\nINVALID");
    process.exitCode = v.valid ? 0 : 1;
    return;
  }

  if (command === "chart") {
    const out = resolve(values.out ?? "chart.html");
    writeFileSync(out, chartPage(buildChartModel(config), { title: config.key, active: [], visited: [], timeline: [], live: false }));
    console.log(`Wrote ${out}`);
    return;
  }

  if (command === "run") {
    if (!values.workspace) throw new Error("--workspace is required");
    const workspace = resolve(values.workspace);
    if (values.seed && !existsSync(resolve(workspace, "examples"))) cpSync(resolve(values.seed), workspace, { recursive: true });

    const agentCli = (readOnly: boolean): AgentCli =>
      values.agent?.startsWith("cmd:")
        ? new CommandCli(values.agent.slice(4))
        : new ClaudeCli({ model: values.model, allowedTools: readOnly ? ["Read", "Glob", "Grep"] : undefined });

    const faults = Object.fromEntries(
      (values.faults ?? "")
        .split(",")
        .filter(Boolean)
        .map((f) => [f, true]),
    ) as ScriptedFaults;
    const layers: Layer[] = [
      values.agent === "scripted" ? scriptedAgentLayer(templateScriptedStages(faults)) : agentCliLayer(agentCli(false)),
    ];

    // Input providers: the default first, then per-kind overrides (asked first).
    const spec = values.input ?? "terminal";
    const perKind = spec.includes("=")
      ? Object.fromEntries(spec.split(",").map((p) => p.split("=").map((s) => s.trim()) as [string, string]))
      : { files: spec, questions: spec, review: spec };
    layers.push(inputProviderLayer(new TerminalInputProvider()));
    for (const [kind, who] of Object.entries(perKind)) {
      if (who === "agent") layers.push(agentAsHumanLayer(agentCli(true), [kind]));
      else if (who === "scripted") layers.push(inputProviderLayer(scriptedAnswers(kind)));
      else if (who !== "terminal") throw new Error(`Unknown input provider "${who}" for ${kind}`);
    }

    if (!values.quiet) layers.push(consoleLoggerLayer());
    layers.push(journalLayer());
    if (!values["no-chart"]) layers.push(new ChartLayer());

    const vars = Object.fromEntries(
      (values.var ?? []).map((kv) => {
        const [k, ...v] = kv.split("=");
        const raw = v.join("=");
        return [k, raw === "true" ? true : raw === "false" ? false : raw];
      }),
    );
    const result = await runTemplateBuild({ workspace, layers, vars, config });
    console.log(`\nWorkspace: ${workspace}`);
    console.log(`Chart:     ${resolve(workspace, ".process/chart.html")}`);
    console.log(`Result:    ${result.status}${result.status === "failed" ? ` — ${JSON.stringify(result.vars.failure)}` : ""}`);
    process.exitCode = result.status === "completed" ? 0 : 1;
    return;
  }

  console.log(USAGE);
  process.exitCode = command ? 1 : 0;
}

/** Unattended answers: include every disputed section, approve the package, supply no files. */
export const UNATTENDED_ANSWERS: Record<string, ScriptedAnswer> = {
  questions: (r) => ({ answers: Object.fromEntries(((r.payload.questions as { id: string }[]) ?? []).map((q) => [q.id, "yes"])) }),
  review: { decision: "approve" },
  files: () => undefined,
};

function scriptedAnswers(kind: string) {
  const answer = UNATTENDED_ANSWERS[kind];
  if (!answer) throw new Error(`No scripted answer for input kind "${kind}"`);
  return new ScriptedInputProvider({ [kind]: answer });
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
