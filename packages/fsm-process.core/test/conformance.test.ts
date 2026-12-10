// The Vitest wrapper of the runner-neutral conformance suite: every scenario becomes a test.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { NodeFilesApi } from "@statewalker/webrun-files-node";
import { afterEach, describe, expect, it } from "vitest";
import { type Scenario, scenarios } from "../src/conformance/index.ts";
import { filesRunStore } from "../src/core/index.ts";
import { nodeBundler } from "../src/node/index.ts";
import { frameProblem } from "./hitl/support.ts";

describe("conformance suite", () => {
  it("exports scenarios with unique names", () => {
    expect(scenarios.length).toBeGreaterThan(0);
    const names = scenarios.map((s: Scenario) => s.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("does not depend on Vitest", () => {
    const manifest = JSON.parse(readFileSync(new URL("../modules.json", import.meta.url), "utf8"));
    expect(manifest.modules.conformance.dependencies).not.toContain("vitest");
  });

  for (const scenario of scenarios) {
    it(scenario.name, () =>
      scenario.run({ bundler: nodeBundler(), runStore: () => filesRunStore(new MemFilesApi()) }),
    );
  }
});

/** Native git over a run repository, without user or system config. */
const git = (cwd: string, ...args: string[]) =>
  spawnSync("git", args, {
    cwd,
    encoding: "utf8",
    env: { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" },
  });

/** Every history entry's stamp of a run, read from its log chunks on disk, in order. */
async function historyStamps(runDir: string): Promise<string[]> {
  const stamps: string[] = [];
  const instances = join(runDir, "instances");
  for (const instance of await readdir(instances)) {
    const logDir = join(instances, instance, "log");
    for (const chunk of (await readdir(logDir)).sort()) {
      for (const line of (await readFile(join(logDir, chunk), "utf8")).split("\n")) {
        if (line) stamps.push(JSON.parse(line).stamp);
      }
    }
  }
  return stamps.sort();
}

describe("conformance suite on Node, run repositories checked by native git", () => {
  const roots: string[] = [];
  afterEach(async () => {
    for (const root of roots.splice(0)) await rm(root, { recursive: true, force: true });
  });

  for (const scenario of scenarios) {
    it(scenario.name, async () => {
      await scenario.run({
        bundler: nodeBundler(),
        checkFrame: frameProblem,
        runStore: async () => {
          const root = await mkdtemp(join(tmpdir(), "fsm-conformance-"));
          roots.push(root);
          return filesRunStore(new NodeFilesApi({ rootDir: root }));
        },
      });
      let checked = 0;
      for (const root of roots) {
        const runs = join(root, "runs");
        const names = await readdir(runs).catch(() => [] as string[]);
        for (const run of names) {
          checked++;
          const dir = join(runs, run);
          const fsck = git(dir, "fsck", "--strict");
          expect(fsck.stderr, `${run}: git fsck`).toBe("");
          expect(fsck.status, `${run}: git fsck`).toBe(0);
          // The git log is the run's commits, newest first; each names the last history entry it
          // covers, and the newest covers the whole history.
          const subjects = git(dir, "log", "--format=%s", "main").stdout.trim().split("\n");
          const commitStamps = subjects.map((s) => s.split(" ")[0]);
          const stamps = await historyStamps(dir);
          for (const stamp of commitStamps) expect(stamps, `${run}: ${stamp}`).toContain(stamp);
          expect(commitStamps, `${run}: newest first`).toEqual(
            [...new Set(commitStamps)].sort().reverse(),
          );
          expect(commitStamps[0], `${run}: the head covers the history`).toBe(
            stamps[stamps.length - 1],
          );
        }
      }
      if (/^(engine|history):/.test(scenario.name)) expect(checked).toBeGreaterThan(0);
    });
  }
});
