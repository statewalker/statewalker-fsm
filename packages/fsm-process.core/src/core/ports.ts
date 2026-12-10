// The four required ports of the engine. A host gives one adapter of each; the engine refuses to
// start without them. Portable adapters: ./adapters.ts.
import type { ProcessBundle } from "../definitions/index.ts";
import type { StateHandler, Trigger } from "./context.ts";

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
    options?: { recursive?: boolean },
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

/** The code of a process bundle: what its generated entry exports. */
export type ProcessModule = {
  triggers: Record<string, Trigger>;
  handlers: Record<string, Record<string, StateHandler>>;
  scripted: Record<string, unknown>;
};

export type LoadedProcess = { bundle: ProcessBundle; module: ProcessModule };

/** Turns a process bundle, named by its definition hash, into its code. */
export type ProcessLoader = {
  load(hash: string): Promise<LoadedProcess>;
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
