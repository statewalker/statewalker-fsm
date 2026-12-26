import { describe, expect, it } from "vitest";
import {
  evaluateTrigger,
  isTriggerDecl,
  observe,
  snapshotPlan,
  subscribe,
  type TriggerInput,
  watchFolder,
} from "../../src/definitions/index.ts";

const input = (over: Partial<TriggerInput> = {}): TriggerInput => ({
  now: 1_000,
  state: { enteredAt: 500, visit: 1 },
  values: {},
  lists: {},
  ...over,
});

describe("observe", () => {
  it("is a declaration: its watches and a function of a view of them", () => {
    const fn = () => undefined;
    const t = observe({ watch: ["var:a", "clock"] }, fn);
    expect(t).toEqual({ watch: ["var:a", "clock"], observe: fn });
    expect(isTriggerDecl(t)).toBe(true);
    expect(isTriggerDecl(() => "done")).toBe(false);
    expect(isTriggerDecl({ watch: ["nope"], observe: fn })).toBe(false);
  });

  it("returns an event, a proposal, or nothing", () => {
    const t = observe({ watch: ["var:order"] }, (d) =>
      (d.get("var:order.total") as number) > 10
        ? { event: "big", facts: { n: 1 }, assign: { size: "big" } }
        : d.get("var:order")
          ? "small"
          : undefined,
    );
    expect(evaluateTrigger(t, input()).proposal).toBeUndefined();
    expect(evaluateTrigger(t, input({ values: { "var:order": { total: 3 } } })).proposal).toEqual({
      event: "small",
    });
    expect(evaluateTrigger(t, input({ values: { "var:order": { total: 30 } } })).proposal).toEqual({
      event: "big",
      facts: { n: 1 },
      assign: { size: "big" },
    });
  });

  it("throws on a read outside its watches, the clock included", () => {
    const sloppy = observe({ watch: ["var:a"] }, (d) => (d.get("var:b") ? "x" : undefined));
    expect(() => evaluateTrigger(sloppy, input())).toThrow(/var:b.*outside the declared watches/);
    const clock = observe({ watch: ["var:a"] }, (d) => (d.reached(0) ? "x" : undefined));
    expect(() => evaluateTrigger(clock, input())).toThrow(/clock.*outside the declared watches/);
    const list = observe({ watch: ["var:a"] }, (d) =>
      d.list("file:/inbox").length ? "x" : undefined,
    );
    expect(() => evaluateTrigger(list, input())).toThrow(
      /file:\/inbox.*outside the declared watches/,
    );
  });

  it("throws on a read of a file below a watched folder key, as with folder/* (#335)", () => {
    for (const watch of ["shared:/gate", "shared:/gate/*"]) {
      const t = observe({ watch: [watch] }, (d) =>
        d.get(`shared:/gate/${"round-1"}.json`) ? "open" : undefined,
      );
      const values = { "shared:/gate": undefined };
      expect(() => evaluateTrigger(t, input({ values })), watch).toThrow(
        /shared:\/gate\/round-1\.json outside the declared watches/,
      );
    }
  });

  it("reads its visit's state data without declaring it", () => {
    const t = observe({ watch: [] }, (d) => (d.get("state:visit") === 1 ? "first" : undefined));
    expect(evaluateTrigger(t, input()).proposal).toEqual({ event: "first" });
  });

  it("reads the clock: reached(t) is now >= t, and t is a wake-up time until then", () => {
    const t = observe({ watch: ["clock"] }, (d) =>
      d.reached((d.get("state:enteredAt") as number) + 1_000) ? "late" : undefined,
    );
    expect(evaluateTrigger(t, input({ now: 1_000 }))).toEqual({ wakes: [1_500] });
    expect(evaluateTrigger(t, input({ now: 1_500 }))).toEqual({
      proposal: { event: "late" },
      wakes: [],
    });
    const never = observe({ watch: ["clock"] }, (d) => (d.reached(undefined) ? "x" : undefined));
    expect(evaluateTrigger(never, input())).toEqual({ wakes: [] });
  });

  it("lists a watched folder (names only) and every key of a watched kind (with values)", () => {
    const t = observe({ watch: ["file:/inbox/*", "child:*"] }, (d) => {
      const files = d.list("file:/inbox").map((e) => e.name);
      const ended = d
        .list("child:")
        .filter((c) => (d.get(`child:${c.name}`) as any).status !== "running");
      return `${files.join(",")}|${ended.length}`;
    });
    const result = evaluateTrigger(
      t,
      input({
        lists: {
          "file:/inbox/*": [{ name: "a.txt" }],
          "child:*": [{ name: "root.1" }, { name: "root.2" }],
        },
        values: { "child:root.1": { status: "completed" }, "child:root.2": { status: "running" } },
      }),
    );
    expect(result.proposal).toEqual({ event: "a.txt|1" });
  });

  it("refuses what is not an event", () => {
    const bad = observe({ watch: [] }, () => 42 as never);
    expect(() => evaluateTrigger(bad, input())).toThrow(/not an event/);
    const noEvent = observe({ watch: [] }, () => ({ facts: {} }) as never);
    expect(() => evaluateTrigger(noEvent, input())).toThrow(/not an event/);
  });
});

