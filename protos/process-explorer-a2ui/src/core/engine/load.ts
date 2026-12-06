// PROTOTYPE generic loader: process package + options → a ProcessEngine with one layer per handler
// kind. Used by the explorer backend and by headless runs alike.

import {
  createActionsLayer,
  createAutopilotLayer,
  createTriggersLayer,
  createUiLayer,
  createVizLayer,
  type UiLayer,
} from "./layers";
import { ProcessEngine } from "./runtime";
import type { ProcessPackage } from "./types";

export type LayerFlags = Partial<
  Record<"viz" | "actions" | "triggers" | "ui" | "autopilot", boolean>
>;

export interface LoadOptions {
  level?: number;
  /** Enabled flags; all on by default except autopilot. */
  layers?: LayerFlags;
  /** Fake latency: units of work → Promise. */
  delay?: (units: number) => Promise<void>;
  autopilotDelay?: () => Promise<void>;
}

export function loadProcess(
  pkg: ProcessPackage,
  { level = 0, layers = {}, delay, autopilotDelay }: LoadOptions = {},
) {
  const h = pkg.handlers;
  const all = [
    createVizLayer(),
    createActionsLayer(h.actions(pkg.createServices({ delay }))),
    createTriggersLayer(h.triggers),
    createUiLayer({ ui: h.ui, intents: h.intents }),
    createAutopilotLayer({
      script: h.autopilot,
      intents: h.intents,
      delay: autopilotDelay,
      enabled: false,
    }),
  ];
  for (const layer of all)
    if (layer.id in layers) layer.enabled = Boolean(layers[layer.id as keyof LayerFlags]);
  return new ProcessEngine({ level: pkg.levels[level], layers: all });
}

/** The UI layer of an engine built by `loadProcess`. */
export const uiLayerOf = (engine: ProcessEngine) => engine.layer("ui") as UiLayer;

/** Run a package headless to its end. Resolves with the engine; rejects if it stalls past `timeout`. */
export async function runToEnd(pkg: ProcessPackage, options: LoadOptions = {}, timeout = 5000) {
  const engine = loadProcess(pkg, {
    ...options,
    layers: { viz: false, ui: false, ...options.layers },
  });
  engine.start(pkg.newWorld());
  let timer: ReturnType<typeof setTimeout> | undefined;
  const root = engine.root;
  if (!root) throw new Error("not started");
  await Promise.race([
    root.done,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(`stalled at ${root.path.join(" › ")}`)), timeout);
    }),
  ]);
  clearTimeout(timer);
  return engine;
}
