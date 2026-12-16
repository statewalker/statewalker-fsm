// The Vitest wrapper of the runner-neutral conformance suite: every scenario becomes a test.
import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { afterEach, describe, expect, it } from "vitest";
import {
  runScenario,
  type Scenario,
  type ScenarioHost,
  scenarios,
} from "../src/conformance/index.ts";
import { CI_SCALE, filesRunStore } from "../src/core/index.ts";
import { nodeBundler, nodeRunStore, workerThreadLoader } from "../src/node/index.ts";
import { frameProblem } from "./hitl/support.ts";
import { REPLAY_TIMEOUT, timeoutOf } from "./scenario-timeouts.ts";

/** The isolating loader of the budget scenarios: worker threads (statewalker-fsm#115). */
const budgetLoader: ScenarioHost["budgetLoader"] = (bundles, budget) =>
  workerThreadLoader({ source: async (hash) => bundles.get(hash), budget, idleMs: 500 });

describe("conformance suite", () => {
  it("exports scenarios with unique names", () => {
    expect(scenarios.length).toBeGreaterThan(0);
    const names = scenarios.map((s: Scenario) => s.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("says of every scenario whether it runs in the replay-everything mode", () => {
    const unsaid = scenarios.filter((s) => typeof s.replay !== "boolean").map((s) => s.name);
    expect(unsaid).toEqual([]);
  });

  it("does not depend on Vitest", () => {
    const manifest = JSON.parse(readFileSync(new URL("../modules.json", import.meta.url), "utf8"));
    expect(manifest.modules.conformance.dependencies).not.toContain("vitest");
  });

  // The scale scenarios run at full size only on demand (test/scale/, `pnpm test:scale`); here, in
  // memory, at the CI size (core/budgets.ts, statewalker-root#771), for correctness.
  for (const scenario of scenarios) {
    it(
      scenario.name,
      () =>
        scenario.run({
          bundler: nodeBundler(),
          runStore: () => filesRunStore(new MemFilesApi()),
          scale: CI_SCALE,
          budgetLoader,
        }),
      timeoutOf(scenario),
    );
  }
});

describe("conformance suite in the replay-everything mode", () => {
  for (const scenario of scenarios.filter((s) => s.replay)) {
    it(
      scenario.name,
      () =>
        runScenario(
          scenario,
          {
            bundler: nodeBundler(),
            runStore: () => filesRunStore(new MemFilesApi()),
            budgetLoader,
            // Every checkpoint reloads the run: the scale scenario runs at its replay size in this
            // mode (`REPLAY_SCALE_SIZE`, core/budgets.ts), the others at the CI size.
            scale: CI_SCALE,
          },
          { replay: true },
        ),
      REPLAY_TIMEOUT,
    );
  }
});

/**
 * Native git over a run repository, without user or system config. Asynchronous: the checks of a
 * scenario's run repositories run at once, not one process after another.
 */
const git = (cwd: string, ...args: string[]) =>
  new Promise<{ status: number | null; stdout: string; stderr: string }>((resolve) => {
    execFile(
      "git",
      args,
      { cwd, env: { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" } },
      (error, stdout, stderr) => {
        const code = (error as { code?: unknown } | null)?.code;
        resolve({ status: error ? (typeof code === "number" ? code : 1) : 0, stdout, stderr });
      },
    );
  });

/** Every history entry of a run (its stamp and type), read from its log chunks on disk, in order. */
async function historyEntries(runDir: string): Promise<Array<{ stamp: string; type: string }>> {
  const entries: Array<{ stamp: string; type: string }> = [];
  const instances = join(runDir, "instances");
  for (const instance of await readdir(instances)) {
    const logDir = join(instances, instance, "log");
    for (const chunk of (await readdir(logDir)).sort()) {
      for (const line of (await readFile(join(logDir, chunk), "utf8")).split("\n")) {
        if (line) entries.push(JSON.parse(line));
      }
    }
  }
  return entries.sort((a, b) => (a.stamp < b.stamp ? -1 : 1));
}

/**
 * The last stamp a run's working checkpoint covers: its run.json's and its snapshots', the latest
 * (run.json is written only when it changes beyond its stamp, statewalker-fsm#265).
 */
async function checkpointStamp(runDir: string): Promise<string> {
  let stamp = JSON.parse(await readFile(join(runDir, "run.json"), "utf8")).stamp as string;
  const instances = join(runDir, "instances");
  for (const instance of await readdir(instances)) {
    const text = await readFile(join(instances, instance, "snapshot.json"), "utf8").catch(() => "");
    const at = text ? (JSON.parse(text).stamp as string) : "";
    if (at > stamp) stamp = at;
  }
  return stamp;
}

describe("conformance suite on the Node adapters, run repositories checked by native git", () => {
  const roots: string[] = [];
  afterEach(async () => {
    // A run a scenario left may still write for a moment (ENOTEMPTY): retried.
    for (const root of roots.splice(0)) {
      await rm(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
    }
  });

  for (const scenario of scenarios) {
    it(
      scenario.name,
      async () => {
        await scenario.run({
          bundler: nodeBundler(),
          checkFrame: frameProblem,
          scale: CI_SCALE,
          budgetLoader,
          runStore: async () => {
            const root = await mkdtemp(join(tmpdir(), "fsm-conformance-"));
            roots.push(root);
            return nodeRunStore(root);
          },
        });
        const repositories: Array<{ run: string; dir: string }> = [];
        for (const root of roots) {
          const runs = join(root, "runs");
          const names = await readdir(runs).catch(() => [] as string[]);
          for (const run of names) repositories.push({ run, dir: join(runs, run) });
        }
        const checked = repositories.length;
        await Promise.all(
          repositories.map(async ({ run, dir }) => {
            const [fsck, log] = await Promise.all([
              git(dir, "fsck", "--strict"),
              git(dir, "log", "--format=%s", "HEAD"),
            ]);
            expect(fsck.stderr, `${run}: git fsck`).toBe("");
            expect(fsck.status, `${run}: git fsck`).toBe(0);
            // The git log is the run's commits, newest first; each names the last history entry it
            // covers, and the newest covers the whole history.
            const subjects = log.stdout.trim().split("\n");
            const commitStamps = subjects.map((s) => s.split(" ")[0]);
            const entries = await historyEntries(dir);
            const stamps = entries.map((e) => e.stamp);
            for (const stamp of commitStamps) expect(stamps, `${run}: ${stamp}`).toContain(stamp);
            expect(commitStamps, `${run}: newest first`).toEqual(
              [...new Set(commitStamps)].sort().reverse(),
            );
            // An ended run's head covers its history; a running one's last checkpoint (the working
            // run.json and snapshots) covers every leaf entry, and is never older than its head.
            const working = JSON.parse(await readFile(join(dir, "run.json"), "utf8"));
            if (working.status !== "running") {
              expect(commitStamps[0], `${run}: the head covers the history`).toBe(
                stamps[stamps.length - 1],
              );
            } else {
              const covered = await checkpointStamp(dir);
              expect(covered >= commitStamps[0], `${run}: the checkpoint is newer`).toBe(true);
              const steps = entries.filter((e) => e.type === "step").map((e) => e.stamp);
              expect(
                steps.filter((stamp) => stamp > covered),
                `${run}: the last checkpoint covers every leaf entry`,
              ).toEqual([]);
            }
          }),
        );
        if (/^(engine|history):/.test(scenario.name)) expect(checked).toBeGreaterThan(0);
      },
      timeoutOf(scenario),
    );
  }
});
