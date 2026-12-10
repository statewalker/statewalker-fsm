// The events of the engine's bus. Each is emitted, and awaited, as it happens: a listener (the
// history writer) has handled it before the run moves on.
import type { Actor } from "./ports.ts";

export type EngineEvents = {
  /** An instance started (the root instance of a new run). */
  "instance.started": {
    run: string;
    instance: string;
    process: string;
    hash: string;
    variables: Record<string, unknown>;
    actor: Actor;
  };
  /** The gate committed an event: the instance moved from one active path to another. */
  step: {
    run: string;
    instance: string;
    /** Numbered from the start of the run. */
    step: number;
    event: string;
    /** The states the step entered, with the number of each one's new visit. */
    visits: Record<string, number>;
    facts?: Record<string, unknown>;
    /**
     * `start`: step 0, entering the first states; `trigger`: proposed by a trigger; `check`: a
     * failed step check; `forced`: by an actor.
     */
    source: "start" | "trigger" | "check" | "forced";
    from: string[];
    to: string[];
    actor?: Actor;
  };
  /** An instance ended. */
  "instance.ended": {
    run: string;
    instance: string;
    status: "completed" | "failed";
    event: string;
  };
  /** A file of an instance's own data was written (`content`) or removed (`null`). */
  "data.written": { run: string; instance: string; path: string; content: string | null };
  /** A run commit was made: the run's repository now holds everything up to `stamp`. */
  "run.committed": { run: string; commit: string; stamp: string };
  /** A proposal was dropped: its visit had ended, or the instance had. */
  "proposal.dropped": { run: string; instance: string; event: string; reason: string };
  /** A line a state handler or trigger logged. */
  log: {
    run: string;
    instance: string;
    state: string[];
    message: string;
    data?: Record<string, unknown>;
  };
};
