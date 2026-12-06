// PROTOTYPE generic loader: process package + options → a ProcessEngine with one layer per handler
// kind. Used by the explorer page and by headless runs alike.

import {
  createActionsLayer,
  createAutopilotLayer,
  createTriggersLayer,
  createUiLayer,
  createVizLayer,
} from "./layers.js";
import { ProcessEngine } from "./runtime.js";

/**
 * @param pkg      { levels, newWorld, createServices, handlers: { actions, triggers, ui, intents, autopilot } }
 * @param options  { level: index, layers: { viz, actions, triggers, ui, autopilot } (enabled flags;
 *                   all on by default except autopilot),
 *                   delay: units → Promise (fake latency), autopilotDelay: () → Promise }
 */
export function loadProcess(pkg, { level = 0, layers = {}, delay, autopilotDelay } = {}) {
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
  for (const layer of all) if (layer.id in layers) layer.enabled = layers[layer.id];
  const engine = new ProcessEngine({ level: pkg.levels[level], layers: all });
  engine.pkg = pkg;
  return engine;
}

/** Run a package headless to its end. Resolves with the engine; rejects if it stalls past `timeout`. */
export async function runToEnd(pkg, options = {}, timeout = 5000) {
  const engine = loadProcess(pkg, {
    ...options,
    layers: { viz: false, ui: false, ...options.layers },
  });
  engine.start(pkg.newWorld());
  let timer;
  await Promise.race([
    engine.root.done,
    new Promise(
      (_, reject) =>
        (timer = setTimeout(
          () => reject(new Error(`stalled at ${engine.root.path.join(" › ")}`)),
          timeout,
        )),
    ),
  ]);
  clearTimeout(timer);
  return engine;
}
