// Debug sessions: one per debugger on a run (spec statewalker-root#650, "Debug objects"). A session
// holds the debugger's cursor (a stamp of the run's history, or none: the run as it is now), its
// focus (an instance, or `process:<name>`), its picked state, its watches (CEL subset) and its
// history window. It is never shown to another debugger: only the actor who attached reads or
// changes it. Moving the cursor restores the run at it, read-only: nothing fires, nothing is
// written (time travel only reads).
import type { Actor, Engine, InstanceSnapshot } from "../core/index.ts";
import { compareInstances, isInstancePath } from "../core/index.ts";
import { isStamp } from "../history/index.ts";
import { type CelProgram, compileCel } from "./cel.ts";
import type { DebugStore, StoredSession } from "./debug-store.ts";
import type { RestoredRuns } from "./ended-runs.ts";
import type { InstanceInfo } from "./run-tree.ts";

const PROCESS_FOCUS = "process:";

/** The focus on every instance of a process. */
export const processFocus = (name: string) => `${PROCESS_FOCUS}${name}`;

/** The process a focus names; undefined when it names an instance. */
export const focusedProcess = (focus: string): string | undefined =>
  focus.startsWith(PROCESS_FOCUS) ? focus.slice(PROCESS_FOCUS.length) : undefined;

/**
 * The entries a session's History shows: after `since`, at most `limit` of them; or, following the
 * run, its last `limit` entries.
 */
export type SessionWindow = { since?: string; limit?: number } | { follow: true; limit?: number };

/** A state the debugger picked (to show its data, its chart node). */
export type PickedState = { instance: string; state: string };

/** What a debugger changes in its session; `null` clears a field. */
export type SessionChanges = {
  /** A stamp of the run's history: the session sees the run as it was there. */
  cursor?: string | null;
  /** An instance path, or `process:<name>` (every instance of that process). */
  focus?: string | null;
  picked?: PickedState | null;
  /** The watches' expressions (CEL subset), replacing the previous ones. */
  watches?: string[];
  window?: SessionWindow;
};

/** A watch's value in one instance: its value, or why it has none. */
export type WatchValue = { instance: string; value?: unknown; error?: string };

export type WatchView = { expression: string; values: WatchValue[] };

/** A Debug session as its debugger sees it: its settings and the run at its cursor. */
export type DebugSessionView = {
  id: string;
  run: string;
  /** The cursor as set; absent: the session follows the run as it is now. */
  cursor?: string;
  /** The last history entry folded in at the cursor (at the end of an ended run without one). */
  stamp?: string;
  focus?: string;
  picked?: PickedState;
  window: SessionWindow;
  /**
   * The instances in focus (all without a focus) at the cursor, a page of them (#279): the first
   * `SESSION_INSTANCES` in instance order, and the picked one when it is in focus beyond them.
   */
  instances: InstanceSnapshot[];
  /** How many instances are in focus. */
  total: number;
  /** Each watch evaluated in each instance in focus, at the cursor. */
  watches: WatchView[];
};

/** A session id that names no session of this actor (detached, or another debugger's). */
export class UnknownSessionError extends Error {
  readonly session: string;
  constructor(session: string) {
    super(`no debug session ${session}`);
    this.name = "UnknownSessionError";
    this.session = session;
  }
}

/** The instances in focus a session's view gives at most, the picked one aside (#279). */
export const SESSION_INSTANCES = 100;

/** What a session's view asks of the run: its focus, its picked instance, a page's size. */
export type InstanceSelection = { focus?: string; picked?: string; limit: number };

/** Whether an instance is in a focus (every instance without one). */
export const inFocus = (
  focus: string | undefined,
  i: Pick<InstanceInfo, "instance" | "process">,
) =>
  focus === undefined
    ? true
    : focusedProcess(focus) !== undefined
      ? i.process === focusedProcess(focus)
      : i.instance === focus;

