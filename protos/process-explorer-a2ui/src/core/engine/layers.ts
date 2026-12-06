// PROTOTYPE generic layers. Each turns a map of per-state handlers into a layer the engine runs.
// None renders anything and none knows the process: the process package supplies the maps.
//
//   actions   { [stateKey]: async (scope) => result }        work on data; posts signal "done" { result }
//   triggers  { [stateKey]: (signal, scope) => { event, facts } | undefined }   signals → events
//   ui        { [stateKey]: WidgetDef[] }                    widgets mounted while the state is active
//   intents   { [name]: (world, ...args) => { facts } | { error } | void }      what a user can do
//   autopilot { [stateKey]: ({ world, visit, act }) => void }                   a scripted user
// biome-ignore-all lint/suspicious/noExplicitAny: scopes are the runtime's open-ended handler scope

import type { Layer, Run } from "./runtime";
import type { Intent, IntentResult, ProcessPackage, WidgetDef } from "./types";

/** Run `intents[name]` on the world and post it to the state as signal "intent". */
export function performIntent(
  scope: any,
  intents: Record<string, Intent>,
  name: string,
  args: unknown[],
): IntentResult {
  const intent = intents[name] as (world: unknown, ...a: unknown[]) => IntentResult;
  if (!intent) return { error: `Unknown intent "${name}"` };
  const result = intent(scope.world, ...args) ?? undefined;
  if (!result?.error) scope.signal("intent", { name, args, result });
  scope.changed();
  return result;
}

/** Actions: the work of each leaf state. Its result goes out as signal "done", an error as "error". */
export function createActionsLayer(actions: Record<string, (s: any) => Promise<unknown>>): Layer {
  return {
    id: "actions",
    label: "Actions",
    description: "Run each state's operations on data. They report results; they decide nothing.",
    enabled: true,
    handlersFor: (s) =>
      s.isLeaf && actions[s.key]
        ? [
            async () => {
              try {
                s.signal("done", { result: await actions[s.key](s) });
              } catch (error: any) {
                if (error?.name === "AbortError") return;
                s.run.note("error", `${s.key}: ${error.message}`);
                s.signal("error", { error: error.message });
              }
            },
          ]
        : [],
  };
}

/** Triggers: map the state's signals onto events. Switched on late, they replay earlier signals. */
export function createTriggersLayer(triggers: ProcessPackage["handlers"]["triggers"]): Layer {
  return {
    id: "triggers",
    label: "Triggers",
    description:
      "Turn signals (an action's result, a user's decision) into events, with the facts behind them.",
    enabled: true,
    handlersFor: (s) =>
      triggers[s.key]
        ? [
            () =>
              s.onSignal((signal: any) => {
                const out = triggers[s.key](signal, s);
                if (out?.event) s.emit(out.event, out.facts);
              }),
          ]
        : [],
  };
}

/** A widget mounted while its state is active. The view decides how to show it. */
export interface Mount {
  id: string;
  run: Run;
  stateKey: string;
  widget: WidgetDef;
  intent(name: string, ...args: unknown[]): IntentResult;
}

export interface UiLayer extends Layer {
  mounted: Mount[];
}

/** UI: mounts the state's widgets while it is active. */
export function createUiLayer({
  ui,
  intents,
}: {
  ui: Record<string, WidgetDef[]>;
  intents: Record<string, Intent>;
}): UiLayer {
  let seq = 0;
  const layer: UiLayer = {
    id: "ui",
    label: "UI",
    description:
      "Show each state's widgets and forms while the state is active; user input becomes intents.",
    enabled: true,
    mounted: [],
    handlersFor: (s) =>
      ui[s.key]
        ? [
            () => {
              const mine: Mount[] = ui[s.key].map((widget) => ({
                id: `w${++seq}`,
                run: s.run,
                stateKey: s.key,
                widget,
                intent: (name: string, ...args: unknown[]) => performIntent(s, intents, name, args),
              }));
              layer.mounted.push(...mine);
              s.changed();
              return () => {
                layer.mounted = layer.mounted.filter((m) => !mine.includes(m));
                s.changed();
              };
            },
          ]
        : [],
  };
  return layer;
}

/** Autopilot: a scripted user acting through the same intents as the UI. */
export function createAutopilotLayer({
  script,
  intents,
  delay = () => Promise.resolve(),
  enabled = true,
}: {
  script: ProcessPackage["handlers"]["autopilot"];
  intents: Record<string, Intent>;
  delay?: () => Promise<void>;
  enabled?: boolean;
}): Layer {
  const visits = new WeakMap<object, Record<string, number>>();
  return {
    id: "autopilot",
    label: "Autopilot",
    description:
      "Automatic execution: a scripted user answers every user stop through the intents.",
    enabled,
    handlersFor: (s) =>
      script[s.key]
        ? [
            async () => {
              await s.await(delay());
              const count = visits.get(s.world) ?? {};
              visits.set(s.world, count);
              count[s.key] = (count[s.key] ?? 0) + 1;
              script[s.key]({
                world: s.world,
                visit: count[s.key],
                act: (name, ...args) => performIntent(s, intents, name, args),
              });
            },
          ]
        : [],
  };
}

/** Visualization: which states are lit on the chart, and the trail of entries. */
export function createVizLayer(): Layer {
  return {
    id: "viz",
    label: "Process chart",
    description:
      "Draw the FSM as nested state panels, light the active states, show each state's data.",
    enabled: true,
    handlersFor: (s) => [
      () => {
        s.run.viz ??= { active: new Set(), trail: [] };
        const viz = s.run.viz;
        viz.active.add(s.key);
        viz.trail.push({ key: s.key, at: Date.now() });
        return () => viz.active.delete(s.key);
      },
    ],
  };
}
