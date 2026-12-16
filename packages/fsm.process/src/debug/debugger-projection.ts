// The debugger's projection as plain functions over the engine API for one actor
// (statewalker/statewalker-root#798): what each panel holds (`DebuggerModels`, `DebuggerContext`)
// for a target and a Debug session, and what each action does, without a view hub, a connection
// or a refresh queue. The debugger's views (debugger-views.ts) serve them over their own hub; a
// host with view objects of its own (the platform's fragment, statewalker-root#786) calls them
// from its view types.

import { ROOT_INSTANCE } from "../core/index.ts";
import { isStamp } from "../history/index.ts";
import { compileCel } from "./cel.ts";
import { cursorBack, cursorForward, lastEntry, type PageReader } from "./cursor-commands.ts";
import {
  DEBUGGER_ACTIONS as A,
  type BreakpointsInput,
  type ConsoleResult,
  type DebuggerContext,
  type DebuggerInstance,
  type DebuggerModels,
  type DebuggerPanel,
  type DebuggerTarget,
  type ExpandInput,
  type ForceInput,
  type PickInput,
  type QueryInput,
  type ReleaseInput,
  type RestartInput,
  type SeekInput,
  type StartInput,
  type StepInput,
  type TreeExpansion,
  type WatchesInput,
  type WindowInput,
} from "./debugger-contract.ts";
import type { ActorApi } from "./engine-api.ts";
import { type InstanceInfo, runTree } from "./run-tree.ts";
import {
  celContextOf,
  type DebugSessionView,
  focusedProcess,
  type SessionChanges,
} from "./sessions.ts";

/** An instance as the chart and the tree show it. */
export const debuggerInstanceOf = (s: InstanceInfo): DebuggerInstance => ({
  instance: s.instance,
  process: s.process,
  hash: s.hash,
  status: s.status,
  path: [...s.machine.path],
  ...(s.parent ? { parent: s.parent } : {}),
});

/** What the connections of one Debug session share beside the session itself (the host keeps it). */
export type DebuggerShared = {
  /** The groups the run tree expands, with the member each page starts after. */
  expanded: Map<string, string | undefined>;
  results: ConsoleResult[];
  /** The run a Start (of a definition) or a Restart from here (of a run) created. */
  started: string | null;
};

/** The panels' models a read gives: every panel but the timeline, read apart (readTimeline). */
export type DebuggerPanelModels = { [P in DebuggerPanel]?: DebuggerModels[P] };

export type DebuggerRead = {
  /** Every panel's `context`, without the host's `problem`. */
  context: Omit<DebuggerContext, "problem">;
  /** Whether the run is live: Run control's acts need it (DebuggerPlace.live). */
  live: boolean;
  models: DebuggerPanelModels;
};

/** Each process's chart by definition hash, read once per hash into `cache`. */
async function chartsOf(
  api: ActorApi,
  hashes: Iterable<string>,
  run: string | undefined,
  cache: Map<string, unknown>,
): Promise<Record<string, unknown>> {
  const all = [...new Set(hashes)];
  for (const hash of all) {
    if (cache.has(hash)) continue;
    const def = await api.definition(hash, run ? { run } : {}).catch(() => undefined);
    if (def) cache.set(hash, def.chart);
  }
  return Object.fromEntries(all.flatMap((h) => (cache.has(h) ? [[h, cache.get(h)]] : [])));
}

/**
 * Reads every panel but the timeline: of a run through the Debug session `session` (the actor's,
 * attached or joined by the host), or of a process definition (no session).
 */
