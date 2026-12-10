import { describe, expect, it } from "vitest";
import type { Actor } from "../src/core/ports.ts";
import type { DesiredCode, ProcessCode } from "./api.ts";
import { Interpreter, type Library, NonIdempotentError } from "./interp.ts";
import { listRecords, openForms, readRecord } from "./record.ts";
import {
  childA,
  childB,
  expenseA,
  expenseB,
  expenseChart,
  fanA,
  fanB,
  fanCharts,
} from "./scenarios.ts";
import { MemStore } from "./store.ts";

const bob: Actor = { kind: "person", id: "bob" };
const HOUR = 3_600_000;

function harness(library: Library, replay: boolean) {
  const store = new MemStore();
  let time = 1_000_000;
  const stats = { checkpoints: 0, replays: 0, handlerRuns: 0, triggerRuns: 0 };
  // Every operation gets a brand-new interpreter: nothing survives in memory between them.
  const engine = () => new Interpreter({ store, library, clock: () => time, replay, stats });
  return {
    store,
    stats,
    engine,
    advance: (ms: number) => {
      time += ms;
    },
    now: () => time,
  };
}

const expenseLib = (code: ProcessCode | DesiredCode): Library => ({
  Expense: { chart: expenseChart(), code },
});
const fanLib = (fan: ProcessCode | DesiredCode, child: ProcessCode | DesiredCode): Library => {
  const charts = fanCharts();
  return { Fan: { chart: charts.Fan, code: fan }, Child: { chart: charts.Child, code: child } };
};

for (const [style, expense, fan, child] of [
  ["A (handlers + observing triggers)", expenseA, fanA, childA],
  ["B (desired state)", expenseB, fanB, childB],
] as const) {
  for (const replay of [false, true]) {
    describe(`style ${style}, replay ${replay ? "everything" : "off"}`, () => {
      it("Expense: forms are data; answers are submissions the triggers observe", async () => {
        const h = harness(expenseLib(expense), replay);
        await h.engine().start("r1", "Expense");
        let open = openForms(await listRecords(h.store, "r1"));
        expect(open.map((f) => f.id)).toEqual(["details"]);
        // A refused submission changes nothing.
        expect(await h.engine().submit("r1", "root", "details", { action: "accept", value: { title: "Taxi" } }, bob)).toMatch(/amount/);
        expect(await h.engine().submit("r1", "root", "details", { action: "accept", value: { title: "Taxi", amount: 12 } }, bob)).toBeUndefined();
        open = openForms(await listRecords(h.store, "r1"));
        expect(open.map((f) => [f.id, f.request.message])).toEqual([["ok", 'Approve "Taxi"?']]);
        // The waiting run is only data: a second submission of the old form is stale.
        expect(await h.engine().submit("r1", "root", "details", { action: "accept", value: { title: "Bus", amount: 1 } }, bob)).toBe("gone");
        await h.engine().submit("r1", "root", "ok", { action: "accept", value: { decision: "approve" } }, bob);
        const root = await readRecord(h.store, "r1", "root");
        expect([root.status, root.event, root.variables]).toEqual(["completed", "approve", { expense: { title: "Taxi", amount: 12 } }]);
        expect(root.data).toEqual([]);
        if (replay) expect(h.stats.replays).toBeGreaterThan(0);
      });

      it("Expense: a decline and an action are data too", async () => {
        const h = harness(expenseLib(expense), replay);
        await h.engine().start("r1", "Expense");
        await h.engine().submit("r1", "root", "details", { action: "accept", value: { title: "Taxi", amount: 12 } }, bob);
        await h.engine().runAction("r1", "root", "withdraw", {}, bob);
        expect((await readRecord(h.store, "r1", "root")).event).toBe("withdrawn");
        const h2 = harness(expenseLib(expense), replay);
        await h2.engine().start("r1", "Expense");
        await h2.engine().submit("r1", "root", "details", { action: "accept", value: { title: "Taxi", amount: 12 } }, bob);
        await h2.engine().submit("r1", "root", "ok", { action: "decline", reason: "not mine" }, bob);
        expect((await readRecord(h2.store, "r1", "root")).event).toBe("declined");
      });

      it("Fan: children are data; the parent joins by observing their status", async () => {
        const h = harness(fanLib(fan, child), replay);
        await h.engine().start("r1", "Fan", { items: ["a", "b", "c"], prefix: "p" });
        const records = await listRecords(h.store, "r1");
        expect(records.map((r) => [r.instance, r.status, r.event]).sort()).toEqual([
          ["root", "completed", "joined"],
          ["root.1", "completed", "done"],
          ["root.2", "completed", "done"],
          ["root.3", "completed", "done"],
        ]);
        expect(await h.store.get("runs/r1/instances/root.2/data/out.txt")).toBe("p:b");
      });

      it("Fan: a failed child is observed as childFailed", async () => {
        const h = harness(fanLib(fan, child), replay);
        await h.engine().start("r1", "Fan", { items: ["a", "bad"], prefix: "p" });
        const root = await readRecord(h.store, "r1", "root");
        expect([root.status, root.event]).toEqual(["completed", "recovered"]);
      });

      it("Fan: an `after` timer is data; the run waits holding nothing, the clock moves, exit cancels the child", async () => {
        const h = harness(fanLib(fan, child), replay);
        await h.engine().start("r1", "Fan", { items: ["a", "hang"], prefix: "p" });
        expect(await h.engine().nextAlarm("r1")).toBe(h.now() + HOUR);
        h.advance(HOUR - 1);
        await h.engine().tick("r1");
        expect((await readRecord(h.store, "r1", "root")).path).toEqual(["Fan", "Spread"]);
        h.advance(1);
        await h.engine().tick("r1");
        const records = await listRecords(h.store, "r1");
        expect(records.map((r) => [r.instance, r.status, r.event]).sort()).toEqual([
          ["root", "completed", "gaveUp"],
          ["root.1", "completed", "done"],
          ["root.2", "cancelled", "cancel"],
        ]);
      });

      it("Fan: an `at` timer reads its time from the variables", async () => {
        const h = harness(fanLib(fan, child), replay);
        await h.engine().start("r1", "Fan", { items: ["hang"], prefix: "p", deadline: h.now() + 60_000 });
        h.advance(60_000);
        await h.engine().tick("r1");
        expect((await readRecord(h.store, "r1", "root")).event).toBe("gaveUp");
      });
    });
  }
}

