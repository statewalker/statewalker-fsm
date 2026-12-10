// Run-wide pages of the history (statewalker-root#664): entries of every instance merged by stamp,
// from a stamp, up to a limit, read only as far as the page needs.
import { describe, expect, it } from "vitest";
import type { HistoryEntry } from "../../src/history/index.ts";
import { readPage } from "../../src/history/pages.ts";

const entry = (instance: string, stamp: string, type = "step") =>
  ({ instance, stamp, type }) as unknown as HistoryEntry;

/** Logs by instance, with the number of entries each reader yielded. */
function logs(byInstance: Record<string, HistoryEntry[]>) {
  const read = new Map<string, number>();
  return {
    read,
    reader: async function* (instance: string, since?: string) {
      for (const e of byInstance[instance] ?? []) {
        if (since !== undefined && e.stamp <= since) continue;
        read.set(instance, (read.get(instance) ?? 0) + 1);
        yield e;
      }
    },
  };
}

const all = {
  root: [entry("root", "a1"), entry("root", "a4"), entry("root", "a7")],
  "root.1": [entry("root.1", "a2"), entry("root.1", "a5", "end")],
  "root.2": [entry("root.2", "a3"), entry("root.2", "a6")],
};

describe("history pages", () => {
  it("merges the instances by stamp", async () => {
    const { reader } = logs(all);
    const page = await readPage(Object.keys(all), reader);
    expect(page.entries.map((e) => e.stamp)).toEqual(["a1", "a2", "a3", "a4", "a5", "a6", "a7"]);
    expect(page.next).toBeUndefined();
  });

  it("cuts at the limit and names where the next page starts", async () => {
    const { reader } = logs(all);
    const first = await readPage(Object.keys(all), reader, { limit: 3 });
    expect(first.entries.map((e) => e.stamp)).toEqual(["a1", "a2", "a3"]);
    expect(first.next).toBe("a3");
    const second = await readPage(Object.keys(all), reader, { since: first.next, limit: 3 });
    expect(second.entries.map((e) => e.stamp)).toEqual(["a4", "a5", "a6"]);
    expect(second.next).toBe("a6");
    const last = await readPage(Object.keys(all), reader, { since: second.next, limit: 3 });
    expect(last.entries.map((e) => e.stamp)).toEqual(["a7"]);
    expect(last.next).toBeUndefined();
  });

  it("reads each instance only as far as the page needs", async () => {
    const { reader, read } = logs(all);
    await readPage(Object.keys(all), reader, { limit: 2 });
    // One entry each to start the merge, then one more of the instance whose entry was taken.
    expect([...read.values()].reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(5);
  });

  it("gives an empty page for a limit of 0", async () => {
    const { reader } = logs(all);
    expect(await readPage(Object.keys(all), reader, { limit: 0 })).toEqual({ entries: [] });
  });
});