export async function readDebugger(
  api: ActorApi,
  target: DebuggerTarget,
  session: string | undefined,
  shared: DebuggerShared,
  options: { groupPage: number },
  charts: Map<string, unknown> = new Map(),
): Promise<DebuggerRead> {
  if ("process" in target) {
    const def = await api.definition(target.process);
    charts.set(def.hash, def.chart);
    return {
      context: { mode: "definition", process: def.name, live: false },
      live: false,
      models: {
        toolbar: { control: null, started: shared.started, parameters: def.parameters ?? null },
        chart: { instances: [], charts: { [def.hash]: def.chart } },
      },
    };
  }
  const run = target.run;
  if (session === undefined) throw new RangeError("a run is read through a Debug session");
  const info = await api.run(run);
  const view = await api.session(session);
  const control = info.live ? await api.control(run).catch(() => null) : null;
  const behind = view.cursor !== undefined;
  const context: DebuggerRead["context"] = {
    mode: info.live && !behind ? "live" : "recorded",
    process: info.process,
    run,
    session,
    live: info.live,
    cursor: view.cursor,
    stamp: view.stamp,
    focus: view.focus,
    picked: view.picked,
  };
  const page = await api.historyWindow(session);
  const expand = [...shared.expanded.keys()];
  const after = Object.fromEntries(
    [...shared.expanded].flatMap(([k, v]) => (v === undefined ? [] : [[k, v]])),
  );
  // Every instance's place, without its data (#279): the tree, and the chart's tokens.
  const index = await api.instanceIndex(
    run,
    behind && view.cursor !== undefined ? { at: view.cursor } : {},
  );
  const tree = runTree(index, { expand, after, limit: options.groupPage });
  const pickedInstance = view.picked?.instance ?? ROOT_INSTANCE;
  // The chart draws the picked instance's process, a token per instance at its active state:
  // the root, the picked one and those with an active path.
  const instances = index
    .filter(
      (i) => i.instance === ROOT_INSTANCE || i.instance === pickedInstance || i.machine.path.length,
    )
    .map(debuggerInstanceOf);
  const chartsByHash = await chartsOf(
    api,
    instances.map((i) => i.hash),
    run,
    charts,
  );
  const picked = view.instances.find((i) => i.instance === pickedInstance);
  return {
    context,
    live: info.live,
    models: {
      toolbar: { control, started: shared.started },
      history: { entries: page.entries, window: view.window, next: page.next ?? null },
      tree: { tree, expanded: expand },
      chart: { instances, charts: chartsByHash },
      data: {
        instance: picked ? { ...debuggerInstanceOf(picked), variables: picked.variables } : null,
      },
      watches: { watches: view.watches, page: { shown: view.instances.length, total: view.total } },
      breakpoints: { breakpoints: control?.breakpoints ?? [] },
      held: { held: control?.held ?? [] },
      console: { results: [...shared.results] },
    },
  };
}

/**
 * The timeline of a Debug session: read apart from the other panels, since folding the visits open
 * at the window's start can take seconds on a run's first open (statewalker-fsm#246).
 */
export async function readTimeline(
  api: ActorApi,
  session: string,
  options: { maxTracks: number },
): Promise<DebuggerModels["timeline"]> {
  return { timeline: await api.timeline(session, { maxTracks: options.maxTracks }) };
}

/** Where an action acts: the connection's target, its Debug session and whether the run is live. */
export type DebuggerPlace = { target: DebuggerTarget; session?: string; live: boolean };

/**
 * What an action leaves to the host beyond the engine's own state: `session` when the Debug
 * session changed (every connection of the session re-reads), and changes to its DebuggerShared.
 */
export type DebuggerEffect = {
  session?: true;
  started?: string;
  expand?: TreeExpansion;
  collapse?: string;
  result?: ConsoleResult;
  clear?: true;
};

/** Applies an effect to the session's share; true when the session's connections must re-read. */
export function applyDebuggerEffect(shared: DebuggerShared, effect: DebuggerEffect): boolean {
  if (effect.started !== undefined) shared.started = effect.started;
  if (effect.expand) shared.expanded.set(effect.expand.group, effect.expand.after);
  if (effect.collapse !== undefined) shared.expanded.delete(effect.collapse);
  if (effect.result) shared.results.push(effect.result);
  if (effect.clear) shared.results.length = 0;
  return Boolean(
    effect.session ||
      effect.expand ||
      effect.collapse !== undefined ||
      effect.result ||
      effect.clear,
  );
}

const message = (error: unknown) =>
  error instanceof Error ? `${error.name}: ${error.message}` : String(error);

const inputOf = <T>(input: Record<string, unknown>): Partial<T> =>
  (typeof input.value === "object" && input.value !== null ? input.value : {}) as Partial<T>;

type Work = (api: ActorApi, at: Place, input: Record<string, unknown>) => Promise<DebuggerEffect>;

class Place {
  constructor(
    readonly api: ActorApi,
    readonly place: DebuggerPlace,
  ) {}

