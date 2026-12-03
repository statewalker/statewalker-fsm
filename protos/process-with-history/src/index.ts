// Public entry: the runtime, the layers, and a factory for the template-build process.

import { loadProcess } from "./config.ts";
import { templateDomainLayer } from "./layers/index.ts";
import { ProcessRuntime, type RunResult } from "./runtime.ts";
import { MAX_GATE_ATTEMPTS } from "./template/tools.ts";
import type { Layer, ProcessStateConfig, Vars } from "./types.ts";
import { validateProcess } from "./validate.ts";

export * from "./agents/cli.ts";
export * from "./agents/executors.ts";
export { type ScriptedFaults, templateScriptedStages } from "./agents/scripted-template.ts";
export * from "./inputs/providers.ts";
export * from "./layers/index.ts";
export { ProcessRuntime, type RunResult } from "./runtime.ts";
export * from "./types.ts";
export { validateProcess } from "./validate.ts";
export { Workspace } from "./workspace.ts";
export { loadProcess, MAX_GATE_ATTEMPTS };

export type TemplateRunOptions = {
  workspace: string;
  /** Layers on top of the template domain: an agent executor, input providers, observers. */
  layers: Layer[];
  vars?: Vars;
  config?: ProcessStateConfig;
};

/** Runs the template-build process with the domain layer first, then the given layers. */
export async function runTemplateBuild(options: TemplateRunOptions): Promise<RunResult> {
  const config = options.config ?? loadProcess();
  const runtime = new ProcessRuntime({
    config,
    workspace: options.workspace,
    layers: [templateDomainLayer, ...options.layers],
    vars: options.vars,
  });
  return runtime.run();
}

/** Validates the template-build process against its registered triggers, tools and input kinds. */
export function validateTemplateProcess(config: ProcessStateConfig = loadProcess(), verbose = false) {
  const probe = new ProcessRuntime({ config, workspace: process.cwd() });
  templateDomainLayer.setup(probe);
  return validateProcess(
    config,
    {
      triggers: probe.registeredTriggers,
      tools: probe.registeredTools,
      inputKinds: probe.registeredInputKinds,
    },
    verbose,
  );
}
