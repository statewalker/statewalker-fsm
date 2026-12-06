// The engine's generic layers: observers (logger, journal, statechart) and who answers input.

import { appendFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import type { AgentCli } from "../agents/cli.ts";
import { AgentInputProvider } from "../inputs/providers.ts";
import type { InputProvider, Layer, RuntimeApi } from "../types.ts";

export { agentLayer } from "../agents/agent-layer.ts";
export { ChartLayer } from "./chart.ts";
export { definitionTrailers, type GitDumpOptions, gitDumpLayer } from "./git-dump.ts";

export function inputProviderLayer(provider: InputProvider): Layer {
  return { name: `input:${provider.name}`, setup: (rt) => rt.registerInputProvider(provider) };
}

/** Another agent answers the given input kinds in place of a person. */
export function agentAsHumanLayer(cli: AgentCli, kinds = ["questions", "approval"]): Layer {
  return inputProviderLayer(new AgentInputProvider(cli, kinds));
}

/**
 * Progress on the console. Its "*" handler shows that observers are layers like any other: it
 * runs on every state's entry and returns what to do on its exit.
 */
export function consoleLoggerLayer(print: (line: string) => void = (l) => console.log(l)): Layer {
  let depth = 0;
  const pad = () => "  ".repeat(depth);
  return {
    name: "console-logger",
    handlers: {
      "*": (ctx) => {
        print(
          `${"  ".repeat(depth)}▸ ${ctx.state.key}${ctx.event ? `  ← ${ctx.event}` : ""}${ctx.attempt > 1 ? `  (attempt ${ctx.attempt})` : ""}`,
        );
        depth++;
        return () => {
          depth--;
        };
      },
    },
    setup(rt: RuntimeApi) {
      rt.on("stage:end", ({ result, changes, durationMs }) => {
        const files = changes.files.map(
          (f) => `${f.change === "added" ? "+" : f.change === "removed" ? "-" : "~"}${f.path}`,
        );
        const vars = changes.variables.map((v) => `$${v.name}`);
        const cost = result?.costUnits ? `, $${result.costUnits.toFixed(3)}` : "";
        const status = result ? (result.ok ? "✓" : "✗") : "·";
        print(
          `${pad()}${status} ${durationMs} ms${cost}${result?.error ? ` — ${result.error}` : ""}`,
        );
        if (files.length || vars.length) print(`${pad()}  ${[...files, ...vars].join("  ")}`);
      });
      rt.on("input:request", ({ request, provider }) =>
        print(`${pad()}? ${request.kind} asked of ${provider}`),
      );
      rt.on("transition", ({ event, reason }) =>
        print(`${pad()}⇒ ${event}${reason ? `  (${reason})` : ""}`),
      );
      rt.on("log", ({ level, message, key }) =>
        print(`${pad()}[${level}]${key ? ` ${key}:` : ""} ${message}`),
      );
      rt.on("process:end", ({ status, lastState }) =>
        print(`■ ${status} (last state: ${lastState})`),
      );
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
      const write = (type: string, payload: object) =>
        appendFileSync(
          file,
          `${JSON.stringify({ at: new Date().toISOString(), type, ...payload })}\n`,
        );
      rt.on("state:enter", ({ ctx: _ctx, ...rest }) => write("state:enter", rest));
      for (const name of [
        "process:start",
        "state:exit",
        "stage:end",
        "input:request",
        "input:response",
        "transition",
        "step:end",
        "log",
        "process:end",
      ] as const)
        rt.on(name, (payload) => write(name, payload));
    },
  };
}