  get run(): string | undefined {
    return "run" in this.place.target ? this.place.target.run : undefined;
  }

  /** The run this connection debugs (refused for a definition). */
  needRun(): string {
    const run = this.run;
    if (!run || !this.place.session) throw new Error("no run: start the definition first");
    return run;
  }

  session(): string {
    this.needRun();
    return this.place.session as string;
  }

  /** Refused unless the run is live. */
  needLive(): string {
    const run = this.needRun();
    if (!this.place.live) throw new Error("the run is not live: it is read-only");
    return run;
  }

  async change(changes: SessionChanges): Promise<DebuggerEffect> {
    await this.api.updateSession(this.session(), changes);
    return { session: true };
  }

  reader(): PageReader {
    const run = this.needRun();
    return (query) => this.api.history(run, query);
  }

  view(): Promise<DebugSessionView> {
    return this.api.session(this.session());
  }
}

/** The instance commands focus on: the picked one, the focus, or the root. */
function focusOf(view: DebugSessionView) {
  const instance =
    view.picked?.instance ??
    (view.focus && focusedProcess(view.focus) === undefined ? view.focus : ROOT_INSTANCE);
  const path = view.instances.find((i) => i.instance === instance)?.machine.path ?? [];
  return { instance, path: [...path] };
}

const none: DebuggerEffect = {};

const seek: Work = async (_api, at, input) => {
  const { stamp } = inputOf<SeekInput>(input);
  if (stamp !== null && !isStamp(stamp)) throw new RangeError("not a stamp");
  return at.change({ cursor: stamp ?? null });
};

const pick: Work = async (api, at, input) => {
  const { instance, state } = inputOf<PickInput>(input);
  if (typeof instance !== "string") throw new RangeError("pick an instance");
  const view = await at.view();
  // An instance out of the session's view (another's focus, past its page) from the index.
  const snapshot =
    view.instances.find((i) => i.instance === instance) ??
    (await api.instanceIndex(at.needRun())).find((i) => i.instance === instance);
  if (!snapshot) throw new RangeError(`no instance ${instance}`);
  // Its innermost active state; an ended instance's own (its process's root state).
  const path = snapshot.machine.path;
  const picked = state ?? path[path.length - 1] ?? snapshot.process;
  return at.change({ picked: { instance, state: picked } });
};

const T = A.toolbar;

