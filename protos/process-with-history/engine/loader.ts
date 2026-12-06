// Loads a process from its folder, by convention:
//
//   <dir>/process.fsm.json      the HFSM chart (validated)
//   <dir>/triggers/*.ts         every exported function is a trigger, by its name
//   <dir>/handlers/<layer>/*.ts every export named after a state key (or "all" → "*") is that
//                               layer's handler for the state; layers run in folder-name order
//   <dir>/prompts/<State>.md    the agent prompt of a state; _system.md is the system prompt
//   <dir>/scripted/*.ts         optional stand-ins for agent states, same shape as a layer
//   <dir>/migrations/*.ts       optional: carry dumps of runs made with older definitions over

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type {
  Layer,
  ProcessDefinition,
  ProcessStateConfig,
  StateHandler,
  Trigger,
} from "./types.ts";

const isTs = (f: string) => f.endsWith(".ts") && !f.endsWith(".d.ts") && !f.endsWith(".test.ts");

function tsFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => isTs(f) && statSync(join(dir, f)).isFile())
    .sort()
    .map((f) => join(dir, f));
}

function stateKeys(config: ProcessStateConfig): Set<string> {
  const keys = new Set<string>();
  const walk = (c: ProcessStateConfig) => {
    keys.add(c.key);
    for (const s of c.states ?? []) walk(s);
  };
  walk(config);
  return keys;
}

async function loadLayer(name: string, files: string[], keys: Set<string>): Promise<Layer> {
  const handlers: Record<string, StateHandler> = {};
  for (const file of files) {
    const mod = (await import(pathToFileURL(file).href)) as Record<string, unknown>;
    for (const [exportName, value] of Object.entries(mod)) {
      if (typeof value !== "function") continue;
      const key = exportName === "all" ? "*" : exportName;
      if (key !== "*" && !keys.has(key)) continue; // helpers; the validator reports near-misses
      if (handlers[key]) throw new Error(`Layer ${name}: two handlers for state ${key}`);
      handlers[key] = value as StateHandler;
    }
  }
  return { name, handlers };
}

export async function loadProcess(dir: string): Promise<ProcessDefinition> {
  const root = resolve(dir);
  const chartPath = join(root, "process.fsm.json");
  if (!existsSync(chartPath)) throw new Error(`No process.fsm.json in ${root}`);
  const config = JSON.parse(readFileSync(chartPath, "utf8")) as ProcessStateConfig;
  const keys = stateKeys(config);
  const sources: ProcessDefinition["sources"] = [];

  const triggers: Record<string, Trigger> = {};
  for (const file of tsFiles(join(root, "triggers"))) {
    sources.push({ file, text: readFileSync(file, "utf8"), kind: "trigger" });
    const mod = (await import(pathToFileURL(file).href)) as Record<string, unknown>;
    for (const [name, value] of Object.entries(mod)) {
      if (typeof value !== "function") continue;
      if (triggers[name]) throw new Error(`Trigger ${name} is exported twice`);
      triggers[name] = value as Trigger;
    }
  }

  const layers: Layer[] = [];
  const handlersDir = join(root, "handlers");
  if (existsSync(handlersDir)) {
    for (const layerName of readdirSync(handlersDir).sort()) {
      const layerDir = join(handlersDir, layerName);
      if (!statSync(layerDir).isDirectory()) continue;
      const files = tsFiles(layerDir);
      for (const file of files)
        sources.push({ file, text: readFileSync(file, "utf8"), kind: "handler" });
      layers.push(await loadLayer(layerName.replace(/^\d+[-_]/, ""), files, keys));
    }
  }

  const prompts: Record<string, string> = {};
  const promptsDir = join(root, "prompts");
  if (existsSync(promptsDir))
    for (const f of readdirSync(promptsDir).filter((f) => f.endsWith(".md")))
      prompts[basename(f, ".md")] = readFileSync(join(promptsDir, f), "utf8");

  const scriptedFiles = tsFiles(join(root, "scripted"));
  for (const file of scriptedFiles)
    sources.push({ file, text: readFileSync(file, "utf8"), kind: "scripted" });
  const scripted = scriptedFiles.length
    ? await loadLayer("scripted", scriptedFiles, keys)
    : undefined;

  for (const file of tsFiles(join(root, "lib")))
    sources.push({ file, text: readFileSync(file, "utf8"), kind: "lib" });
  // Migrations are loaded when a dump needs them (engine/migrate.ts); here only for validation.
  for (const file of tsFiles(join(root, "migrations")))
    sources.push({ file, text: readFileSync(file, "utf8"), kind: "migration" });

  return { name: config.key, dir: root, config, triggers, layers, prompts, scripted, sources };
}

/** The trigger name of a state: its `trigger` field, else its key with a lower-case initial. */
export function triggerName(config: ProcessStateConfig): string {
  return config.trigger ?? config.key.charAt(0).toLowerCase() + config.key.slice(1);
}
