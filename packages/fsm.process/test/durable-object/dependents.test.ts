// The original keeps a record of its incomplete alternatives (statewalker-fsm#493): restarted
// from it into other objects, they still read its history lazily. The record is read and written
// only through dependents-record.ts; the guard (dependents.ts) holds the run's archive while it
// is not empty, and refuses a begin while an archive is under way.
import { describe, expect, it } from "vitest";
import type { Actor } from "../../src/core/index.ts";
import {
  BeginRefusedError,
  dependentsClient,
  dependentsGuard,
  serveDependents,
  withDependent,
} from "../../src/durable-object/dependents.ts";
import {
  DEPENDENTS_VERSION,
  decodeDependent,
  dependentsRecord,
  encodeDependent,
} from "../../src/durable-object/dependents-record.ts";
import { sqlRunStore } from "../../src/durable-object/sql-store.ts";
import { IncompleteAlternativesError } from "../../src/history/index.ts";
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
