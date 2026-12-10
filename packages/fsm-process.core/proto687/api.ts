// The new state API (#687): what process code is given. Nothing here awaits a person, a child, a
// timer or an agent: every wait is data, read synchronously; every write is idempotent.
import type {
  ActionRunRecord,
  AskOverrides,
  InputRequest,
  ShowContent,
  StateInfo,
} from "../src/core/context.ts";
import type { ChildRecord } from "./record.ts";

/** A child as process code sees it: data, never a promise. */
export type ChildState = Readonly<Pick<ChildRecord, "key" | "instance" | "process" | "status" | "event">>;

/** An action as process code sees it: `run` once a person ran it. */
export type ActionState = Readonly<{ label: string; run?: ActionRunRecord }>;

/** Read-only files of the instance. */
export type ReadFiles = {
  read(path: string): Promise<string | undefined>;
  exists(path: string): Promise<boolean>;
};

/** What handlers and triggers both read: the current data of one visit. */
export type StateView = {
  readonly state: StateInfo;
  readonly visit: number;
  readonly item: unknown;
  /** When this visit was entered (stored): handlers use it instead of a wall clock. */
  readonly enteredAt: number;
  readonly variables: Readonly<Record<string, unknown>>;
  readonly files: ReadFiles;
  /** The form `id` of this visit, if opened: its status, and its answer once submitted. */
  form(id: string): InputRequest | undefined;
  action(name: string): ActionState | undefined;
  child(key: string): ChildState | undefined;
  children(): ChildState[];
};

/**
 * A handler's context: the view plus idempotent writers. Every writer is "make it so": called
 * again over the same data it changes nothing.
 */
export type HandlerContext = Omit<StateView, "variables" | "files" | "form" | "action"> & {
  readonly variables: Record<string, unknown>;
  readonly files: ReadFiles & {
    write(path: string, content: string): Promise<void>;
    remove(path: string): Promise<boolean>;
  };
  /** Opens the declared form `asks[id]` (or updates its overrides while open) and returns it. */
  form(id: string, overrides?: AskOverrides): InputRequest;
  /** Offers an action (view `on`, default `actions`) and returns it, with its run once it ran. */
  action(name: string, options?: { label?: string; on?: string }): ActionState;
  /** Spawns a declared process under `key`, once per visit; later calls return the same child. */
  spawn(key: string, process: string, parameters?: Record<string, unknown>, item?: unknown): ChildState;
  /** Shows content under `key` (replaces it). */
  show(key: string, content: ShowContent): void;
  /** The visit's entry time: a handler re-run later sees the same time. */
  now(): number;
};

/** A trigger's context: the view, and the observation time. It cannot write. */
export type TriggerContext = StateView & { now(): number };

/**
 * An event a trigger proposes. `assign` sets variables in the same commit as the transition: how
 * an observed answer becomes the instance's data without a write in the trigger.
 */
export type Proposal = { event: string; assign?: Record<string, unknown>; facts?: Record<string, unknown> };

/** Runs on entry, and again at any time (replay): only "make it so" writes. */
export type Handler = (ctx: HandlerContext) => void | Promise<void>;
/** An observer: a function of the data that proposes an event, or nothing. */
export type Trigger = (
  ctx: TriggerContext,
) => string | Proposal | undefined | Promise<string | Proposal | undefined>;
/** An idempotent action run when its state exits, before the state data of the visit is dropped. */
export type ExitAction = Handler;

/** Style A: handlers, triggers and exit actions, by state key. */
export type ProcessCode = {
  handlers?: Record<string, Handler>;
  triggers?: Record<string, Trigger>;
  exits?: Record<string, ExitAction>;
};

// ---- style B: a state returns its desired state --------------------------------------------

/**
 * Style B: one pure function per state, from the data to what should exist. The engine
 * reconciles it (opens missing forms, withdraws open forms no longer wanted, offers actions,
 * replaces views, spawns missing children, cancels unwanted running ones, sets variables) and
 * commits `event`. Re-evaluated on entry and on every data change.
 */
export type Desired = {
  forms?: Record<string, AskOverrides | true>;
  actions?: Record<string, { label?: string; on?: string } | true>;
  show?: Record<string, ShowContent>;
  spawn?: Record<string, { process: string; parameters?: Record<string, unknown>; item?: unknown }>;
  set?: Record<string, unknown>;
  files?: Record<string, string>;
  event?: string | Proposal;
};
export type StateFn = (view: StateView & { now(): number }) => Desired | undefined | Promise<Desired | undefined>;
export type DesiredCode = { states: Record<string, StateFn> };
