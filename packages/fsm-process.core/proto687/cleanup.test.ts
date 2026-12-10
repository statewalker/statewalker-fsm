// Exit handling (#687 point 5): a state's activation creates a temporary folder; it is removed
// when the state exits, even after an unload and reload in between, and a crash between two
// cleanup steps resumes safely. Option (i): an exit handler; option (ii): cleanups recorded as data.
import { describe, expect, it } from "vitest";
import type { Actor } from "../src/core/ports.ts";
import type { DesiredCode, ProcessCode } from "./api.ts";
import { Interpreter, type Library } from "./interp.ts";
import { readRecord } from "./record.ts";
import { childA, expenseA, expenseB, expenseChart, fanA, fanCharts } from "./scenarios.ts";
import { MemStore } from "./store.ts";

const bob: Actor = { kind: "person", id: "bob" };

/** A store that crashes once, on the first removal of a path containing `crashOn`. */
class CrashingStore extends MemStore {
  crashOn?: string;
  override async remove(path: string) {
    if (this.crashOn && path.includes(this.crashOn)) {
      this.crashOn = undefined;
      throw new Error("crash");
    }
    return super.remove(path);
  }
}

const tmp = (folder: string) => `runs/r1/instances/root/data/tmp/${folder}/scratch.txt`;

// region cleanup-i
const expenseExitHandler: ProcessCode = {
  ...expenseA,
  handlers: {
    ...expenseA.handlers,
    async Collect(ctx) {
      await ctx.files.write("tmp/a/scratch.txt", "a");
      await ctx.files.write("tmp/b/scratch.txt", "b");
      ctx.form("details");
    },
  },
  exits: {
    async Collect(ctx) {
      await ctx.files.removeFolder("tmp/a");
      await ctx.files.removeFolder("tmp/b");
    },
  },
};
// endregion

// region cleanup-ii
const expenseRecorded: ProcessCode = {
  ...expenseA,
  handlers: {
    ...expenseA.handlers,
    async Collect(ctx) {
      await ctx.files.write("tmp/a/scratch.txt", "a");
      ctx.onExit("a", "removeFolder", { path: "tmp/a" });
      await ctx.files.write("tmp/b/scratch.txt", "b");
      ctx.onExit("b", "removeFolder", { path: "tmp/b" });
      ctx.form("details");
    },
  },
};
// endregion

const expenseRecordedB: DesiredCode = {
  ...expenseB,
  states: {
    ...expenseB.states,
    Collect(v) {
      const a = v.form("details")?.answer;
      if (a?.action === "accept") return { set: { expense: a.value }, event: "collected" };
      return {
        forms: { details: true },
        files: { "tmp/a/scratch.txt": "a", "tmp/b/scratch.txt": "b" },
        onExit: {
          a: { kind: "removeFolder", params: { path: "tmp/a" } },
          b: { kind: "removeFolder", params: { path: "tmp/b" } },
        },
      };
    },
  },
};

function harness(code: ProcessCode | DesiredCode, replay: boolean) {
  const store = new CrashingStore();
  const stats = { checkpoints: 0, replays: 0, handlerRuns: 0, triggerRuns: 0, exitRuns: {} as Record<string, number> };
  const library: Library = { Expense: { chart: expenseChart(), code } };
  // Every operation gets a new interpreter: nothing survives in memory between operations.
  const engine = () => new Interpreter({ store, library, clock: () => 1_000_000, replay, stats });
  return { store, stats, engine };
}

const details = { action: "accept" as const, value: { title: "Taxi", amount: 12 } };

