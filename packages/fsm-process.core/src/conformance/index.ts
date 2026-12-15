// The conformance entry (`@statewalker/fsm-process.core/conformance`): engine scenarios a host
// runs on its runtime with its own test runner. Runner-neutral: a scenario throws on failure and
// imports no test framework.
import type { ProcessLoader, RunStore, StepBudget } from "../core/index.ts";
import {
  type Bundler,
  buildLibrary,
  bundleFiles,
  loadBundle,
  type ProcessBundle,
} from "../definitions/index.ts";
import { agentScenarios } from "./agent-scenarios.ts";
import { alternativeScenarios } from "./alternative-scenarios.ts";
import { apiScenarios } from "./api-scenarios.ts";
import { breakpointScenarios } from "./breakpoint-scenarios.ts";
import { budgetScenarios } from "./budget-scenarios.ts";
import { changeScenarios } from "./change-scenarios.ts";
import { checkpointScenarios } from "./checkpoint-scenarios.ts";
import { continuationScenarios } from "./continuation-scenarios.ts";
import { controlScenarios } from "./control-scenarios.ts";
import { debugStateScenarios } from "./debug-state-scenarios.ts";
import { engineScenarios } from "./engine-scenarios.ts";
import { exitScenarios } from "./exit-scenarios.ts";
import { explorerScenarios } from "./explorer-scenarios.ts";
import { filesScenarios } from "./files-scenarios.ts";
import { historyScenarios } from "./history-scenarios.ts";
import { hitlScenarios } from "./hitl-scenarios.ts";
import { jobScenarios } from "./job-scenarios.ts";
import { migrationScenarios } from "./migration-scenarios.ts";
import { type Replay, replayEverything } from "./replay.ts";
import { replayScenarios } from "./replay-scenarios.ts";
import { scaleScenarios } from "./scale-scenarios.ts";
import { sessionScenarios } from "./session-scenarios.ts";
import { spawnScenarios } from "./spawn-scenarios.ts";
import { timerScenarios } from "./timer-scenarios.ts";
import { triggerScenarios } from "./trigger-scenarios.ts";
import { check, json, oneLeafProcess } from "./util.ts";

// The identity check of the checkpoint scenarios, for a host's own tests and measurements.
export {
  type CheckpointWorkload,
  checkIdentical,
  checkpointLibrary,
} from "./checkpoint-scenarios.ts";
// The scenarios' helpers, for a host's own scenario tests: `setup` builds a library and creates an
// engine over the host's run store with a manual clock, `user` is the person the scenarios act as,
// `readEntries` reads a run's history entries without their stamps.
export { readEntries, type Setup, setup, user } from "./engine-scenarios.ts";
export * from "./ports.ts";
export {
  NonIdempotentError,
  type Replay,
  type ReplayEngines,
  replayEverything,
} from "./replay.ts";
export {
  type Growth,
  type GrowthPoint,
  type GrowthStep,
  growth,
  LINEAR_EXPONENT,
  sweepWork,
} from "./scale-growth.ts";
export {
  type PreparedShape,
  type PrepareOptions,
  prepareShape,
  runShape,
  type ScaleHost,
  type ShapeMeasures,
  shapeLibrary,
  shapeLimits,
} from "./scale-harness.ts";
export {
  type OperationMeasure,
  type OperationsHost,
  type OperationsMeasures,
  runOperations,
} from "./scale-operations.ts";
export {
  decodePointArgs,
  decodePointResult,
  encodePointArgs,
  encodePointResult,
  type OperationsReport,
  operationsReport,
  overLimits,
  type PointArgs,
  type PointFailure,
  type PointResult,
  type SweepPoint,
  type SweepReport,
  sweepReport,
} from "./scale-report.ts";
// The scale workload, for a host measuring it against the budgets (core/budgets.ts).
export {
  overBudget,
  overScaleWork,
  runScale,
  type ScaleMeasures,
  type ScalePhase,
  type ScaleSize,
  scaleLibrary,
  scaleSize,
  scaleSizeOf,
  wallWarnings,
} from "./scale-scenarios.ts";
export {
  countingLoader,
  countingRunStore,
  newScaleWork,
  overWorkBudget,
  type ScaleWork,
} from "./scale-work.ts";
export { ConformanceError } from "./util.ts";

/**
 * Runs a scenario on a host; with `replay`, in the replay-everything mode, failing when the
 * scenario fails or any reload changed what its run rests in. Host runners call it for each
 * scenario, and once more with `replay` for each scenario marked `replay`.
 */
export async function runScenario(
  scenario: Scenario,
  host: ScenarioHost,
  options: { replay?: boolean } = {},
): Promise<void> {
  if (!options.replay) return scenario.run(host);
  const replay = replayEverything();
  await scenario.run({ ...host, replay });
  replay.verify();
}

