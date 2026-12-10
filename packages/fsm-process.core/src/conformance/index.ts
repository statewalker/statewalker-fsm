// The conformance entry (`@statewalker/fsm-process.core/conformance`): engine scenarios a host
// runs on its runtime with its own test runner. Runner-neutral: a scenario throws on failure and
// imports no test framework. Later tickets add the engine scenarios and the port suites.
import { type Bundler, buildLibrary, bundleFiles, loadBundle } from "../definitions/index.ts";

/** What a host gives every scenario: its implementations of the ports the scenario needs. */
export type ScenarioHost = {
  /** The build's bundler on this runtime. */
  bundler: Bundler;
};

export type Scenario = {
  /** Unique, readable as a test name. */
  name: string;
  /** Resolves when the scenario passes; throws a {@link ConformanceError} when it does not. */
  run(host: ScenarioHost): Promise<void>;
};

export class ConformanceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConformanceError";
  }
}

function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new ConformanceError(message);
}

const json = (value: unknown) => JSON.stringify(value, null, 2);

/** A library of one process with one leaf, optionally spawning `spawns`. */
function oneLeafProcess(name: string, spawns: string[] = []) {
  return {
    [`${name}/process.json`]: json({ name, version: 1, description: `The ${name} process.` }),
    [`${name}/process.fsm.json`]: json({
      key: name,
      description: `Run ${name}.`,
      outcome: `${name} is done.`,
      transitions: [
        ["", "*", "Work"],
        ["Work", "done", ""],
      ],
      states: [
        {
          key: "Work",
          description: "Do the work.",
          outcome: "The work is done.",
          ...(spawns.length ? { spawns } : {}),
          events: { done: "The work is done." },
        },
      ],
    }),
    [`${name}/triggers/work.ts`]: `export async function* Work() {\n  yield "done";\n}\n`,
  };
}

export const scenarios: Scenario[] = [
  {
    name: "definitions: a library builds and every bundle loads back by its hash",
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
];
