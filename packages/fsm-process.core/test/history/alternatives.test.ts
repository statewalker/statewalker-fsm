// Alternatives on a Node run store, checked by native git: the alternative's history is a branch of
// the original's run repository (a linked worktree), and the original's repository stays valid.
import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { alice, apiSetup, until } from "../../src/conformance/api-scenarios.ts";
import { loopLibrary } from "../../src/conformance/breakpoint-scenarios.ts";
import { heldIn, stepsLibrary } from "../../src/conformance/control-scenarios.ts";
import type { EngineApi } from "../../src/debug/index.ts";
import { nodeBundler, nodeRunStore } from "../../src/node/index.ts";

const git = (cwd: string, ...args: string[]) =>
  spawnSync("git", args, {
    cwd,
    encoding: "utf8",
    env: { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" },
  });

const roots: string[] = [];
afterEach(async () => {
  for (const root of roots.splice(0)) await rm(root, { recursive: true, force: true });
});

async function setup(files: Record<string, string>) {
  const root = await mkdtemp(join(tmpdir(), "fsm-alternatives-"));
  roots.push(root);
  const s = await apiSetup({ bundler: nodeBundler(), runStore: () => nodeRunStore(root) }, files);
  await s.api.publish(alice, s.bundles);
  return { ...s, root };
}

const ended = (api: EngineApi, run: string) =>
  until(async () => (await api.run(alice, run)).status !== "running", `the end of ${run}`);

describe("alternatives on a Node run store", () => {
  it("are branches of the original's repository that native git reads", async () => {
    const { api, root } = await setup(loopLibrary());
    await api.start(alice, { process: "Loop", runId: "r1" });
    await ended(api, "r1");
    const original = join(root, "runs", "r1");
    const config = await readFile(join(original, ".git", "config"), "utf8");
    const head = git(original, "rev-parse", "main").stdout.trim();
    const steps = (await api.history(alice, "r1")).entries.filter((e) => e.type === "step");
    const alt = await api.restartFrom(alice, "r1", { at: steps[1].stamp, runId: "r2" });
    await ended(api, "r2");
    expect(alt.alternativeOf).toEqual({ run: "r1", stamp: steps[1].stamp });

    // The original: its main branch and config untouched, its repository valid, the fork visible.
    expect(git(original, "rev-parse", "main").stdout.trim()).toBe(head);
    expect(await readFile(join(original, ".git", "config"), "utf8")).toBe(config);
    expect(git(original, "symbolic-ref", "HEAD").stdout.trim()).toBe("refs/heads/main");
    const fsck = git(original, "fsck", "--strict");
    expect(fsck.status, fsck.stderr).toBe(0);
    const record = JSON.parse(await readFile(join(root, "runs", "r2", "run.json"), "utf8"));
    const branch = git(original, "log", "--format=%H %P", "alternatives/r2").stdout.trim();
    const lines = branch.split("\n");
    // Its first commit's parent is the original's commit it restarted from, on main.
    const first = lines.find((l) => l.split(" ")[1] === record.alternativeOf.commit);
    expect(first).toBeDefined();
    expect(
      git(original, "merge-base", "--is-ancestor", record.alternativeOf.commit, "main").status,
    ).toBe(0);

    // In the alternative's folder, git follows the link to the original's repository.
    const inAlt = join(root, "runs", "r2");
    expect(git(inAlt, "rev-parse", "--abbrev-ref", "HEAD").stdout.trim()).toBe("alternatives/r2");
    expect(git(inAlt, "log", "--format=%H").stdout.trim().split("\n")[0]).toBe(
      lines[0].split(" ")[0],
    );
    expect(git(inAlt, "fsck", "--strict").status).toBe(0);

    // The link is locked: git's maintenance does not prune it.
    expect(git(original, "worktree", "list", "--porcelain").stdout).toContain("locked");
    git(original, "worktree", "prune", "--expire", "now");
    expect(git(inAlt, "rev-parse", "--abbrev-ref", "HEAD").stdout.trim()).toBe("alternatives/r2");
  });

  it("can branch a live run: both go on, and the repository stays valid", async () => {
    const { api, root } = await setup(stepsLibrary());
    await api.start(alice, { process: "Steps", runId: "r1", paused: true });
    await heldIn(api, alice, "r1");
    await api.step(alice, "r1");
    await heldIn(api, alice, "r1");
    const [step0] = (await api.history(alice, "r1")).entries.filter((e) => e.type === "step");
    await api.restartFrom(alice, "r1", { at: step0.stamp, runId: "r2" });
    await ended(api, "r2");
    await api.continue(alice, "r1");
    await ended(api, "r1");
    expect((await api.run(alice, "r1")).status).toBe("completed");
    expect((await api.run(alice, "r2")).status).toBe("completed");
    const fsck = git(join(root, "runs", "r1"), "fsck", "--strict");
    expect(fsck.status, fsck.stderr).toBe(0);
  });
});