for (const [option, code] of [
  ["(i) exit handler", expenseExitHandler],
  ["(ii) recorded cleanups", expenseRecorded],
  ["(ii) recorded cleanups, style B", expenseRecordedB],
] as const) {
  for (const replay of [false, true]) {
    describe(`exit handling ${option}, replay ${replay ? "everything" : "off"}`, () => {
      it("a temporary folder created on entry is removed on exit across a reload", async () => {
        const h = harness(code, replay);
        await h.engine().start("r1", "Expense");
        expect(await h.store.get(tmp("a"))).toBe("a");
        // Unloaded: only the store holds the run. A new interpreter answers; the exit removes it.
        await h.engine().submit("r1", "root", "details", details, bob);
        expect(await h.store.get(tmp("a"))).toBeUndefined();
        expect(await h.store.get(tmp("b"))).toBeUndefined();
        const r = await readRecord(h.store, "r1", "root");
        expect([r.path, r.transition, r.cleanups]).toEqual([["Expense", "Review"], undefined, []]);
      });

      it("a crash between two cleanup steps resumes on reload; each step is safe to re-run", async () => {
        const h = harness(code, replay);
        await h.engine().start("r1", "Expense");
        h.store.crashOn = "tmp/b/"; // option (i) removes a then b; option (ii) runs b's cleanup first
        await expect(h.engine().submit("r1", "root", "details", details, bob)).rejects.toThrow("crash");
        const crashed = await readRecord(h.store, "r1", "root");
        expect(crashed.transition?.event).toBe("collected");
        expect(crashed.path).toEqual(["Expense", "Collect"]);
        expect(await h.store.get(tmp("b"))).toBe("b");
        // Reloaded later: the stored transition is resumed before anything else.
        await h.engine().tick("r1");
        expect(await h.store.get(tmp("a"))).toBeUndefined();
        expect(await h.store.get(tmp("b"))).toBeUndefined();
        expect((await readRecord(h.store, "r1", "root")).path).toEqual(["Expense", "Review"]);
        if (!replay && option === "(i) exit handler") {
          expect(h.stats.exitRuns).toEqual({ "root/Collect": 2 }); // the whole handler again
        }
        if (!replay && option !== "(i) exit handler") {
          // b crashed and ran again; a ran once (b was recorded last, so it runs first).
          expect(h.stats.exitRuns).toEqual({ "root/b": 2, "root/a": 1 });
        }
      });

      it("a cancelled run runs its exits and cleanups", async () => {
        const h = harness(code, replay);
        await h.engine().start("r1", "Expense");
        await h.engine().cancel("r1");
        const r = await readRecord(h.store, "r1", "root");
        expect([r.status, r.event, r.path]).toEqual(["cancelled", "cancel", []]);
        expect(await h.store.get(tmp("a"))).toBeUndefined();
        expect(await h.store.get(tmp("b"))).toBeUndefined();
      });
    });
  }
}

describe("a child cancelled by its parent's exit", () => {
  for (const [option, child] of [
    [
      "(i)",
      {
        ...childA,
        handlers: { Work: async (ctx) => void (await ctx.files.write("tmp/w/x.txt", "x")) },
        exits: { Work: (ctx) => ctx.files.removeFolder("tmp/w") },
      } satisfies ProcessCode,
    ],
    [
      "(ii)",
      {
        ...childA,
        handlers: {
          async Work(ctx) {
            await ctx.files.write("tmp/w/x.txt", "x");
            ctx.onExit("w", "removeFolder", { path: "tmp/w" });
          },
        },
      } satisfies ProcessCode,
    ],
  ] as const) {
    for (const replay of [false, true]) {
      it(`${option}, replay ${replay}: unwinds and removes its folder`, async () => {
        const store = new MemStore();
        let time = 0;
        const charts = fanCharts();
        const library: Library = {
          Fan: { chart: charts.Fan, code: fanA },
          Child: { chart: charts.Child, code: { ...child, triggers: {} } }, // never done: it hangs
        };
        const engine = () => new Interpreter({ store, library, clock: () => time, replay });
        await engine().start("r1", "Fan", { items: ["x"], prefix: "p" });
        expect(await store.get("runs/r1/instances/root.1/data/tmp/w/x.txt")).toBe("x");
        time += 3_600_000;
        await engine().tick("r1");
        const c = await readRecord(store, "r1", "root.1");
        expect([c.status, c.event, c.path]).toEqual(["cancelled", "cancel", []]);
        expect(await store.get("runs/r1/instances/root.1/data/tmp/w/x.txt")).toBeUndefined();
        expect((await readRecord(store, "r1", "root")).event).toBe("gaveUp");
      });
    }
  }
});

describe("replay everything fails a cleanup that is not idempotent", () => {
  it("(ii) a process cleanup kind that appends", async () => {
    const appending: ProcessCode = {
      ...expenseA,
      handlers: {
        ...expenseA.handlers,
        Collect(ctx) {
          ctx.onExit("log", "appendLog", { line: "left" });
          ctx.form("details");
        },
      },
      cleanups: {
        async appendLog(params, files) {
          await files.write("log.txt", `${(await files.read("log.txt")) ?? ""}${params.line}\n`);
        },
      },
    };
    const h = harness(appending, true);
    await h.engine().start("r1", "Expense");
    await expect(h.engine().submit("r1", "root", "details", details, bob)).rejects.toThrow(
      /cleanup log of Collect is not idempotent/,
    );
  });
});