/**
 * The instances a view shows out of `all`: those in focus in instance order, the first `limit`
 * of them and the picked one when it is in focus further on; and how many are in focus.
 */
export function selectInstances<T extends Pick<InstanceInfo, "instance" | "process">>(
  all: T[],
  selection: InstanceSelection,
): { chosen: T[]; total: number } {
  const focused = all
    .filter((i) => inFocus(selection.focus, i))
    .sort((a, b) => compareInstances(a.instance, b.instance));
  const chosen = focused.slice(0, selection.limit);
  const picked = focused.find((i) => i.instance === selection.picked);
  if (picked && !chosen.includes(picked)) chosen.push(picked);
  return { chosen, total: focused.length };
}

/** The window of a new session: following the run, its last 100 entries. */
export const DEFAULT_WINDOW: SessionWindow = { follow: true, limit: 100 };

type Watch = { expression: string; program?: CelProgram; error?: string };

type Session = {
  id: string;
  run: string;
  owner: Actor;
  /** Higher when attached or changed later (see the debug store). */
  used: number;
  cursor?: string;
  focus?: string;
  picked?: PickedState;
  watches: Watch[];
  window: SessionWindow;
};

const VALID_PROCESS_FOCUS = /^process:[A-Za-z0-9_-]+$/;

const sameActor = (a: Actor, b: Actor) => a.kind === b.kind && a.id === b.id;

function checkWindow(window: SessionWindow) {
  const limit = window.limit;
  if (limit !== undefined && (!Number.isInteger(limit) || limit < 1)) {
    throw new RangeError(`a window's limit must be a positive integer, not ${limit}`);
  }
  if ("since" in window && window.since !== undefined && !isStamp(window.since)) {
    throw new RangeError(`${JSON.stringify(window.since)} is not a stamp`);
  }
}

/** The CEL context of an instance: the names breakpoint conditions see. */
export function celContextOf(snapshot: InstanceSnapshot): Record<string, unknown> {
  const path = snapshot.machine.path;
  return {
    instance: snapshot.instance,
    process: snapshot.process,
    path,
    state: path[path.length - 1] ?? "",
    variables: snapshot.variables,
    status: snapshot.status,
    visits: snapshot.visits,
  };
}

/**
 * The run at a session's cursor (or now): the instances a view shows (`selectInstances`), how
 * many are in focus, and the stamp folded in.
 */
export type SessionReader = (
  run: string,
  cursor: string | undefined,
  selection: InstanceSelection,
) => Promise<{ instances: InstanceSnapshot[]; total: number; stamp?: string }>;

/** Where sessions are kept beside their run, to come back at the next attach. */
export type SessionStore = Pick<DebugStore, "readSessions" | "writeSession">;

/** The settings of a stored session, as changes. */
const changesOf = (stored: StoredSession): SessionChanges => ({
  ...(stored.cursor !== undefined ? { cursor: stored.cursor } : {}),
  ...(stored.focus !== undefined ? { focus: stored.focus } : {}),
  ...(stored.picked !== undefined ? { picked: stored.picked } : {}),
  watches: stored.watches,
  window: stored.window,
});

/**
 * The sessions of one engine API: every debugger's, each readable by its owner only. With a
 * store, each is kept beside its run: an attach restores the actor's most recently used session
 * on the run that is not attached now (detached ones too), with its id and settings.
 */
export class DebugSessions {
  private readonly sessions = new Map<string, Session>();
  /** Stored sessions an attach is restoring: a concurrent attach takes another. */
  private readonly claimed = new Set<string>();
  /** The highest `used` known per run. */
  private readonly used = new Map<string, number>();

  constructor(
    private readonly readAt: SessionReader,
    private readonly store?: SessionStore,
    /** Instances in focus a view gives at most (`SESSION_INSTANCES`). */
    private readonly limit: number = SESSION_INSTANCES,
  ) {}