describe("replay everything fails code that is not idempotent", () => {
  const run = async (code: ProcessCode | DesiredCode) => {
    const h = harness(expenseLib(code), true);
    await h.engine().start("r1", "Expense");
    await h.engine().submit("r1", "root", "details", { action: "accept", value: { title: "Taxi", amount: 12 } }, bob);
    await h.engine().submit("r1", "root", "ok", { action: "accept", value: { decision: "approve" } }, bob);
    return (await readRecord(h.store, "r1", "root")).event;
  };
  const withA = (handlers: ProcessCode["handlers"], more: Partial<ProcessCode> = {}): ProcessCode => ({
    ...expenseA,
    ...more,
    handlers: { ...expenseA.handlers, ...handlers },
  });

  it("a handler that counts its runs", async () => {
    const counting = withA({
      Collect(ctx) {
        ctx.variables.entries = ((ctx.variables.entries as number) ?? 0) + 1;
        ctx.form("details");
      },
    });
    await expect(run(counting)).rejects.toThrow(NonIdempotentError);
    // Without the replay mode the same code runs to its end: only the replay catches it.
    const h = harness(expenseLib(counting), false);
    await h.engine().start("r1", "Expense");
    await h.engine().submit("r1", "root", "details", { action: "accept", value: { title: "T", amount: 1 } }, bob);
    expect((await readRecord(h.store, "r1", "root")).variables.entries).toBe(1);
  });

  it("a handler that appends to a file", async () => {
    const appending = withA({
      async Collect(ctx) {
        await ctx.files.write("log.txt", `${(await ctx.files.read("log.txt")) ?? ""}entered\n`);
        ctx.form("details");
      },
    });
    await expect(run(appending)).rejects.toThrow(/log\.txt/);
  });

  it("the idempotent forms of both pass: set, not increment; write whole, not append", async () => {
    const idempotent = withA({
      async Collect(ctx) {
        ctx.variables.entered = true;
        await ctx.files.write("log.txt", `entered at ${ctx.now()}\n`);
        ctx.form("details");
      },
    });
    expect(await run(idempotent)).toBe("approve");
  });

  it("a trigger with hidden memory answers differently", async () => {
    let seen = 0;
    const flaky = withA({}, {
      triggers: { ...expenseA.triggers, Collect: () => (++seen % 2 ? undefined : "collected") },
    });
    await expect(run(flaky)).rejects.toThrow(/answers/);
  });

  it("a trigger cannot write: its data is frozen", async () => {
    const writing = withA({}, {
      triggers: {
        ...expenseA.triggers,
        Collect(ctx) {
          (ctx.variables as Record<string, unknown>).peeked = true;
          return undefined;
        },
      },
    });
    await expect(run(writing)).rejects.toThrow(TypeError);
  });

  it("an exit action that appends", async () => {
    const exiting = withA({}, {
      exits: { Collect: (ctx) => void (ctx.variables.exits = ((ctx.variables.exits as number) ?? 0) + 1) },
    });
    await expect(run(exiting)).rejects.toThrow(/exit action of Collect/);
    const fine = withA({}, { exits: { Collect: (ctx) => void (ctx.variables.collectedAt = ctx.now()) } });
    expect(await run(fine)).toBe("approve");
  });

  it("style B: a desired state that increments, or reads the clock into data", async () => {
    const inc: DesiredCode = {
      states: {
        ...expenseB.states,
        Collect: (v) => ({ ...(expenseB.states.Collect(v) as object), set: { n: ((v.variables.n as number) ?? 0) + 1 } }),
      },
    };
    await expect(run(inc)).rejects.toThrow(NonIdempotentError);
    const clock: DesiredCode = {
      states: { ...expenseB.states, Collect: (v) => ({ forms: { details: true }, set: { seen: v.now() } }) },
    };
    await expect(run(clock)).rejects.toThrow(NonIdempotentError);
  });
});

describe("measurements", () => {
  it("checkpoints, handler and trigger runs per scenario", async () => {
    const rows: string[] = [];
    for (const [name, code] of [["A", expenseA], ["B", expenseB]] as const) {
      for (const replay of [false, true]) {
        const h = harness(expenseLib(code), replay);
        await h.engine().start("r1", "Expense");
        await h.engine().submit("r1", "root", "details", { action: "accept", value: { title: "Taxi", amount: 12 } }, bob);
        await h.engine().submit("r1", "root", "ok", { action: "accept", value: { decision: "approve" } }, bob);
        rows.push(`Expense ${name} replay=${replay}: ${JSON.stringify(h.stats)}`);
      }
    }
    console.log(rows.join("\n"));
  });
});