/** Each action's work, by panel and action name. */
const WORK: { [P in DebuggerPanel]: Record<string, Work> } = {
  toolbar: {
    [T.step]: async (api, at, input) => {
      const { kind } = inputOf<StepInput>(input);
      const run = at.needRun();
      const view = await at.view();
      if (view.cursor === undefined && at.place.live) {
        const { instance } = focusOf(view);
        await api.step(run, {
          ...(kind ? { kind } : {}),
          ...(kind && kind !== "into" ? { instance } : {}),
        });
        return none;
      }
      const to = await cursorForward(at.reader(), view.cursor ?? view.stamp, {
        ...(kind ? { kind } : {}),
        ...focusOf(view),
      });
      // Past the last step: the live edge of a live run; a finished run stays at its end.
      if (to === undefined && !at.place.live) return none;
      return at.change({ cursor: to ?? null });
    },
    [T.back]: async (_api, at, input) => {
      const { kind } = inputOf<StepInput>(input);
      at.needRun();
      const view = await at.view();
      const to = await cursorBack(at.reader(), view.cursor, {
        ...(kind ? { kind } : {}),
        ...focusOf(view),
      });
      return to !== undefined ? at.change({ cursor: to }) : none;
    },
    [T.continue]: async (api, at) => {
      const run = at.needRun();
      const view = await at.view();
      // Behind the live edge: to it (the end of a finished run), firing nothing.
      if (view.cursor !== undefined) return at.change({ cursor: null });
      if (!at.place.live) throw new Error("the run is not live: it is read-only");
      await api.continue(run);
      return none;
    },
    [T.pause]: async (api, at) => {
      await api.pause(at.needLive());
      return none;
    },
    [T.cancel]: async (api, at) => {
      await api.cancel(at.needLive());
      return none;
    },
    [T.terminate]: async (api, at) => {
      await api.terminate(at.needLive());
      return none;
    },
    [T.restart]: async (api, at, input) => {
      const { runId } = inputOf<RestartInput>(input);
      const run = at.needRun();
      const view = await at.view();
      // At the live edge: the run's last entry.
      const from = view.cursor ?? view.stamp ?? (await lastEntry(at.reader()));
      if (!from) throw new Error("the run has no history yet");
      const alternative = await api.restartFrom(run, {
        at: from,
        ...(typeof runId === "string" ? { runId } : {}),
      });
      return { started: alternative.run };
    },
    [T.start]: async (api, at, input) => {
      const { paused, parameters } = inputOf<StartInput>(input);
      const target = at.place.target;
      if (!("process" in target)) throw new Error("only a definition starts");
      const info = await api.start({
        process: target.process,
        ...(paused ? { paused: true } : {}),
        ...(parameters ? { parameters } : {}),
      });
      return { started: info.run };
    },
  },
  timeline: { [A.timeline.seek]: seek, [A.timeline.pick]: pick },
  history: {
    [A.history.seek]: seek,
    [A.history.window]: (_api, at, input) =>
      at.change({ window: inputOf<WindowInput>(input) as WindowInput }),
  },
  tree: {
    [A.tree.pick]: pick,
    [A.tree.expand]: async (_api, _at, input) => {
      const { group, after } = inputOf<ExpandInput>(input);
      if (typeof group !== "string") throw new RangeError("name a group");
      return { expand: { group, ...(typeof after === "string" ? { after } : {}) } };
    },
    [A.tree.collapse]: async (_api, _at, input) => {
      const { group } = inputOf<ExpandInput>(input);
      return typeof group === "string" ? { collapse: group } : none;
    },
  },
  chart: { [A.chart.pick]: pick },
  data: {},
  watches: {
    [A.watches.set]: async (_api, at, input) => {
      const { watches } = inputOf<WatchesInput>(input);
      if (!Array.isArray(watches) || !watches.every((w) => typeof w === "string")) {
        throw new RangeError("not a list of expressions");
      }
      return at.change({ watches });
    },
  },
  breakpoints: {
    [A.breakpoints.set]: async (api, at, input) => {
      const { breakpoints } = inputOf<BreakpointsInput>(input);
      await api.setBreakpoints(at.needLive(), breakpoints ?? []);
      return none;
    },
  },
  held: {
    [A.held.release]: async (api, at, input) => {
      const { instance } = inputOf<ReleaseInput>(input);
      await api.step(at.needLive(), { ...(typeof instance === "string" ? { instance } : {}) });
      return none;
    },
    [A.held.force]: async (api, at, input) => {
      const { event, instance } = inputOf<ForceInput>(input);
      const run = at.needLive();
      if (typeof event !== "string" || !event) throw new RangeError("name an event");
      await api.force(run, { event, ...(typeof instance === "string" ? { instance } : {}) });
      return none;
    },
  },
  console: {
    [A.console.query]: async (_api, at, input) => {
      const { expression } = inputOf<QueryInput>(input);
      if (typeof expression !== "string") throw new RangeError("not an expression");
      const view = await at.view();
      try {
        const program = compileCel(expression);
        const values = view.instances.map((i) => {
          try {
            return { instance: i.instance, value: program(celContextOf(i)) };
          } catch (error) {
            return { instance: i.instance, error: message(error) };
          }
        });
        return { result: { expression, values } };
      } catch (error) {
        return { result: { expression, error: message(error) } };
      }
    },
    [A.console.clear]: async () => ({ clear: true }),
  },
};

/**
 * Does the work of one action of one panel for the actor `api` is bound to, at `place`; `input` is
 * the action's A2UI input (its `value` holds the contract's input type). Throws when the action is
 * refused (an unknown action, a bad input, a run that is not live, or the engine's refusal).
 */
export function debuggerAction(
  api: ActorApi,
  place: DebuggerPlace,
  panel: DebuggerPanel,
  action: string,
  input: Record<string, unknown>,
): Promise<DebuggerEffect> {
  const work = Object.hasOwn(WORK[panel] ?? {}, action) ? WORK[panel][action] : undefined;
  if (!work) return Promise.reject(new RangeError(`no action ${panel}.${action}`));
  return work(api, new Place(api, place), input);
}
