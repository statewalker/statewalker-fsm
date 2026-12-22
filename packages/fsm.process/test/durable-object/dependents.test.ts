// The original keeps a record of its incomplete alternatives (statewalker-fsm#493): restarted
// from it into other objects, they still read its history lazily. The record is read and written
// only through dependents-record.ts; the guard (dependents.ts) holds the run's archive while it
// is not empty, and refuses a begin while an archive is under way.
import { describe, expect, it } from "vitest";
import { writeCopyRemote } from "../../src/adapters/vcs/partial-copy.ts";
import type { Actor } from "../../src/core/index.ts";
import { runFolder } from "../../src/core/index.ts";
import {
  BeginRefusedError,
  dependentsClient,
  dependentsGuard,
  dependentsRoute,
  readsClient,
  readsOriginal,
  readsRoute,
  serveDependents,
  serveReads,
  withDependent,
} from "../../src/durable-object/dependents.ts";
import {
  DEPENDENTS_VERSION,
  decodeDependent,
  dependentsRecord,
  encodeDependent,
} from "../../src/durable-object/dependents-record.ts";
import { sqlRunStore } from "../../src/durable-object/sql-store.ts";
import { IncompleteAlternativesError, type RunRecord } from "../../src/history/index.ts";
import { writeRunRecord } from "../../src/history/run-files.ts";
import { nodeSqlStorage } from "./node-sql-storage.ts";

const objectFiles = () => sqlRunStore(nodeSqlStorage()).files;
const user: Actor = { id: "u1" } as Actor;

describe("the dependents record", () => {
  it("encodes one alternative, and refuses another version or a broken entry", () => {
    const bytes = encodeDependent({ alternative: "r2", at: 5 });
    expect(JSON.parse(new TextDecoder().decode(bytes))).toEqual({
      version: DEPENDENTS_VERSION,
      alternative: "r2",
      at: 5,
    });
    expect(decodeDependent(bytes)).toEqual({ alternative: "r2", at: 5 });
    const encode = (value: unknown) => new TextEncoder().encode(JSON.stringify(value));
    expect(() => decodeDependent(encode({ version: 2, alternative: "r2", at: 5 }))).toThrow(
      /version 2/,
    );
    expect(() => decodeDependent(encode({ version: 1, alternative: "../x", at: 5 }))).toThrow(
      /run/,
    );
    expect(() => decodeDependent(encode({ version: 1, alternative: "r2" }))).toThrow(/time/);
    expect(() => decodeDependent(new TextEncoder().encode("{"))).toThrow();
  });

  it("adds, lists and removes each alternative on its own, outside the run folders", async () => {
    const files = objectFiles();
    const record = dependentsRecord(files);
    expect(await record.list()).toEqual([]);
    await record.add("r2", 1);
    await record.add("r3", 2);
    await record.add("r2", 3); // again: the same entry, its time renewed
    expect(await record.list()).toEqual([
      { alternative: "r2", at: 3 },
      { alternative: "r3", at: 2 },
    ]);
    await record.remove("r2");
    await record.remove("r9"); // not there: nothing to do
    expect(await record.list()).toEqual([{ alternative: "r3", at: 2 }]);
    let runs = 0;
    for await (const _ of files.list("/runs")) runs++;
    expect(runs).toBe(0);
  });

  it("refuses an alternative that is no run id", async () => {
    const record = dependentsRecord(objectFiles());
    await expect(record.add("a/b", 1)).rejects.toThrow(/run id/);
  });
});

describe("the dependents guard", () => {
  const guardOf = (held = true) =>
    dependentsGuard(dependentsRecord(objectFiles()), { holds: async () => held, now: () => 7 });

  it("refuses a hold while an alternative is incomplete, naming each, and allows it after", async () => {
    const guard = guardOf();
    expect(await guard.begin("r1", "alt-b")).toBe("begun");
    expect(await guard.begin("r1", "alt-a")).toBe("begun");
    const error = await guard.hold("r1").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(IncompleteAlternativesError);
    expect(error).toMatchObject({ run: "r1", alternatives: ["alt-a", "alt-b"] });
    await guard.complete("r1", "alt-a");
    await guard.complete("r1", "alt-b");
    await guard.complete("r1", "alt-b"); // twice: idempotent
    const release = await guard.hold("r1");
    release();
  });

  it("refuses a begin while the run is held, and an archive while a begin is being written", async () => {
    const guard = guardOf();
    const release = await guard.hold("r1");
    await expect(guard.begin("r1", "alt")).rejects.toBeInstanceOf(BeginRefusedError);
    release();
    // A begin in flight (its write not yet done) is counted by a hold started meanwhile.
    const begun = guard.begin("r1", "alt");
    await expect(guard.hold("r1")).rejects.toMatchObject({ alternatives: ["alt"] });
    await begun;
  });

  it("records nothing for a run it no longer holds (archived): the restart takes its bundle", async () => {
    const guard = guardOf(false);
    expect(await guard.begin("r1", "alt")).toBe("archived");
    const release = await guard.hold("r1");
    release();
  });
});

