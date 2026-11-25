// PROTOTYPE generic layers. Each turns a map of per-state handlers into a layer the engine runs.
// None touches the DOM and none knows the process: the process package supplies the maps.
//
//   actions   { [stateKey]: async (scope) => result }        work on data; posts signal "done" { result }
//   triggers  { [stateKey]: (signal, scope) => { event, facts } | undefined }   signals → events
//   ui        { [stateKey]: [(scope) => ({ title, stop?, render(mount) })] }    widgets while active
//   intents   { [name]: (world, ...args) => { facts } | { error } | void }      what a user can do
//   autopilot { [stateKey]: ({ world, visit, act }) => void }                   a scripted user

/** Run `intents[name]` on the world and post it to the state as signal "intent". */
export function performIntent(scope, intents, name, args) {
  const result = intents[name](scope.world, ...args);
  if (!result?.error) scope.signal("intent", { name, args, result });
  scope.changed();
  return result;
}

/** Actions: the work of each leaf state. Its result goes out as signal "done", an error as "error". */
export function createActionsLayer(actions) {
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
              } catch (error) {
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
export function createTriggersLayer(triggers) {
  return {
    id: "triggers",
    label: "Triggers",
    description: "Turn signals (an action's result, a user's decision) into events, with the facts behind them.",
    enabled: true,
    handlersFor: (s) =>
      triggers[s.key]
        ? [
            () =>
              s.onSignal((signal) => {
                const out = triggers[s.key](signal, s);
                if (out?.event) s.emit(out.event, out.facts);
              }),
          ]
        : [],
  };
}

/** UI: mounts the state's widgets while it is active. The page renders `layer.mounted`. */
export function createUiLayer({ ui, intents }) {
  let seq = 0;
  const layer = {
    id: "ui",
    label: "UI",
    description: "Show each state's widgets and forms while the state is active; user input becomes intents.",
    enabled: true,
    mounted: [], // { id, run, stateKey, title, stop, render(mount), intent(name, ...args) }
    handlersFor: (s) =>
      ui[s.key]
        ? [
            () => {
              const mine = ui[s.key].map((widget) => ({
                id: `w${++seq}`,
                run: s.run,
                stateKey: s.key,
                ...widget(s),
                intent: (name, ...args) => performIntent(s, intents, name, args),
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
export function createAutopilotLayer({ script, intents, delay = () => Promise.resolve(), enabled = true }) {
  const visits = new WeakMap(); // world → { stateKey: count }
  return {
    id: "autopilot",
    label: "Autopilot",
    description: "Automatic execution: a scripted user answers every user stop through the intents.",
    enabled,
    handlersFor: (s) =>
      script[s.key]
        ? [
            async () => {
              await s.await(delay());
              const count = visits.get(s.world) ?? {};
              visits.set(s.world, count);
              count[s.key] = (count[s.key] ?? 0) + 1;
              script[s.key]({ world: s.world, visit: count[s.key], act: (name, ...args) => performIntent(s, intents, name, args) });
            },
          ]
        : [],
  };
}

/** Visualization: which states are lit on the chart, and the trail of entries. */
export function createVizLayer() {
  return {
    id: "viz",
    label: "Process chart",
    description: "Draw the FSM as nested state panels, light the active states, show each state's data.",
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

/**
 * Debugger: installs the gate on every run, so proposed events wait as `pending` until released.
 * Modes: `step` holds every event, `selected` only in the selected run, `watch` holds nothing.
 * Switching it off releases everything it holds.
 */
export function createDebuggerLayer() {
  const layer = {
    id: "debugger",
    label: "Debugger",
    description: "Hold each proposed event until you release it; list every possible event and its condition.",
    enabled: true,
    mode: "step",
    handlersFor: (s) =>
      s.path.length === 1
        ? [
            () => {
              const run = s.run;
              run.gate = () => layer.mode === "step" || (layer.mode === "selected" && s.explorer.selectedRunId === run.id);
              return () => {
                run.gate = undefined;
                for (const p of [...run.pending]) run.commit(p);
              };
            },
          ]
        : [],
  };
  return layer;
}
