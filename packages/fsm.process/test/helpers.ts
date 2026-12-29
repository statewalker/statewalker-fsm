// Test helpers: a one-process library from inline source, and an engine over it.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import {
  type AccessPolicy,
  type Actor,
  type AgentStates,
  type Clock,
  createEngine,
  type EngineEvents,
  type EngineLimits,
  type Extension,
  type FileCeilings,
  filesRunStore,
  importLoader,
  type JobExecutor,
  type ManualClock,
  manualClock,
  type RunStore,
  singleUserPolicy,
  type UploadCheck,
} from "../src/core/index.ts";
import { buildLibrary, type ProcessBundle } from "../src/definitions/index.ts";
import { nodeBundler } from "../src/node/index.ts";

export const user: Actor = { kind: "person", id: "me" };
export const T0 = Date.UTC(2026, 0, 1);
const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

export type StateSpec = Record<string, unknown> & { key: string };

/** A one-process library `P` with the given states, transitions and code files. */
export function library(
  states: StateSpec[],
  transitions: [string, string, string][],
  code: Record<string, string>,
) {
  const files: Record<string, string> = {
    "P/process.json": json({ name: "P", version: 1, description: "A test process." }),
    "P/process.fsm.json": json({
      key: "P",
      description: "The test process.",
      outcome: "Done.",
      transitions,
      states: states.map((s) => ({ description: `${s.key}.`, outcome: "Done.", ...s })),
    }),
  };
  for (const [path, text] of Object.entries(code)) files[`P/${path}`] = text;
  return files;
}

export type EngineSetup = {
  runStore?: RunStore;
  policy?: AccessPolicy;
  clock?: Clock;
  extensions?: (runStore: RunStore) => Extension[];
  /** The agent-states hook (the agents module gives one). */
  agents?: AgentStates;
  uploadCheck?: UploadCheck;
  fileCeilings?: FileCeilings;
  limits?: EngineLimits;
  jobs?: Record<string, JobExecutor>;
};

/** Builds the library, then an engine over it; records its steps and dropped proposals. */
export async function engineFor(files: Record<string, string>, setup: EngineSetup = {}) {
  const built = await buildLibrary(files, { bundler: nodeBundler() });
  if (!built.valid) throw new Error(JSON.stringify(built.issues, null, 2));
  const bundles = new Map<string, ProcessBundle>(built.bundles.map((b) => [b.manifest.hash, b]));
  const runStore = setup.runStore ?? filesRunStore(new MemFilesApi());
  const clock = (setup.clock ?? manualClock(T0)) as ManualClock;
  const loader = importLoader(async (hash) => bundles.get(hash));
  const make = () => {
    const engine = createEngine({
      runStore,
      clock,
      loader,
      policy: setup.policy ?? singleUserPolicy(user),
      extensions: setup.extensions?.(runStore),
      ...(setup.agents ? { agents: setup.agents } : {}),
      uploadCheck: setup.uploadCheck,
      fileCeilings: setup.fileCeilings,
      ...(setup.limits ? { limits: setup.limits } : {}),
      ...(setup.jobs ? { jobs: setup.jobs } : {}),
    });
    const steps: EngineEvents["step"][] = [];
    const dropped: EngineEvents["proposal.dropped"][] = [];
    // Committed steps only: step 0 (entering the first states) is not one.
    engine.bus.on("step", (s) => {
      if (s.step > 0) steps.push(s);
    });
    engine.bus.on("proposal.dropped", (d) => {
      dropped.push(d);
    });
    return { engine, steps, dropped };
  };
  const hash = built.bundles[0].manifest.hash;
  return { ...make(), hash, runStore, clock, bundles, make };
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

export async function until(condition: () => boolean) {
  for (let i = 0; i < 200 && !condition(); i++) await tick();
  if (!condition()) throw new Error("timed out");
}

/** A self-looping leaf: `Loop` proposes `again` on every visit, `stop` on the third. */
export function loopLibrary() {
  return library(
    [{ key: "Loop", events: { again: "Once more.", stop: "Enough." } }],
    [
      ["", "*", "Loop"],
      ["Loop", "again", "Loop"],
      ["Loop", "stop", ""],
    ],
    {
      "triggers/loop.ts": `export const Loop = { watch: [], observe: (d: any) => (d.get("state:visit") < 3 ? "again" : "stop") };\n`,
    },
  );
}
