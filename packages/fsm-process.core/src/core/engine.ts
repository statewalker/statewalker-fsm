// The engine: runs processes through the gate on the four required ports.
import { EventBus } from "./bus.ts";
import type { EngineEvents } from "./events.ts";
import { Gate, type HeldProposal } from "./gate.ts";
import { Instance, type InstanceEnd, type InstanceState } from "./instance.ts";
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

/** One instance of a run, as a snapshot holds it. */
export type InstanceSnapshot = InstanceState & {
  /** The instance path: `root` for the root instance. */
  instance: string;
  /** The process it runs: its name and definition hash. */
  process: string;
  hash: string;
  /** The run's step counter: the number of the last committed step. */
  step: number;
};

export type ResumeOptions = {
  run: string;
  /** The run's owner, who started it. */
  owner: Actor;
  /** The run's instances, as `snapshot()` gave them. */
  snapshot: InstanceSnapshot[];
  layers?: string[];
};

/** A started run, as its host sees it. */
export type RunHandle = {
  readonly id: string;
  readonly owner: Actor;
  readonly control: RunControl;
  /** The root instance's active path; empty once it ended. */
  activePath(): string[];
  /** The run's instances as they are now, between commits. */
  snapshot(): InstanceSnapshot[];
  /** Resolves when the root instance ends. */
  readonly finished: Promise<InstanceEnd>;
};

export type Engine = {
  readonly ports: Ports;
  readonly bus: EventBus<EngineEvents>;
  start(options: StartOptions): Promise<RunHandle>;
  /** The snapshot of a run this engine advances; undefined once it ended, or for another run. */
  snapshot(run: string): InstanceSnapshot[] | undefined;
  /** Continues a run from its snapshot (a run another engine advanced, then stopped). */
  resume(options: ResumeOptions): Promise<RunHandle>;
};

export function createEngine(options: EngineOptions): Engine {
  const missing = missingPorts(options);
  if (missing.length) {
    throw new EngineConfigError(`the engine needs the required ports: ${missing.join(", ")}`);
  }
  const { runStore, clock, loader, policy } = options;
  const ports: Ports = { runStore, clock, loader, policy };
  const bus = new EventBus<EngineEvents>();
  /** The runs this engine advances, until they end: their snapshots. */
  const live = new Map<string, () => InstanceSnapshot[]>();

  type Launch = {
    run: string;
    owner: Actor;
    hash: string;
    variables: Record<string, unknown>;
    layers?: string[];
    /** The snapshot to resume from; a new run starts when absent. */
    resume?: InstanceSnapshot;
  };

  async function launch(options: Launch): Promise<RunHandle> {
    const process = await loader.load(options.hash);
    const name = process.bundle.manifest.name;
    const { run, variables } = options;
    let step = options.resume?.step ?? 0;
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
      layers: options.layers,
      now: () => clock.now(),
      log: (state, message, data) =>
        void bus
          .emit("log", { run, instance: "root", state, message, ...(data ? { data } : {}) })
          .catch(() => {}),
      onStep: (committed) =>
        bus.emit("step", { run, instance: "root", step: ++step, ...committed }),
      onEnd: async (end) => {
        await bus.emit("instance.ended", { run, instance: "root", ...end });
        live.delete(run);
        settle?.resolve(end);
      },
      onWrite: (path, content) =>
        bus.emit("data.written", { run, instance: "root", path, content }),
    });
    const snapshot = (): InstanceSnapshot[] => [
      { instance: "root", process: name, hash: options.hash, step, ...instance.state() },
    ];
    live.set(run, snapshot);
    if (options.resume) {
      await instance.resume(options.resume);
    } else {
      await bus.emit("instance.started", {
        run,
        instance: "root",
        process: name,
        hash: options.hash,
        variables: structuredClone(variables),
        actor: options.owner,
      });
      await instance.start((visits) =>
        bus.emit("step", {
          run,
          instance: "root",
          step: 0,
          event: "",
          visits,
          source: "start",
          from: [],
          to: instance.activePath(),
        }),
      );
    }
    return {
      id: run,
      owner: options.owner,
      activePath: () => instance.activePath(),
      snapshot,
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

  async function start(start: StartOptions): Promise<RunHandle> {
    const process = await loader.load(start.process);
    const name = process.bundle.manifest.name;
    if (!(await policy.can(start.actor, "process.start", { process: name }))) {
      throw new AccessDeniedError(`${start.actor.kind}:${start.actor.id} may not start ${name}`);
    }
    return launch({
      run: start.runId ?? crypto.randomUUID(),
      owner: start.actor,
      hash: start.process,
      variables: structuredClone(start.parameters ?? {}),
      layers: start.layers,
    });
  }

  async function resume(options: ResumeOptions): Promise<RunHandle> {
    const root = options.snapshot.find((s) => s.instance === "root");
    if (!root) throw new Error(`run ${options.run} has no root instance in its snapshot`);
    if (root.status !== "running") {
      throw new Error(`run ${options.run} has ended (${root.status}): it cannot be resumed`);
    }
    return launch({
      run: options.run,
      owner: options.owner,
      hash: root.hash,
      variables: structuredClone(root.variables),
      layers: options.layers,
      resume: root,
    });
  }

  const engine: Engine = {
    ports,
    bus,
    start,
    resume,
    snapshot: (run) => live.get(run)?.(),
  };
  for (const extension of options.extensions ?? []) extension(engine);
  return engine;
}
