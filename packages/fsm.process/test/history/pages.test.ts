// Run-wide pages of the history (statewalker-root#664): entries of every instance merged by stamp,
// from a stamp, up to a limit, read only as far as the page needs.
import { describe, expect, it } from "vitest";
import type { HistoryEntry } from "../../src/history/index.ts";
import { readLastPage, readPage } from "../../src/history/pages.ts";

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

  it("names where each unfinished instance stands when cut, and a page from there opens an instance only once its entry is due (statewalker-fsm#289)", async () => {
    const { reader, read } = logs(all);
    const first = await readPage(Object.keys(all), reader, { limit: 3 });
    expect(first.ahead).toEqual(
      new Map([
        ["root", "a4"],
        ["root.1", "a5"],
        ["root.2", "a6"],
      ]),
    );
    read.clear();
    const second = await readPage(
      Object.keys(all),
      reader,
      { since: first.next, limit: 1 },
      first.ahead,
    );
    expect(second.entries.map((e) => e.stamp)).toEqual(["a4"]);
    // root's entry is taken, then a5 cuts the page: root.2 (a6) is never opened.
    expect(read.has("root.2")).toBe(false);
    expect(second.ahead?.get("root.2")).toBe("a6");
    const rest = await readPage(Object.keys(all), reader, { since: second.next }, second.ahead);
    expect(rest.entries.map((e) => e.stamp)).toEqual(["a5", "a6", "a7"]);
    expect(rest.next).toBeUndefined();
  });

  it("gives an empty page for a limit of 0", async () => {
    const { reader } = logs(all);
    expect(await readPage(Object.keys(all), reader, { limit: 0 })).toEqual({ entries: [] });
  });
});

/** The same logs read backwards, newest first, before a stamp. */
function backwards(byInstance: Record<string, HistoryEntry[]>) {
  const opened = new Set<string>();
  return {
    opened,
    reader: async function* (instance: string) {
      opened.add(instance);
      for (const e of [...(byInstance[instance] ?? [])].reverse()) yield e;
    },
  };
}

describe("the last page of a run's history (statewalker-fsm#235)", () => {
  it("gives the last entries of the instances, merged by stamp, oldest first", async () => {
    const { reader } = backwards(all);
    const page = await readLastPage(Object.keys(all), reader, { limit: 3 });
    expect(page.entries.map((e) => e.stamp)).toEqual(["a5", "a6", "a7"]);
    expect(page.next).toBeUndefined();
    const whole = await readLastPage(Object.keys(all), reader, {});
    expect(whole.entries.map((e) => e.stamp)).toEqual(["a1", "a2", "a3", "a4", "a5", "a6", "a7"]);
    expect(await readLastPage(Object.keys(all), reader, { limit: 0 })).toEqual({ entries: [] });
  });

  it("opens no instance whose known last entry is older than the page", async () => {
    const { reader, opened } = backwards(all);
    // root.1 ended at a5: with the last 2 entries (a6, a7), it is never read.
    const page = await readLastPage(Object.keys(all), reader, {
      limit: 2,
      last: new Map([["root.1", "a5"]]),
    });
    expect(page.entries.map((e) => e.stamp)).toEqual(["a6", "a7"]);
    expect([...opened].sort()).toEqual(["root", "root.2"]);
    const three = await readLastPage(Object.keys(all), backwards(all).reader, {
      limit: 3,
      last: new Map([["root.1", "a5"]]),
    });
    expect(three.entries.map((e) => e.stamp)).toEqual(["a5", "a6", "a7"]);
  });
});
