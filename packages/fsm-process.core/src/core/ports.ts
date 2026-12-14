// The four required ports of the engine. A host gives one adapter of each; the engine refuses to
// start without them. Portable adapters: ./adapters.ts.
import type { Migrate, ProcessBundle } from "../definitions/index.ts";
import type { CleanupHandler, ExitHandler, StateHandler } from "./context.ts";
import type { LoadedTrigger } from "./triggers.ts";

/**
 * Who performs an act, as the host identifies it: a person, an agent, a service (an agent call
 * acting for the run) or the autopilot (the scripted answerer).
 */
export type Actor = {
  kind: "person" | "agent" | "service" | "autopilot";
  id: string;
  name?: string;
};

/** The acts the engine checks before doing them. `process.start` may be narrowed by name. */
export type Act =
  | "process.start"
  | `process.start:${string}`
  | "process.publish"
  | "run.read"
  | "run.answer"
  | "run.debug"
  | "run.control"
  | "run.change"
  | "run.restore"
  | "run.migrate"
  | "run.cancel"
  | "run.terminate";

/** What an act is performed on: the host, a process (by name) or a run (by id). */
export type AccessTarget = { process?: string; run?: string };

/** The host's answer to who may do what. The engine owns no users or roles. */
export type AccessPolicy = {
  can(actor: Actor, act: Act, target: AccessTarget): boolean | Promise<boolean>;
  hasRole(actor: Actor, role: string, run: string): boolean | Promise<boolean>;
};

/** An act the access policy answered: who, what, on what, when (the engine clock's ms). */
export type AuditRecord = {
  actor: Actor;
  act: Act;
  target: AccessTarget;
  at: number;
  /** Why it was refused, when it was. */
  detail?: string;
};

/**
 * The host's audit log (optional port). Refused acts always go here; accepted ones too, when the
 * host listens. Acts that change a run are also recorded in its history, with their actor.
 */
export type AuditPort = {
  refused(record: AuditRecord): void | Promise<void>;
  accepted?(record: AuditRecord): void | Promise<void>;
};

/** Where the engine reads the time and is woken for its earliest timer. */
export type Clock = {
  /** Milliseconds since the epoch. */
  now(): number;
  /** Arms the one alarm at `at` (replacing any earlier one); `undefined` clears it. */
  setAlarm(at: number | undefined): void;
  /** Called when the alarm comes due; returns an unsubscribe. */
  onAlarm(handler: () => void): () => void;
};

/**
 * The part of a `FilesApi` (`@statewalker/webrun-files`) the engine uses: any FilesApi is one.
 * Paths are absolute (`/run/root/log/…`).
 */
export type RunFiles = {
  read(path: string, options?: { start?: number; length?: number }): AsyncIterable<Uint8Array>;
  write(path: string, content: Iterable<Uint8Array> | AsyncIterable<Uint8Array>): Promise<void>;
  list(
    path: string,
    /**
     * `stats: false`: names and kinds are enough (a store that stats each file to give its size
     * and time may skip it: statewalker-fsm#231).
     */
    options?: { recursive?: boolean; stats?: boolean },
  ): AsyncIterable<{ name: string; path: string; kind: "file" | "directory" }>;
  exists(path: string): Promise<boolean>;
  remove(path: string): Promise<boolean>;
};

/** Where the host keeps its run repositories. */
export type RunStore = {
  files: RunFiles;
  /**
   * Appends `bytes` to the file at `path`, creating it. Optional: without it, log chunks are
   * rewritten whole on each entry (fine for small or in-memory stores, quadratic for large chunks).
   */
  append?(path: string, bytes: Uint8Array): Promise<void>;
};

/** A run's lease, held by one host: while it holds it, only that host advances the run. */
export type RunLease = {
  readonly run: string;
  /** False once the lease is released or lost (it expired and may be taken over): stop advancing. */
  readonly held: boolean;
  /** Called once if the lease is lost while held (not on release); returns an unsubscribe. */
  onLost(handler: () => void): () => void;
  /** Gives the lease up; another host may take the run at once. */
  release(): Promise<void>;
};

/**
 * Who may advance a run: a lease per run (a renewed lease file on Node, a Web Lock in the browser,
 * the run's Durable Object on workerd). A locked run may be read by anyone, never advanced by
 * another host. Optional: a host that is the only one advancing its runs needs none.
 */
export type RunLock = {
  /** Takes the run's lease; undefined while another holder has it. */
  acquire(run: string): Promise<RunLease | undefined>;
};

/** Another host holds the run's lease: the run may be read, not advanced here. */
export class RunLockedError extends Error {
  readonly run: string;
  constructor(run: string) {
    super(`run ${run} is advanced by another host (its lease is held); it can only be read`);
    this.name = "RunLockedError";
    this.run = run;
  }
}

import type { StepBudget } from "./budgets.ts";

/** The code of a process bundle: what its generated entry exports. */
export type ProcessModule = {
  /** The exports of `triggers/`, as the engine evaluates them. */
  triggers: Record<string, LoadedTrigger>;
  handlers: Record<string, Record<string, StateHandler>>;
  /** The exports of `exits/`: each state's exit handler, by state. */
  exits: Record<string, ExitHandler>;
  /** The exports of `cleanups/`: the process's cleanup kinds, by kind. */
  cleanups: Record<string, CleanupHandler>;
  scripted: Record<string, unknown>;
  /** The `migrate` of each migration step that has code, by step id (definitions/migrations.ts). */
  migrations?: Record<string, Migrate>;
};

export type LoadedProcess = { bundle: ProcessBundle; module: ProcessModule };

/** Turns a process bundle, named by its definition hash, into its code. */
export type ProcessLoader = {
  load(hash: string): Promise<LoadedProcess>;
  /**
   * The step budget this loader enforces on every call of the code it loads (statewalker-fsm
   * #115): a call that exceeds it is stopped and rejects with a `StepBudgetError`. Absent: none,
   * as when the code runs in the engine's own isolate, where nothing can stop it.
   */
  readonly budget?: StepBudget;
};

/** The required ports. */
export type Ports = {
  runStore: RunStore;
  clock: Clock;
  loader: ProcessLoader;
  policy: AccessPolicy;
};

export const REQUIRED_PORTS = ["runStore", "clock", "loader", "policy"] as const;

/** The required ports missing from `ports`. */
export function missingPorts(ports: Partial<Ports>): string[] {
  return REQUIRED_PORTS.filter((name) => !ports[name]);
}
