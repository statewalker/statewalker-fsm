import { cpSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  type AgentCli,
  inputProviderLayer,
  journalLayer,
  type Layer,
  loadProcess,
  type ProcessDefinition,
  type RuntimeApi,
  runProcess,
  type ScriptedAnswer,
  ScriptedInputProvider,
  Workspace,
} from "../engine/index.ts";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const TEMPLATE_BUILD = join(ROOT, "processes/template-build");
export const METRICS = join(ROOT, "processes/metrics-analysis");

export function tempWorkspace(seed: string | false): string {
  const dir = mkdtempSync(join(tmpdir(), "process-fsm-"));
  if (seed) cpSync(seed, dir, { recursive: true });
  return dir;
}

/** Records the path the process took. */
export function recorder() {
  const entered: string[] = [];
  const transitions: { key: string; event: string; reason?: string }[] = [];
  const layer: Layer = {
    name: "recorder",
    setup(rt: RuntimeApi) {
      rt.on("state:enter", ({ key }) => {
        entered.push(key);
      });
      rt.on("transition", (t) => {
        transitions.push(t);
      });
    },
  };
  return {
    entered,
    transitions,
    layer,
    events: () => transitions.map((t) => `${t.key}:${t.event}`),
  };
}

const loaded = new Map<string, Promise<ProcessDefinition>>();
export function load(dir: string): Promise<ProcessDefinition> {
  if (!loaded.has(dir)) loaded.set(dir, loadProcess(dir));
  return loaded.get(dir) as Promise<ProcessDefinition>;
}

export type RunOptions = {
  workspace?: string;
  seed?: string | false;
  faults?: Record<string, unknown>;
  answers?: Record<string, ScriptedAnswer | ScriptedAnswer[]>;
  vars?: Record<string, unknown>;
  layers?: Layer[];
  agent?: AgentCli | "scripted";
};

export async function run(dir: string, options: RunOptions) {
  const workspace = options.workspace ?? tempWorkspace(options.seed ?? false);
  const rec = recorder();
  const result = await runProcess({
    process: await load(dir),
    workspace,
    agent: options.agent ?? "scripted",
    vars: { ...options.vars, ...(options.faults ? { faults: options.faults } : {}) },
    // Providers registered later take precedence: a test's own layers come last.
    layers: [
      inputProviderLayer(new ScriptedInputProvider(options.answers ?? {})),
      journalLayer(),
      rec.layer,
      ...(options.layers ?? []),
    ],
  });
  return { result, ws: new Workspace(workspace), workspace, ...rec };
}