describe("subscribe", () => {
  const counter = subscribe(
    { watch: ["var:n"] },
    {
      init: (d) => d.get("var:n") ?? 0,
      on: (d, seen) => {
        const n = (d.get("var:n") as number) ?? 0;
        return n !== seen ? { event: "changed", seen: n } : { seen };
      },
    },
  );

  it("starts a cursor when armed, and emits on a difference from it", () => {
    expect(isTriggerDecl(counter)).toBe(true);
    expect(evaluateTrigger(counter, input({ values: { "var:n": 2 }, init: true }))).toEqual({
      seen: 2,
      wakes: [],
    });
    expect(evaluateTrigger(counter, input({ values: { "var:n": 2 }, seen: 2 }))).toEqual({
      seen: 2,
      wakes: [],
    });
    expect(evaluateTrigger(counter, input({ values: { "var:n": 3 }, seen: 2 }))).toEqual({
      proposal: { event: "changed" },
      seen: 3,
      wakes: [],
    });
  });

  it("watchFolder: one event per file added to or removed from a folder", () => {
    const inbox = watchFolder("/inbox", { added: "received", removed: "gone" });
    expect(inbox.watch).toEqual(["file:/inbox/*"]);
    const at = (names: string[], seen?: unknown, init?: boolean) =>
      evaluateTrigger(
        inbox,
        input({ lists: { "file:/inbox/*": names.map((name) => ({ name })) }, seen, init }),
      );
    const start = at(["a.txt"], undefined, true);
    expect(start.seen).toEqual(["a.txt"]);
    expect(at(["a.txt"], start.seen).proposal).toBeUndefined();
    const added = at(["a.txt", "b.txt"], start.seen);
    expect(added.proposal).toEqual({
      event: "received",
      facts: { name: "b.txt", path: "/inbox/b.txt" },
    });
    expect(added.seen).toEqual(["a.txt", "b.txt"]);
    const removed = at(["b.txt"], added.seen);
    expect(removed.proposal).toEqual({
      event: "gone",
      facts: { name: "a.txt", path: "/inbox/a.txt" },
    });
    expect(removed.seen).toEqual(["b.txt"]);
  });
});

describe("snapshotPlan: what the engine reads for a trigger's view", () => {
  it("reads keys, folder listings and kinds; not the clock or the visit's data", () => {
    expect(snapshotPlan(["var:a", "file:/inbox/*", "child:*", "clock", "state:enteredAt"])).toEqual(
      { keys: ["var:a"], folders: ["file:/inbox"], kinds: ["child"] },
    );
  });

  it("lists the root of the files or the shared data as folder `file:/` or `shared:/`", () => {
    // A rule `"finance/decision.txt" in shared` watches `shared:/*`: its listing was `shared:`,
    // which is no data key, and the run failed with `not a data key: shared:`.
    expect(snapshotPlan(["shared:/*", "file:/*"]).folders).toEqual(["shared:/", "file:/"]);
  });
});