  async attach(owner: Actor, run: string, changes: SessionChanges = {}): Promise<Session> {
    const stored = this.store ? await this.store.readSessions(run) : [];
    for (const s of stored) this.used.set(run, Math.max(this.used.get(run) ?? 0, s.used));
    const candidates = stored
      .filter(
        (s) => sameActor(s.owner, owner) && !this.sessions.has(s.id) && !this.claimed.has(s.id),
      )
      .sort((a, b) => b.used - a.used);
    for (const c of candidates) this.claimed.add(c.id);
    try {
      let session: Session | undefined;
      for (const candidate of candidates) {
        session = await this.restored(candidate, owner);
        if (session) break;
      }
      session ??= this.fresh(crypto.randomUUID(), run, owner);
      this.apply(session, changes);
      session.used = this.nextUsed(run);
      // The view is computed before the session is kept: a cursor it cannot restore refuses it.
      await this.view(session);
      this.sessions.set(session.id, session);
      await this.save(session);
      return session;
    } finally {
      for (const c of candidates) this.claimed.delete(c.id);
    }
  }

  private fresh(id: string, run: string, owner: Actor): Session {
    return { id, run, owner, used: 0, watches: [], window: { ...DEFAULT_WINDOW } };
  }

  /** A stored session as it was; undefined when it can no longer be restored (then skipped). */
  private async restored(stored: StoredSession, owner: Actor): Promise<Session | undefined> {
    try {
      const session = this.fresh(stored.id, stored.run, owner);
      this.apply(session, changesOf(stored));
      await this.view(session);
      return session;
    } catch {
      return undefined;
    }
  }

  private nextUsed(run: string): number {
    const used = (this.used.get(run) ?? 0) + 1;
    this.used.set(run, used);
    return used;
  }

  private async save(session: Session) {
    if (!this.store) return;
    await this.store.writeSession({
      id: session.id,
      run: session.run,
      owner: { ...session.owner },
      used: session.used,
      ...(session.cursor !== undefined ? { cursor: session.cursor } : {}),
      ...(session.focus !== undefined ? { focus: session.focus } : {}),
      ...(session.picked ? { picked: { ...session.picked } } : {}),
      watches: session.watches.map((w) => w.expression),
      window: { ...session.window },
    });
  }

  /** The actor's session `id`; another's is unknown to it. */
  get(actor: Actor, id: string): Session {
    const session = this.sessions.get(id);
    if (!session || !sameActor(session.owner, actor)) throw new UnknownSessionError(id);
    return session;
  }

  async update(actor: Actor, id: string, changes: SessionChanges): Promise<Session> {
    const session = this.get(actor, id);
    const next: Session = { ...session, watches: [...session.watches] };
    this.apply(next, changes);
    await this.view(next);
    next.used = this.nextUsed(next.run);
    this.sessions.set(id, next);
    await this.save(next);
    return next;
  }

  /** Ends the session here; its stored settings stay for the actor's next attach. */
  detach(actor: Actor, id: string) {
    this.get(actor, id);
    this.sessions.delete(id);
  }

  /** Drops every session of a run (it no longer exists for the API). */
  dropRun(run: string) {
    for (const [id, s] of this.sessions) if (s.run === run) this.sessions.delete(id);
  }

  private apply(session: Session, changes: SessionChanges) {
    if (changes.cursor !== undefined) {
      if (changes.cursor === null) delete session.cursor;
      else if (!isStamp(changes.cursor)) {
        throw new RangeError(`${JSON.stringify(changes.cursor)} is not a stamp`);
      } else session.cursor = changes.cursor;
    }
    if (changes.focus !== undefined) {
      if (changes.focus === null) delete session.focus;
      else if (!isInstancePath(changes.focus) && !VALID_PROCESS_FOCUS.test(changes.focus)) {
        throw new RangeError(
          `${JSON.stringify(changes.focus)} is neither an instance path nor process:<name>`,
        );
      } else session.focus = changes.focus;
    }
    if (changes.picked !== undefined) {
      if (changes.picked === null) delete session.picked;
      else {
        const { instance, state } = changes.picked;
        if (!isInstancePath(instance) || typeof state !== "string" || !state) {
          throw new RangeError(`${JSON.stringify(changes.picked)} is not a state of an instance`);
        }
        session.picked = { instance, state };
      }
    }
    if (changes.watches !== undefined) {
      session.watches = changes.watches.map((expression) => {
        try {
          return { expression, program: compileCel(expression) };
        } catch (error) {
          return { expression, error: (error as Error).message };
        }
      });
    }
    if (changes.window !== undefined) {
      checkWindow(changes.window);
      session.window = { ...changes.window };
    }
  }

