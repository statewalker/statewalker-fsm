// A visit's trigger input kept from one evaluation to the next (statewalker-fsm#217): a kind that
// only grows (`child:*`) is read only for its new keys and the keys that changed.
import { describe, expect, it } from "vitest";
import {
  type DataKey,
  type TriggerData,
  TriggerSnapshot,
  triggerInput,
} from "../../src/core/index.ts";

/** Children by id, and a count of the reads of each key. */
function children() {
  const ids: string[] = [];
  const status = new Map<string, string>();
  const reads = new Map<string, number>();
  const data: TriggerData = {
    read: (key: DataKey) => {
      reads.set(key, (reads.get(key) ?? 0) + 1);
      const id = key.slice("child:".length);
      return Object.freeze({ instance: id, status: status.get(id) });
    },
    list: async () => ids.map((name) => ({ name })),
    appendOnly: (kind) => (kind === "child" ? ids : undefined),
  };
  const add = (id: string, s = "running") => {
    ids.push(id);
    status.set(id, s);
  };
  return { data, add, status, reads };
}

const base = { now: 0, state: {} };
const watch: DataKey[] = ["child:*"];

describe("a trigger snapshot", () => {
  it("reads a child once, then again only when it changed", async () => {
    const c = children();
    for (const id of ["root.1", "root.2", "root.3"]) c.add(id);
    const snapshot = new TriggerSnapshot();
    const first = await triggerInput(watch, c.data, base, snapshot);
    expect(first.lists["child:*"]).toEqual([
      { name: "root.1" },
      { name: "root.2" },
      { name: "root.3" },
    ]);
    expect(first.values["child:root.2"]).toMatchObject({ status: "running" });

    c.status.set("root.2", "completed");
    snapshot.changed(["child:root.2"]);
    c.add("root.4");
    const second = await triggerInput(watch, c.data, base, snapshot);
    expect(second.values["child:root.2"]).toMatchObject({ status: "completed" });
    expect(second.lists["child:*"].map((e) => e.name)).toEqual([
      "root.1",
      "root.2",
      "root.3",
      "root.4",
    ]);
    expect(Object.fromEntries(c.reads)).toEqual({
      "child:root.1": 1,
      "child:root.2": 2,
      "child:root.3": 1,
      "child:root.4": 1,
    });
  });

  it("ignores changes of keys it does not hold, and reads every child without one", async () => {
    const c = children();
    c.add("root.1");
    const snapshot = new TriggerSnapshot();
    snapshot.changed(["child:root.9", "var:x"]);
    await triggerInput(watch, c.data, base, snapshot);
    await triggerInput(watch, c.data, base, snapshot);
    expect(c.reads.get("child:root.1")).toBe(1);
    // Without a snapshot, each evaluation reads every child (the input of one evaluation alone).
    await triggerInput(watch, c.data, base);
    await triggerInput(watch, c.data, base);
    expect(c.reads.get("child:root.1")).toBe(3);
  });

  it("forgets the keys a kind that is not append-only no longer lists", async () => {
    const vars: Record<string, unknown> = { a: 1, approved: true };
    const data: TriggerData = {
      read: (key) => vars[key.slice("var:".length)],
      list: async () => Object.keys(vars).map((name) => ({ name })),
      appendOnly: () => undefined,
    };
    const snapshot = new TriggerSnapshot();
    const first = await triggerInput(["var:*"], data, base, snapshot);
    expect(first.values).toEqual({ "var:a": 1, "var:approved": true });
    delete vars.approved;
    const second = await triggerInput(["var:*"], data, base, snapshot);
    expect(second.values).toEqual({ "var:a": 1 });
    expect("var:approved" in second.values).toBe(false);
  });

  it("reads afresh a kind its data does not keep append-only", async () => {
    let reads = 0;
    const data: TriggerData = {
      read: () => ++reads,
      list: async () => [{ name: "a" }],
      appendOnly: () => undefined,
    };
    const snapshot = new TriggerSnapshot();
    await triggerInput(["job:*"], data, base, snapshot);
    const again = await triggerInput(["job:*"], data, base, snapshot);
    expect(reads).toBe(2);
    expect(again.values["job:a"]).toBe(2);
  });
});
