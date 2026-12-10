// OWNER MODULE of the instance record: the one stored shape of the new model (#686 isolation
// rule). Its codec, its paths, its reader/writer and every change to its parts live here; the
// interpreter and the hitl layer change a record only through these functions.
//
// A record is everything a run needs to continue: no continuation, call or closure. The state
// data (forms and views) keeps today's `StateDataRecord` shape, so the hitl/views layer reads it
// unchanged; timers keep today's `Timer` shape.
import type {
  ActionRunRecord,
  AnswerWrite,
  AskOverrides,
  DisplayBlock,
  InputRequest,
  StateDataRecord,
} from "../src/core/context.ts";
import type { Actor } from "../src/core/ports.ts";
import { answerProblem, openRequest, toBlocks } from "../src/core/state-data.ts";
import type { Timer } from "../src/core/timers.ts";
import { canonicalJson } from "../src/definitions/hash.ts";
import type { AskSpec } from "../src/definitions/requests.ts";
import type { Store } from "./store.ts";

export const RECORD_FORMAT = 1;

export type ChildStatus = "new" | "running" | "completed" | "failed" | "cancelled" | "terminated";

/**
 * Option (ii): a cleanup an activation recorded as data, run by the engine when its visit exits.
 * `kind` is a built-in (`removeFolder`, `removeFile`) or a process's `cleanups[kind]`. `done`
 * once it ran: a re-run after a crash skips it.
 */
export type CleanupRecord = {
  state: string;
  visit: number;
  key: string;
  kind: string;
  params: Record<string, unknown>;
  done?: boolean;
};

/**
 * A transition in progress: written before its first exit, so a crash mid-exit resumes it on
 * reload. `done` counts the ops applied (the record's path follows them); `entered` the states
 * entered so far, whose handlers run at the end.
 */
export type TransitionRecord = {
  event: string;
  ops: { op: "enter" | "exit"; state: string }[];
  done: number;
  entered: string[];
  /** How the instance ends once the ops are applied; absent when it rests on a leaf. */
  end?: Exclude<ChildStatus, "new" | "running">;
};

/** A child, as its parent's record holds it: spawned by a visit, under a key of that visit. */
export type ChildRecord = {
  state: string;
  visit: number;
  key: string;
  instance: string;
  process: string;
  status: ChildStatus;
  event?: string;
};

export type InstanceRecord = {
  format: typeof RECORD_FORMAT;
  run: string;
  instance: string;
  process: string;
  status: ChildStatus;
  /** The last committed event. */
  event?: string;
  /** The active states, root first; empty before the start and after the end. */
  path: string[];
  visits: Record<string, number>;
  /** When each active state's visit was entered: a handler's `now()`, and what timers count from. */
  entered: Record<string, number>;
  variables: Record<string, unknown>;
  item?: unknown;
  parent?: { instance: string; state: string; visit: number; key: string };
  /** Forms (`request`) and views with their actions (`view`) of the active visits: today's shape. */
  data: StateDataRecord[];
  timers: Timer[];
  children: ChildRecord[];
  /** The number of children spawned so far (child ids are `<instance>.<n>`). */
  spawned: number;
  /** Option (ii): the cleanups the active visits recorded. */
  cleanups: CleanupRecord[];
  /** The transition in progress, if a commit has not finished. */
  transition?: TransitionRecord;
};

// ---- paths -----------------------------------------------------------------------------------

const base = (run: string, instance: string) => `runs/${run}/instances/${instance}`;
export const recordPath = (run: string, instance: string) => `${base(run, instance)}/record.json`;
export const filePath = (run: string, instance: string, path: string) => {
  if (!path || path.startsWith("/") || path.split("/").includes("..")) {
    throw new Error(`"${path}" is not a path inside the instance's files`);
  }
  return `${base(run, instance)}/data/${path}`;
};

/** The prefix of a folder of the instance's files (everything under it). */
export const folderPrefix = (run: string, instance: string, path: string) =>
  `${filePath(run, instance, path.replace(/\/+$/, ""))}/`;

// ---- codec -----------------------------------------------------------------------------------

export function encodeRecord(record: InstanceRecord): string {
  return `${canonicalJson(record)}\n`;
}

export function decodeRecord(text: string): InstanceRecord {
  const value = JSON.parse(text) as InstanceRecord;
  if (value?.format !== RECORD_FORMAT) throw new Error(`not an instance record: ${text}`);
  return value;
}

// ---- reader / writer -------------------------------------------------------------------------

