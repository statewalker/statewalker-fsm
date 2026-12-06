// The engine's public entry: load a process folder, validate it, run it with layers.

import type { ProcessDump } from "../contract/context.ts";
import { agentLayer } from "./agents/agent-layer.ts";
import type { AgentCli } from "./agents/cli.ts";
import { type GitDumpOptions, gitDumpLayer } from "./layers/git-dump.ts";
import { loadProcess } from "./loader.ts";
import { ProcessRuntime, type RunResult } from "./runtime.ts";
import type { Layer, ProcessDefinition } from "./types.ts";

export { agentLayer } from "./agents/agent-layer.ts";
export * from "./agents/cli.ts";
export * from "./definition.ts";
export * from "./git.ts";
export * from "./inputs/providers.ts";
export * from "./layers/index.ts";
export { loadProcess, triggerName } from "./loader.ts";
export * from "./migrate.ts";
export { type ResumeOptions, type ResumeResult, resumeProcess } from "./resume.ts";
export { indexStates, ProcessRuntime, type RunResult } from "./runtime.ts";
export type * from "./types.ts";
export { validateProcess } from "./validate.ts";
export { Workspace } from "./workspace.ts";

export type RunOptions = {
  /** A process folder, or a process already loaded. */
  process: string | ProcessDefinition;
  workspace: string;
  /** Who runs the states that have a prompt: an agent CLI, the process's scripted stand-ins, or nobody. */
  agent: AgentCli | "scripted" | "none";
  /** Observers, whose handlers run before the process's (logger…). */
  observers?: Layer[];
  /** Everything else: input providers, extra handler layers, trigger overrides. */
  layers?: Layer[];
  vars?: Record<string, unknown>;
  /** Commit every step into the workspace's git history (see gitDumpLayer). */
  git?: boolean | GitDumpOptions;
  /** Resume from a dump instead of starting. */
  resume?: ProcessDump;
};

export async function runProcess(options: RunOptions): Promise<RunResult> {
  const def =
    typeof options.process === "string" ? await loadProcess(options.process) : options.process;
  const agent: Layer[] = [];
  if (options.agent === "scripted") {
    if (!def.scripted) throw new Error(`Process ${def.name} has no scripted/ stand-ins`);
    agent.push(def.scripted);
  } else if (options.agent !== "none") agent.push(agentLayer(def, { cli: options.agent }));
  const runtime = new ProcessRuntime({
    process: def,
    workspace: options.workspace,
    beforeLayers: options.observers,
    // The git layer comes last, so the journal and the other layers have written before each commit.
    layers: [
      ...agent,
      ...(options.layers ?? []),
      ...(options.git ? [gitDumpLayer(options.git === true ? {} : options.git)] : []),
    ],
    vars: options.vars,
    resume: options.resume,
  });
  return runtime.run();
}