describe("the dependents routes and client", () => {
  /** An original's object serving the routes over `guard`, as `fetch` sees it. */
  const objectOf = (guard: ReturnType<typeof dependentsGuard>, allowed = true) => ({
    fetch: (input: string | Request, init?: RequestInit) =>
      serveDependents(new Request(input, init), guard, async () => allowed),
  });
  const headers = () => ({});

  it("begin and complete over the original's object", async () => {
    const guard = dependentsGuard(dependentsRecord(objectFiles()), { holds: async () => true });
    const client = dependentsClient(() => objectOf(guard), headers);
    expect(await client.begin(user, "r1", "alt")).toBe("begun");
    await expect(guard.hold("r1")).rejects.toMatchObject({ alternatives: ["alt"] });
    await client.complete(user, "r1", "alt");
    (await guard.hold("r1"))();
  });

  it("throw the original's refusals again, by name", async () => {
    const guard = dependentsGuard(dependentsRecord(objectFiles()), { holds: async () => true });
    const release = await guard.hold("r1");
    const client = dependentsClient(() => objectOf(guard), headers);
    await expect(client.begin(user, "r1", "alt")).rejects.toMatchObject({
      name: "BeginRefusedError",
    });
    release();
    const denied = dependentsClient(() => objectOf(guard, false), headers);
    await expect(denied.begin(user, "r1", "alt")).rejects.toMatchObject({
      name: "AccessDeniedError",
    });
  });

  it("a restart that failed clears its entry; one that succeeded keeps it", async () => {
    const guard = dependentsGuard(dependentsRecord(objectFiles()), { holds: async () => true });
    const client = dependentsClient(() => objectOf(guard), headers);
    const failed = withDependent(client, user, "r1", "alt-1", async () => {
      throw new Error("the copy failed");
    });
    await expect(failed).rejects.toThrow("the copy failed");
    (await guard.hold("r1"))();
    const restarted = await withDependent(client, user, "r1", "alt-2", async (begun) => begun);
    expect(restarted).toBe("begun");
    await expect(guard.hold("r1")).rejects.toMatchObject({ alternatives: ["alt-2"] });
  });
});

describe("a stale entry (statewalker-fsm#499)", () => {
  // Before it refuses, the original asks each alternative its record names whether it still reads
  // the run's history: one that does not (it never started, its restart died, or its completion
  // was lost) loses its entry.
  const guardAsking = (reads: (run: string, alternative: string) => Promise<boolean>) => {
    const record = dependentsRecord(objectFiles());
    return { record, guard: dependentsGuard(record, { holds: async () => true, reads }) };
  };

  it("is pruned when its alternative never started, and the archive goes ahead", async () => {
    const asked: string[][] = [];
    const { record, guard } = guardAsking(async (run, alternative) => {
      asked.push([run, alternative]);
      return false;
    });
    await guard.begin("r1", "alt");
    const release = await guard.hold("r1");
    release();
    expect(asked).toEqual([["r1", "alt"]]);
    expect(await record.list()).toEqual([]);
  });

  it("is kept while its alternative is still incomplete", async () => {
    const { record, guard } = guardAsking(async () => true);
    await guard.begin("r1", "alt");
    await expect(guard.hold("r1")).rejects.toMatchObject({
      name: "IncompleteAlternativesError",
      alternatives: ["alt"],
    });
    expect((await record.list()).map((d) => d.alternative)).toEqual(["alt"]);
  });

  it("is kept when its alternative cannot be asked; only the stale ones of several go", async () => {
    const { record, guard } = guardAsking(async (_run, alternative) => {
      if (alternative === "alt-lost") throw new Error("the alternative's object is unreachable");
      return alternative === "alt-live";
    });
    for (const alt of ["alt-gone", "alt-live", "alt-lost"]) await guard.begin("r1", alt);
    await expect(guard.hold("r1")).rejects.toMatchObject({
      alternatives: ["alt-live", "alt-lost"],
    });
    expect((await record.list()).map((d) => d.alternative)).toEqual(["alt-live", "alt-lost"]);
  });

  it("asks nothing of a begin still being written: it counts as incomplete", async () => {
    const asked: string[] = [];
    const { guard } = guardAsking(async (_run, alternative) => {
      asked.push(alternative);
      return false;
    });
    const begun = guard.begin("r1", "alt");
    await expect(guard.hold("r1")).rejects.toMatchObject({ alternatives: ["alt"] });
    await begun;
    expect(asked).toEqual([]);
  });
});