export function newRecord(
  run: string,
  instance: string,
  process: string,
  variables: Record<string, unknown>,
  extra: Pick<InstanceRecord, "item" | "parent"> = {},
): InstanceRecord {
  return {
    format: RECORD_FORMAT,
    run,
    instance,
    process,
    status: "new",
    path: [],
    visits: {},
    entered: {},
    variables: structuredClone(variables),
    ...(extra.item !== undefined ? { item: structuredClone(extra.item) } : {}),
    ...(extra.parent ? { parent: { ...extra.parent } } : {}),
    data: [],
    timers: [],
    children: [],
    spawned: 0,
    cleanups: [],
  };
}

export async function readRecord(store: Store, run: string, instance: string) {
  const text = await store.get(recordPath(run, instance));
  if (text === undefined) throw new Error(`no instance ${instance} in run ${run}`);
  return decodeRecord(text);
}

/** Writes the record: the checkpoint. Returns whether anything changed. */
export async function writeRecord(store: Store, record: InstanceRecord): Promise<boolean> {
  const path = recordPath(record.run, record.instance);
  const text = encodeRecord(record);
  if ((await store.get(path)) === text) return false;
  await store.put(path, text);
  return true;
}

export async function listRecords(store: Store, run: string): Promise<InstanceRecord[]> {
  const out: InstanceRecord[] = [];
  for (const p of await store.list(`runs/${run}/instances/`)) {
    if (p.endsWith("/record.json")) out.push(decodeRecord((await store.get(p)) as string));
  }
  return out;
}

// ---- parts of a record ------------------------------------------------------------------------

const visitOf = (r: InstanceRecord, state: string) => r.visits[state] ?? 0;

function findData(r: InstanceRecord, state: string, type: "request" | "view", key: string) {
  const visit = visitOf(r, state);
  return r.data.find((d) => d.type === type && d.state === state && d.visit === visit && d.key === key);
}

/** The form `id` of the active visit of `state`, if it was opened. */
export function readForm(r: InstanceRecord, state: string, id: string): InputRequest | undefined {
  const d = findData(r, state, "request", id);
  return d?.type === "request" ? d.request : undefined;
}

/**
 * Opens the form (or, while it is open, sets its overrides): the same call over the same data
 * leaves the record unchanged. An answered form is returned as it is.
 */
export function openForm(
  r: InstanceRecord,
  state: string,
  id: string,
  spec: AskSpec,
  overrides: AskOverrides = {},
): InputRequest {
  const wanted = openRequest(id, spec, overrides);
  const d = findData(r, state, "request", id);
  if (d?.type === "request") {
    if (d.request.status === "open") d.request = wanted;
    return d.request;
  }
  r.data.push({ type: "request", state, visit: visitOf(r, state), key: id, request: wanted });
  return wanted;
}

/** A form the desired state no longer wants: withdrawn while open. */
export function withdrawForm(r: InstanceRecord, state: string, id: string) {
  const d = findData(r, state, "request", id);
  if (d?.type === "request" && d.request.status === "open") d.request.status = "withdrawn";
}

export function formIds(r: InstanceRecord, state: string): string[] {
  const visit = visitOf(r, state);
  return r.data.filter((d) => d.type === "request" && d.state === state && d.visit === visit).map((d) => d.key);
}

/** A submission: the first accepted answer wins; returns why it is refused, if it is. */
export function answerForm(
  r: InstanceRecord,
  state: string,
  id: string,
  write: AnswerWrite,
  actor: Actor,
  at: number,
): string | undefined {
  const d = findData(r, state, "request", id);
  if (d?.type !== "request") return "gone";
  if (d.request.status !== "open") return "stale";
  const problem = answerProblem(d.request, write);
  if (problem) return problem;
  d.request = {
    ...d.request,
    status: write.action === "accept" ? "answered" : "declined",
    answer: structuredClone(write),
    answeredBy: actor,
    answeredAt: at,
  };
  return undefined;
}

function viewOf(r: InstanceRecord, state: string, key: string) {
  let d = findData(r, state, "view", key);
  if (!d) {
    d = { type: "view", state, visit: visitOf(r, state), key, blocks: [] };
    r.data.push(d);
  }
  return d as Extract<StateDataRecord, { type: "view" }>;
}

export function showView(r: InstanceRecord, state: string, key: string, blocks: DisplayBlock[]) {
  viewOf(r, state, key).blocks = structuredClone(blocks);
}
export { toBlocks };

