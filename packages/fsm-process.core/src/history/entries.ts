// History entries: one ordered list per run, each entry stamped. Stored one JSON object per line.
import type { Actor } from "../core/index.ts";

type Base = {
  /** Unique and ordered across the run: see stamps.ts. */
  stamp: string;
  /** The instance path: `root` for the run's root instance. */
  instance: string;
};

/** An instance started. */
export type StartEntry = Base & {
  type: "start";
  process: string;
  hash: string;
  variables: Record<string, unknown>;
  actor: Actor;
};

/** A committed event: the active path before and after it. */
export type StepEntry = Base & {
  type: "step";
  /** Numbered from the start of the run. */
  step: number;
  event: string;
  /** The states the step entered, with the number of each one's new visit. */
  visits: Record<string, number>;
  facts?: Record<string, unknown>;
  /** `trigger`: proposed by a trigger; `check`: a failed step check; `forced`: by an actor. */
  source: "trigger" | "check" | "forced";
  from: string[];
  to: string[];
  actor?: Actor;
};

/** An instance ended. */
export type EndEntry = Base & {
  type: "end";
  status: "completed" | "failed";
  /** The event that ended it. */
  event: string;
};

export type HistoryEntry = StartEntry | StepEntry | EndEntry;

/** An entry before it is stamped. */
export type UnstampedEntry = HistoryEntry extends infer E
  ? E extends HistoryEntry
    ? Omit<E, "stamp">
    : never
  : never;
