// The engine: runs processes through the gate on the four required ports.
import { EventBus } from "./bus.ts";
import type { EngineEvents } from "./events.ts";
import { Gate, type HeldProposal } from "./gate.ts";
import { Instance, type InstanceEnd } from "./instance.ts";
import { type Actor, missingPorts, type Ports } from "./ports.ts";

/** Plugs into the engine through its bus and ports (the history writer is one). */
export type Extension = (engine: Engine) => void;

export type EngineOptions = Ports & { extensions?: Extension[] };

export class EngineConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EngineConfigError";
  }
}

/** An act the access policy refused. */
export class AccessDeniedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AccessDeniedError";
  }
}

export type StartOptions = {
  /** The definition hash of the process to run. */
  process: string;
  /** Who starts it: the run's owner. */
  actor: Actor;
  /** The root instance's initial variables. */
  parameters?: Record<string, unknown>;
  /** The run's id; a random UUID when absent. */
  runId?: string;
  /** The handler layers that run, in order; all of the bundle's when absent. */
  layers?: string[];
};

/** The gate controls of a run, for debugging: hold, release, step and force. */
export type RunControl = {
  readonly isHeld: boolean;
  readonly held: HeldProposal[];
  hold(): void;
  release(): void;
  step(): Promise<boolean>;
  /** Commits `event` in the root instance without a trigger proposing it. */
  force(
    event: string,
    options: { actor: Actor; facts?: Record<string, unknown> },
  ): Promise<boolean>;
};

/** A started run, as its host sees it. */
export type RunHandle = {
  readonly id: string;
  readonly owner: Actor;
  readonly control: RunControl;
  /** The root instance's active path; empty once it ended. */
  activePath(): string[];
  /** Resolves when the root instance ends. */
  readonly finished: Promise<InstanceEnd>;
};

export type Engine = {
  readonly ports: Ports;
  readonly bus: EventBus<EngineEvents>;
  start(options: StartOptions): Promise<RunHandle>;
};

export function createEngine(options: EngineOptions): Engine {
  const missing = missingPorts(options);
  if (missing.length) {
    throw new EngineConfigError(`the engine needs the required ports: ${missing.join(", ")}`);
  }
  const { runStore, clock, loader, policy } = options;
  const ports: Ports = { runStore, clock, loader, policy };
  const bus = new EventBus<EngineEvents>();

  async function start(start: StartOptions): Promise<RunHandle> {
    const process = await loader.load(start.process);
    const name = process.bundle.manifest.name;
    if (!(await policy.can(start.actor, "process.start", { process: name }))) {
      throw new AccessDeniedError(`${start.actor.kind}:${start.actor.id} may not start ${name}`);
    }
    const run = start.runId ?? crypto.randomUUID();
    const variables = structuredClone(start.parameters ?? {});
    let step = 0;
    let settle: { resolve(end: InstanceEnd): void; reject(error: unknown): void } | undefined;
    const finished = new Promise<InstanceEnd>((resolve, reject) => {
      settle = { resolve, reject };
    });
    const gate = new Gate({
      onDropped: (instance, proposal) =>
        void bus
          .emit("proposal.dropped", {
            run,
            instance,
            event: proposal.event,
            reason: "its visit or its instance had ended",
          })
          .catch(() => {}),
      onError: (error) => settle?.reject(error),
    });
    const instance = new Instance({
      run,
      id: "root",
      process,
      variables,
      files: runStore.files,
      gate,
      layers: start.layers,
      now: () => clock.now(),
      log: (state, message, data) =>
        void bus
          .emit("log", { run, instance: "root", state, message, ...(data ? { data } : {}) })
          .catch(() => {}),
      onStep: (committed) =>
        bus.emit("step", { run, instance: "root", step: ++step, ...committed }),
      onEnd: async (end) => {
        await bus.emit("instance.ended", { run, instance: "root", ...end });
        settle?.resolve(end);
      },
    });
    await bus.emit("instance.started", {
      run,
      instance: "root",
      process: name,
      hash: process.bundle.manifest.hash,
      variables: structuredClone(variables),
      actor: start.actor,
    });
    await instance.start();
    return {
      id: run,
      owner: start.actor,
      activePath: () => instance.activePath(),
      finished,
      control: {
        get isHeld() {
          return gate.isHeld;
        },
        get held() {
          return gate.held;
        },
        hold: () => gate.hold(),
        release: () => gate.release(),
        step: () => gate.step(),
        force: (event, { actor, facts }) => gate.force(instance, event, actor, facts),
      },
    };
  }

  const engine: Engine = { ports, bus, start };
  for (const extension of options.extensions ?? []) extension(engine);
  return engine;
}
