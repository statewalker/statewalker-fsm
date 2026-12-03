// Layers: everything beyond the bare runtime plugs in as a layer — the template domain itself
// (tools, triggers, input kinds), the executor of agent stages, who answers input stages, and
// observers (logger, journal, statechart).

import { appendFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import type { AgentCli } from "../agents/cli.ts";
import { AgentStageExecutor, type AgentStageExecutorOptions, ScriptedAgentExecutor, type ScriptedStage } from "../agents/executors.ts";
import { registerInputKinds } from "../inputs/kinds.ts";
import { AgentInputProvider } from "../inputs/providers.ts";
import { registerTemplateTools } from "../template/tools.ts";
import { registerTemplateTriggers } from "../template/triggers.ts";
import type { Executor, InputProvider, Layer, RuntimeApi } from "../types.ts";

export { ChartLayer } from "./chart.ts";

/** The template-build domain: its tools, triggers and input kinds. */
export const templateDomainLayer: Layer = {
  name: "template-domain",
  setup(rt) {
    registerTemplateTools(rt);
    registerTemplateTriggers(rt);
    registerInputKinds(rt);
  },
};

/** Registers an executor for a stage kind (or a named executor a stage selects). */
export function executorLayer(kindOrName: string, executor: Executor): Layer {
  return { name: `executor:${kindOrName}=${executor.name}`, setup: (rt) => rt.registerExecutor(kindOrName, executor) };
}

/** Agent stages run by an agent CLI (Claude by default). */
export function agentCliLayer(cli: AgentCli, options?: AgentStageExecutorOptions): Layer {
  return executorLayer("agent", new AgentStageExecutor(cli, options));
}

/** Agent stages run by scripted functions. */
export function scriptedAgentLayer(stages: Record<string, ScriptedStage>): Layer {
  return executorLayer("agent", new ScriptedAgentExecutor(stages));
}

/** Registers who answers input stages. Later layers are asked first. */
export function inputProviderLayer(provider: InputProvider): Layer {
  return { name: `input:${provider.name}`, setup: (rt) => rt.registerInputProvider(provider) };
}

/** Replaces the person in the given input kinds with another agent. */
export function agentAsHumanLayer(cli: AgentCli, kinds = ["questions", "review"]): Layer {
  return inputProviderLayer(new AgentInputProvider(cli, kinds));
}

/** Human-readable progress on the console. */
export function consoleLoggerLayer(print: (line: string) => void = (l) => console.log(l)): Layer {
  return {
    name: "console-logger",
    setup(rt: RuntimeApi) {
      let depth = 0;
      const pad = () => "  ".repeat(Math.max(0, depth - 1));
      rt.on("state:enter", ({ key, event }) => {
        print(`${"  ".repeat(depth)}▸ ${key}${event ? `  ← ${event}` : ""}`);
        depth++;
      });
      rt.on("state:exit", () => {
        depth--;
      });
      rt.on("stage:start", ({ kind, executor, attempt }) =>
        print(`${pad()}  ⚙ ${kind} stage by ${executor}${attempt > 1 ? ` (attempt ${attempt})` : ""}`),
      );
      rt.on("stage:end", ({ result, changes, durationMs }) => {
        const files = changes.files.map((f) => `${f.change === "added" ? "+" : f.change === "removed" ? "-" : "~"}${f.path}`);
        const vars = changes.variables.map((v) => `$${v.name}`);
        const cost = result.costUnits ? `, $${result.costUnits.toFixed(3)}` : "";
        print(`${pad()}  ${result.ok ? "✓" : "✗"} ${durationMs} ms${cost}${result.error ? ` — ${result.error}` : ""}`);
        if (files.length || vars.length) print(`${pad()}    ${[...files, ...vars].join("  ")}`);
      });
      rt.on("input:request", ({ request, provider }) => print(`${pad()}  ? ${request.kind} asked of ${provider}`));
      rt.on("transition", ({ event, reason }) => print(`${pad()}  ⇒ ${event}${reason ? `  (${reason})` : ""}`));
      rt.on("log", ({ level, message, key }) => print(`${pad()}  [${level}]${key ? ` ${key}:` : ""} ${message}`));
      rt.on("process:end", ({ status, lastState }) => print(`■ ${status} (last state: ${lastState})`));
    },
  };
}

/** Every bus event as a JSON line in .process/journal.jsonl. */
export function journalLayer(path = ".process/journal.jsonl"): Layer {
  return {
    name: "journal",
    setup(rt) {
      const file = rt.workspace.abs(path);
      mkdirSync(dirname(file), { recursive: true });
      const names = [
        "process:start",
        "state:enter",
        "state:exit",
        "stage:start",
        "stage:end",
        "input:request",
        "input:response",
        "transition",
        "log",
        "process:end",
      ] as const;
      for (const name of names)
        rt.on(name, (payload) => appendFileSync(file, `${JSON.stringify({ at: new Date().toISOString(), type: name, ...payload })}\n`));
    },
  };
}