/** Offers an action (idempotent); returns it, with its run once it ran. */
export function offerAction(r: InstanceRecord, state: string, name: string, label: string, on: string) {
  const view = viewOf(r, state, on);
  view.actions ??= {};
  view.actions[name] ??= { label };
  if (view.actions[name].run === undefined) view.actions[name].label = label;
  return view.actions[name];
}

export function readAction(r: InstanceRecord, state: string, name: string) {
  const visit = visitOf(r, state);
  for (const d of r.data) {
    if (d.type === "view" && d.state === state && d.visit === visit && d.actions?.[name]) {
      return d.actions[name];
    }
  }
  return undefined;
}

export function runAction(r: InstanceRecord, state: string, name: string, run: ActionRunRecord) {
  const action = readAction(r, state, name);
  if (!action) return "gone";
  if (action.run) return "stale";
  action.run = structuredClone(run);
  return undefined;
}

/** Drops the state data, timers of a visit that exited; returns its running children. */
export function dropVisit(r: InstanceRecord, state: string): ChildRecord[] {
  const visit = visitOf(r, state);
  r.data = r.data.filter((d) => !(d.state === state && d.visit === visit));
  r.timers = r.timers.filter((t) => t.armingState !== state);
  r.cleanups = r.cleanups.filter((c) => !(c.state === state && c.visit === visit));
  delete r.entered[state];
  return r.children.filter(
    (c) => c.state === state && c.visit === visit && (c.status === "new" || c.status === "running"),
  );
}

export function findChild(r: InstanceRecord, state: string, key: string) {
  const visit = visitOf(r, state);
  return r.children.find((c) => c.state === state && c.visit === visit && c.key === key);
}

export function addChild(r: InstanceRecord, state: string, key: string, process: string): ChildRecord {
  r.spawned += 1;
  const child: ChildRecord = {
    state,
    visit: visitOf(r, state),
    key,
    instance: `${r.instance}.${r.spawned}`,
    process,
    status: "new",
  };
  r.children.push(child);
  return child;
}

export function setChildStatus(r: InstanceRecord, instance: string, status: ChildStatus, event?: string) {
  const c = r.children.find((x) => x.instance === instance);
  if (!c) return;
  c.status = status;
  if (event !== undefined) c.event = event;
}

/** The open requests of a run, as a hitl layer would list them. */
export function openForms(records: InstanceRecord[]) {
  const out: { instance: string; state: string; id: string; request: InputRequest }[] = [];
  for (const r of records) {
    for (const d of r.data) {
      if (d.type === "request" && d.request.status === "open") {
        out.push({ instance: r.instance, state: d.state, id: d.key, request: d.request });
      }
    }
  }
  return out;
}

// ---- cleanups and transitions (exit handling) -------------------------------------------------

/** Records a cleanup of the active visit of `state` under `key`: the same call changes nothing. */
export function recordCleanup(
  r: InstanceRecord,
  state: string,
  key: string,
  kind: string,
  params: Record<string, unknown>,
) {
  const visit = visitOf(r, state);
  const found = r.cleanups.find((c) => c.state === state && c.visit === visit && c.key === key);
  if (found) {
    if (!found.done) Object.assign(found, { kind, params: structuredClone(params) });
    return;
  }
  r.cleanups.push({ state, visit, key, kind, params: structuredClone(params) });
}

/** The cleanups of the active visit of `state` still to run, latest recorded first. */
export function pendingCleanups(r: InstanceRecord, state: string): CleanupRecord[] {
  const visit = visitOf(r, state);
  return r.cleanups.filter((c) => c.state === state && c.visit === visit && !c.done).reverse();
}

export function markCleanupDone(r: InstanceRecord, cleanup: CleanupRecord) {
  const found = r.cleanups.find(
    (c) => c.state === cleanup.state && c.visit === cleanup.visit && c.key === cleanup.key,
  );
  if (found) found.done = true;
}

export function beginTransition(
  r: InstanceRecord,
  event: string,
  ops: TransitionRecord["ops"],
  end?: TransitionRecord["end"],
) {
  r.transition = { event, ops, done: 0, entered: [], ...(end ? { end } : {}) };
}

/** An unwinding: every active state exits, leaf first, and the instance ends `end`. */
export function beginUnwind(r: InstanceRecord, event: string, end: NonNullable<TransitionRecord["end"]>) {
  beginTransition(r, event, [...r.path].reverse().map((state) => ({ op: "exit" as const, state })), end);
}

export function endTransition(r: InstanceRecord) {
  delete r.transition;
}