describe("whether an alternative still reads its original (statewalker-fsm#499)", () => {
  const record = (run: string, of?: string) =>
    ({
      layout: 2,
      run,
      process: "p",
      stamp: "s1",
      ...(of ? { alternativeOf: { run: of } } : {}),
    }) as unknown as RunRecord;

  it("not when its object holds no alternative: it never started, or its restart died", async () => {
    const files = objectFiles();
    expect(await readsOriginal(files, { alternative: "alt", original: "r1" })).toBe(false);
    // A restart cut short left a copy of the original, but no alternative.
    await files.write(`${runFolder("r1")}/x`, [new Uint8Array([1])]);
    expect(await readsOriginal(files, { alternative: "alt", original: "r1" })).toBe(false);
  });

  it("while its restart is under way, and while it holds its original's shallow copy", async () => {
    const files = objectFiles();
    const reads = (restarting = false) =>
      readsOriginal(files, { alternative: "alt", original: "r1", restarting });
    expect(await reads(true)).toBe(true);
    await writeRunRecord(files, "alt", record("alt", "r1"));
    await files.write(`${runFolder("r1")}/x`, [new Uint8Array([1])]);
    // A whole copy (a bundle's, or one completed): nothing more to read, though its completion
    // was lost (statewalker-fsm#513).
    expect(await reads()).toBe(false);
    // A shallow copy, whose promisor remote is the original (partial-copy.ts).
    await writeCopyRemote(files, runFolder("r1"), { url: "https://run-object/runs/r1/git" });
    expect(await reads()).toBe(true);
    // Of another original, or with the copy gone (its archive dropped it): not this one's.
    expect(await readsOriginal(files, { alternative: "alt", original: "r9" })).toBe(false);
    await files.remove(runFolder("r1"));
    expect(await reads()).toBe(false);
  });
});

describe("the reads route and client (statewalker-fsm#499)", () => {
  /** An alternative's object answering whether it reads an original, as `fetch` sees it. */
  const altObject = (reads: boolean, allowed = true) => ({
    fetch: (input: string | Request, init?: RequestInit) =>
      serveReads(
        new Request(input, init),
        async () => reads,
        async () => allowed,
      ),
  });

  it("is named by its alternative and original", () => {
    expect(readsRoute("/runs/alt/reads/r1")).toEqual({ alternative: "alt", original: "r1" });
    expect(readsRoute("/runs/r1/dependents/alt")).toBeUndefined();
  });

  it("leaves the routes of a run named like a segment alone", () => {
    // `…/<run>/<action>` of runs whose ids are the segments: not the reads or dependents routes.
    expect(readsRoute("/runs/reads/status")).toBeUndefined();
    expect(dependentsRoute("/runs/dependents/status")).toBeUndefined();
    expect(dependentsRoute("/runs/r1/dependents/alt")).toEqual({ run: "r1", alternative: "alt" });
  });

  it("answers whether the alternative reads the original, over the alternative's object", async () => {
    const calls: string[] = [];
    const client = readsClient(
      (run) => {
        calls.push(run);
        return altObject(run === "alt-live");
      },
      () => ({}),
    );
    expect(await client.reads(user, "alt-live", "r1")).toBe(true);
    expect(await client.reads(user, "alt-gone", "r1")).toBe(false);
    expect(calls).toEqual(["alt-live", "alt-gone"]);
  });

  it("throws a refusal again: the original keeps the entry", async () => {
    const client = readsClient(
      () => altObject(false, false),
      () => ({}),
    );
    await expect(client.reads(user, "alt", "r1")).rejects.toMatchObject({
      name: "AccessDeniedError",
    });
  });
});