  /** The session as its debugger sees it: the run at its cursor, its watches evaluated. */
  async view(session: Session): Promise<DebugSessionView> {
    const at = await this.readAt(session.run, session.cursor, {
      ...(session.focus !== undefined ? { focus: session.focus } : {}),
      ...(session.picked ? { picked: session.picked.instance } : {}),
      limit: this.limit,
    });
    const instances = at.instances;
    const watches = session.watches.map(({ expression, program, error }) => ({
      expression,
      values: instances.map((i): WatchValue => {
        if (!program) return { instance: i.instance, error: error as string };
        try {
          return { instance: i.instance, value: program(celContextOf(i)) };
        } catch (e) {
          return { instance: i.instance, error: (e as Error).message };
        }
      }),
    }));
    return {
      id: session.id,
      run: session.run,
      ...(session.cursor !== undefined ? { cursor: session.cursor } : {}),
      ...(at.stamp !== undefined ? { stamp: at.stamp } : {}),
      ...(session.focus !== undefined ? { focus: session.focus } : {}),
      ...(session.picked ? { picked: { ...session.picked } } : {}),
      window: { ...session.window },
      // The reader's instances may be shared (an ended run's restore): the view has its own.
      instances: structuredClone(instances),
      total: at.total,
      watches,
    };
  }
}

/**
 * Reads a run at a cursor through its restores (ended-runs.ts); live runs without a cursor,
 * from the engine.
 */
/** How a reader finds the latest state of a run no engine advances, without every snapshot. */
export type LatestInstances = {
  /**
   * Whether the index serves this run's latest view: an ended run, whose last commit holds its
   * last entry. A run stopped between commits is restored whole (its last entry is in its log).
   */
  serves(run: string): Promise<boolean>;
  /** Every instance's process and status (the instance index, #279). */
  index(run: string): Promise<InstanceInfo[]>;
  /** The chosen instances at the run's last entry, and that entry's stamp. */
  instances(run: string, ids: string[]): Promise<{ instances: InstanceSnapshot[]; stamp?: string }>;
};

/**
 * Reads a run at a cursor through its restores (ended-runs.ts); live runs without a cursor, from
 * the engine; another run without a cursor, through `latest` when given: only the instances the
 * view shows are restored (#279).
 */
export function sessionReader(
  engine: Engine,
  restored: RestoredRuns,
  latest?: LatestInstances,
): SessionReader {
  return async (run, cursor, selection) => {
    if (cursor === undefined) {
      const handle = engine.handle(run);
      if (handle) {
        const { chosen, total } = selectInstances(handle.snapshot(), selection);
        return { instances: chosen, total };
      }
      if (latest && (await latest.serves(run))) {
        const { chosen, total } = selectInstances(await latest.index(run), selection);
        const read = await latest.instances(
          run,
          chosen.map((i) => i.instance),
        );
        return { ...read, total };
      }
    }
    try {
      const at = await restored(run, cursor);
      const { chosen, total } = selectInstances(at.instances, selection);
      return { instances: chosen, total, stamp: at.stamp };
    } catch (error) {
      // A cursor before the run's first commit.
      if (cursor !== undefined && /no commit at or before/.test((error as Error).message)) {
        throw new RangeError(`run ${run} has no history at or before ${cursor}`);
      }
      throw error;
    }
  };
}