/** What a host gives every scenario: its implementations of the ports the scenario needs. */
export type ScenarioHost = {
  /** The build's bundler on this runtime. */
  bundler: Bundler;
  /** A new, empty run store: the host's run store adapter (in-memory or on a temporary folder). */
  runStore(): RunStore | Promise<RunStore>;
  /**
   * The host's process loader over the scenario's built bundles (by hash). Optional: `import()` of
   * the bundle's module (`importLoader`) by default; workerd, which cannot import code, gives its
   * Worker Loader one.
   */
  loader?(bundles: Map<string, ProcessBundle>): ProcessLoader;
  /**
   * The host's isolating loader over the scenario's bundles, enforcing `budget` (statewalker-fsm
   * #115): it throws `StepBudgetUnsupportedError` for a resource its runtime cannot measure (the
   * browser measures no CPU time). The budget scenarios fail without it.
   */
  budgetLoader?(bundles: Map<string, ProcessBundle>, budget: StepBudget): ProcessLoader;
  /**
   * Checks an A2UI frame of the scenarios' connections (`in`: to a client, `out`: from it), e.g.
   * against @a2ui/web_core's schemas; returns why it is wrong, or undefined. Optional.
   */
  checkFrame?(direction: "in" | "out", frame: unknown): string | undefined;
  /**
   * The size of scenarios about scale, as a fraction of their full size (default 1): the browser
   * and workerd run them at 0.1, for correctness only. A scenario multiplies its counts by it.
   */
  scale?: number;
  /**
   * The replay-everything mode (`replayEverything()`): when given, every engine the scenario
   * creates reloads its run after each checkpoint and fails process code that is not idempotent.
   * Give it only to scenarios marked `replay`, then call its `verify()`.
   */
  replay?: Replay;
  /**
   * The engine-API scenarios run over a federation (statewalker/statewalker-root#770): each run in
   * an engine of its own over its own run store, beside a run directory's engine holding the
   * library and the run index, joined by debug's `federatedEngineApi`, as run objects are. Only
   * the scenarios of `federatedScenarios` pass in this mode.
   */
  federated?: boolean;
  /**
   * The CPU time this process has used so far, in ms, where the runtime can measure it (Node:
   * `process.cpuUsage()`); the scale scenario measures its CPU time with it. Optional.
   */
  cpuTime?(): number;
};

export type Scenario = {
  /** Unique, readable as a test name. */
  name: string;
  /**
   * Whether the scenario also runs in the replay-everything mode ({@link runScenario} with
   * `replay`): true when its process code follows the authoring rules (idempotent handlers, exits
   * and cleanups; triggers that only observe). Every scenario of this suite sets it; one that sets
   * `false` says why in a comment beside it (it starts no run, it counts calls to the host's
   * executors, or it waits for something only the scenario gives). A host's own scenario may
   * leave it out (false).
   */
  replay?: boolean;
  /** Resolves when the scenario passes; throws a {@link ConformanceError} when it does not. */
  run(host: ScenarioHost): Promise<void>;
};

export const scenarios: Scenario[] = [
  {
    name: "definitions: a library builds and every bundle loads back by its hash",
    replay: false,
    // Not in the replay mode: it builds a library and starts no run.
    async run({ bundler }) {
      const files = { ...oneLeafProcess("Parent", ["Child"]), ...oneLeafProcess("Child") };
      const result = await buildLibrary(files, { bundler });
      check(result.valid, `the build failed: ${json(result.issues)}`);
      check(result.bundles.length === 2, `expected 2 bundles, got ${result.bundles.length}`);
      for (const bundle of result.bundles) {
        const loaded = await loadBundle(bundleFiles(bundle), { hash: bundle.manifest.hash });
        check(loaded.manifest.hash === bundle.manifest.hash, `${bundle.manifest.name} reloads`);
      }
    },
  },
  {
    name: "definitions: a spawn cycle stops the build",
    replay: false,
    // Not in the replay mode: it builds a library and starts no run.
    async run({ bundler }) {
      const files = { ...oneLeafProcess("A", ["B"]), ...oneLeafProcess("B", ["A"]) };
      const result = await buildLibrary(files, { bundler });
      check(!result.valid && result.bundles.length === 0, "the build must fail");
      check(
        result.issues.some((i) => i.rule === "B3"),
        `expected a B3 issue: ${json(result.issues)}`,
      );
    },
  },
  ...engineScenarios,
  ...historyScenarios,
  ...checkpointScenarios,
  ...spawnScenarios,
  ...scaleScenarios,
  ...continuationScenarios,
  ...jobScenarios,
  ...hitlScenarios,
  ...timerScenarios,
  ...triggerScenarios,
  ...exitScenarios,
  ...budgetScenarios,
  ...agentScenarios,
  ...filesScenarios,
  ...apiScenarios,
  ...controlScenarios,
  ...breakpointScenarios,
  ...changeScenarios,
  ...sessionScenarios,
  ...debugStateScenarios,
  ...alternativeScenarios,
  ...explorerScenarios,
  ...replayScenarios,
  ...migrationScenarios,
];
