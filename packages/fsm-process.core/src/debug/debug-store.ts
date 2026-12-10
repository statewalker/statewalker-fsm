// The debug state of a run, kept in the run store beside the run and never in its history
// (statewalker/statewalker-fsm#118): what a debugger set up comes back when a debugger attaches
// again, also on another host after the first one stopped.
//
//   /debug/runs/<run>/control.json         Run control: paused or not, why it stopped, the
//                                          breakpoints with their hits
//   /debug/runs/<run>/sessions/<id>.json   one Debug session: its owner and its settings
//
// Outside the run repository (`/runs/<run>`), so no checkpoint commits it and no alternative
// copies it. Every path, record shape and JSON encoding of this state is this module's alone.
import type { Actor, RunFiles } from "../core/index.ts";
import type { BreakpointState } from "./breakpoints.ts";
import type { Stop } from "./run-control.ts";
import type { PickedState, SessionWindow } from "./sessions.ts";

/** The version of these records: a record of another one is ignored (as if absent). */
export const DEBUG_STATE_LAYOUT = 1;

/** Run control as stored. */
export type StoredControl = {
  layout: typeof DEBUG_STATE_LAYOUT;
  run: string;
  /** A debugger holds the run (paused, or stepping until it stops): it opens paused again. */
  paused: boolean;
  /** Why it stopped, while paused. */
  stopped?: Stop;
  breakpoints: BreakpointState[];
};

/** A Debug session as stored: its owner and settings (its view is computed again). */
export type StoredSession = {
  layout: typeof DEBUG_STATE_LAYOUT;
  id: string;
  run: string;
  owner: Actor;
  /** Higher when attached or changed later: an attach restores the most recently used first. */
  used: number;
  cursor?: string;
  focus?: string;
  picked?: PickedState;
  /** The watches' expressions. */
  watches: string[];
  window: SessionWindow;
};

const ROOT = "/debug/runs";
const CONTROL = "control.json";
const SESSIONS = "sessions";
const SESSION_FILE = /^(.+)\.json$/;
/** A session id names a file: no separators, no dots of its own. */
const isSessionId = (id: string) => /^[A-Za-z0-9_-]{1,128}$/.test(id);

const controlPath = (run: string) => `${ROOT}/${run}/${CONTROL}`;
const sessionsFolder = (run: string) => `${ROOT}/${run}/${SESSIONS}`;
const sessionPath = (run: string, id: string) => `${sessionsFolder(run)}/${id}.json`;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

const encode = (value: StoredControl | StoredSession) =>
  encoder.encode(`${JSON.stringify(value, null, 2)}\n`);

/** A record read and decoded; undefined when absent, of another layout, or not JSON after retries. */
async function readRecord<T extends { layout: number }>(
  files: RunFiles,
  path: string,
): Promise<T | undefined> {
  for (let attempt = 0; ; attempt++) {
    if (!(await files.exists(path))) return undefined;
    let text = "";
    for await (const bytes of files.read(path)) text += decoder.decode(bytes, { stream: true });
    text += decoder.decode();
    try {
      const record = JSON.parse(text) as T;
      return record?.layout === DEBUG_STATE_LAYOUT ? record : undefined;
    } catch {
      // A torn read (a writer rewriting it at that moment): tried again, then dropped. Debug state
      // only helps a debugger; a lost one is set up again, it never stops the run.
      if (attempt >= 5) return undefined;
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
  }
}

/**
 * Writes to one path in order, the latest value winning: while a write runs, newer values replace
 * the one waiting. `flush` resolves once what was given so far is written.
 */
class LatestWriter {
  private pending: Uint8Array | undefined;
  private running: Promise<void> | undefined;

  constructor(
    private readonly files: RunFiles,
    private readonly path: string,
    private readonly idle: () => void,
  ) {}

  write(bytes: Uint8Array): Promise<void> {
    this.pending = bytes;
    if (!this.running) this.running = this.drain();
    return this.flush();
  }

  async flush(): Promise<void> {
    while (this.running) await this.running;
  }

  private async drain() {
    try {
      while (this.pending) {
        const bytes = this.pending;
        this.pending = undefined;
        await this.files.write(this.path, [bytes]).catch(() => {
          // A failed write keeps the previous record: the next change writes again.
        });
      }
    } finally {
      this.running = undefined;
      this.idle();
    }
  }
}

/** The debug state of the runs of one run store. */
export type DebugStore = {
  /** A run's stored Run control; undefined when none was stored. */
  readControl(run: string): Promise<StoredControl | undefined>;
  /** Stores a run's Run control (the latest wins); resolves once written. */
  writeControl(control: Omit<StoredControl, "layout">): Promise<void>;
  /** A run's stored Debug sessions, every owner's. */
  readSessions(run: string): Promise<StoredSession[]>;
  /** Stores a Debug session (the latest wins); resolves once written. */
  writeSession(session: Omit<StoredSession, "layout">): Promise<void>;
  /** Resolves once every write given for the run so far is done. */
  flush(run: string): Promise<void>;
};

export function debugStore(files: RunFiles): DebugStore {
  const writers = new Map<string, LatestWriter>();
  const writerOf = (path: string) => {
    let writer = writers.get(path);
    if (!writer) {
      writer = new LatestWriter(files, path, () => {
        if (writers.get(path) === writer) writers.delete(path);
      });
      writers.set(path, writer);
    }
    return writer;
  };
  return {
    readControl: (run) => readRecord<StoredControl>(files, controlPath(run)),
    writeControl: (control) =>
      writerOf(controlPath(control.run)).write(
        encode({ layout: DEBUG_STATE_LAYOUT, ...structuredClone(control) }),
      ),
    async readSessions(run) {
      const folder = sessionsFolder(run);
      if (!(await files.exists(folder))) return [];
      const out: StoredSession[] = [];
      for await (const entry of files.list(folder)) {
        const id = entry.kind === "file" ? SESSION_FILE.exec(entry.name)?.[1] : undefined;
        if (id === undefined || !isSessionId(id)) continue;
        const session = await readRecord<StoredSession>(files, sessionPath(run, id));
        if (session && session.id === id && session.run === run) out.push(session);
      }
      return out;
    },
    writeSession(session) {
      if (!isSessionId(session.id)) {
        return Promise.reject(new RangeError(`${JSON.stringify(session.id)} is not a session id`));
      }
      return writerOf(sessionPath(session.run, session.id)).write(
        encode({ layout: DEBUG_STATE_LAYOUT, ...structuredClone(session) }),
      );
    },
    async flush(run) {
      const prefix = `${ROOT}/${run}/`;
      await Promise.all(
        [...writers].filter(([path]) => path.startsWith(prefix)).map(([, w]) => w.flush()),
      );
    },
  };
}
