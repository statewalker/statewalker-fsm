import { cpSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type ScriptedFaults, templateScriptedStages } from "../src/agents/scripted-template.ts";
import { PACKAGE_ROOT } from "../src/config.ts";
import { runTemplateBuild } from "../src/index.ts";
import { type ScriptedAnswer, ScriptedInputProvider } from "../src/inputs/providers.ts";
import { inputProviderLayer, journalLayer, scriptedAgentLayer } from "../src/layers/index.ts";
import type { Layer, RuntimeApi, Vars } from "../src/types.ts";
import { Workspace } from "../src/workspace.ts";

export const DOCSET = join(PACKAGE_ROOT, "examples/docset");

export function tempWorkspace(seed: boolean | string = true): string {
  const dir = mkdtempSync(join(tmpdir(), "template-fsm-"));
  if (seed) cpSync(typeof seed === "string" ? seed : DOCSET, dir, { recursive: true });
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
  return { entered, transitions, layer, events: () => transitions.map((t) => `${t.key}:${t.event}`) };
}

export const DEFAULT_ANSWERS: Record<string, ScriptedAnswer | ScriptedAnswer[]> = {
  questions: (r) => ({ answers: Object.fromEntries(((r.payload.questions as { id: string }[]) ?? []).map((q) => [q.id, "yes"])) }),
  review: { decision: "approve" },
};

export async function runScripted(
  options: {
    workspace?: string;
    faults?: ScriptedFaults;
    answers?: Record<string, ScriptedAnswer | ScriptedAnswer[]>;
    vars?: Vars;
    layers?: Layer[];
  } = {},
) {
  const workspace = options.workspace ?? tempWorkspace();
  const rec = recorder();
  const result = await runTemplateBuild({
    workspace,
    vars: options.vars,
    layers: [
      scriptedAgentLayer(templateScriptedStages(options.faults)),
      inputProviderLayer(new ScriptedInputProvider(options.answers ?? DEFAULT_ANSWERS)),
      journalLayer(),
      rec.layer,
      ...(options.layers ?? []),
    ],
  });
  return { result, ws: new Workspace(workspace), workspace, ...rec };
}
