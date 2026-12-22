// The original waits for its incomplete alternatives (statewalker-fsm#493): while a dependents
// guard holds alternatives of a run (restarted elsewhere, still reading its history lazily), the
// run's archive is refused with an error naming them, and nothing is written or removed. The
// guard is a port of the history (`dependents`); the run object's record implements it.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import { setup, user } from "../../src/conformance/index.ts";
import { fanLibrary } from "../../src/conformance/spawn-scenarios.ts";
import { createEngine, filesRunStore, runFolder, singleUserPolicy } from "../../src/core/index.ts";
import {
  createHistory,
  type DependentsGuard,
  IncompleteAlternativesError,
} from "../../src/history/index.ts";
import { nodeBundler } from "../../src/node/index.ts";

/** A guard over a plain set of alternatives per run, counting its holds and releases. */
function setGuard(pending: Map<string, string[]>) {
  const events: string[] = [];
  const guard: DependentsGuard = {
    async hold(run) {
      const alternatives = pending.get(run) ?? [];
      if (alternatives.length) throw new IncompleteAlternativesError(run, alternatives);
      events.push(`hold ${run}`);
      return () => events.push(`release ${run}`);
    },
  };
  return { guard, events };
}

async function finishedRun(dependents?: DependentsGuard) {
  const s = await setup(
    { bundler: nodeBundler(), runStore: () => filesRunStore(new MemFilesApi()) },
    fanLibrary(),
  );
  const archive = new MemFilesApi();
  const history = createHistory(s.runStore, {
    vcs: webrunVcs({ reflog: false }),
    archive: { files: archive },
    ...(dependents ? { dependents } : {}),
  });
  const engine = createEngine({
    ...s.engine.ports,
    policy: singleUserPolicy(user),
    extensions: [history.extension],
  });
  const handle = await engine.start({
    process: s.hashes.get("Fan") as string,
    actor: user,
    parameters: { items: ["a"], prefix: "p" },
    runId: "r1",
  });
  await handle.finished;
  await history.settled("r1");
  return { ...s, history, archive };
}

describe("the archive of an original with incomplete alternatives (statewalker-fsm#493)", () => {
  it("is refused with an error naming them, and leaves the run as it was", async () => {
    const { guard } = setGuard(new Map([["r1", ["alt-2", "alt-1"]]]));
    const { history, runStore, archive } = await finishedRun(guard);
    const error = await history.archive("r1").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(IncompleteAlternativesError);
    expect(error).toMatchObject({
      name: "IncompleteAlternativesError",
      run: "r1",
      alternatives: ["alt-1", "alt-2"],
    });
    expect((error as Error).message).toContain("alt-1, alt-2");
    expect(await runStore.files.exists(runFolder("r1"))).toBe(true);
    expect(await archive.exists("/runs/r1.bundle")).toBe(false);
  });

  it("goes ahead once they completed, holding the guard for the whole archive", async () => {
    const pending = new Map([["r1", ["alt-1"]]]);
    const { guard, events } = setGuard(pending);
    const { history, runStore } = await finishedRun(guard);
    await expect(history.archive("r1")).rejects.toBeInstanceOf(IncompleteAlternativesError);
    pending.delete("r1");
    await history.archive("r1");
    expect(await runStore.files.exists(runFolder("r1"))).toBe(false);
    expect(events).toEqual(["hold r1", "release r1"]);
  });

  it("releases the guard when the archive fails after the hold", async () => {
    const { guard, events } = setGuard(new Map());
    const { history } = await finishedRun(guard);
    await history.archive("r1");
    // Archived already: refused after the hold, which is released all the same.
    await expect(history.archive("r1")).rejects.toMatchObject({ name: "ArchiveRefusedError" });
    expect(events).toEqual(["hold r1", "release r1", "hold r1", "release r1"]);
  });
});
