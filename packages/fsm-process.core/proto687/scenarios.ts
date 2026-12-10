// The Expense HITL scenario and a fan-out sub-process scenario, rewritten in both styles. The
// charts are the conformance ones (Expense: hitl-scenarios.ts) or modelled on them (Fan:
// spawn-scenarios.ts), normalised by the engine's own `normalizeChart`.
import { expenseLibrary } from "../src/conformance/hitl-scenarios.ts";
import { normalizeChart } from "../src/definitions/chart.ts";
import { normalizeAsks } from "../src/definitions/requests.ts";
import type { ProcessState } from "../src/definitions/types.ts";
import type { DesiredCode, ProcessCode } from "./api.ts";

function chart(raw: unknown): ProcessState {
  const { chart, problems } = normalizeChart(raw);
  if (!chart) throw new Error(`chart: ${JSON.stringify(problems)}`);
  // As the build does (validate.ts): each state's asks normalised (an approval gets its schema).
  const walk = (s: ProcessState) => {
    if (s.asks) s.asks = normalizeAsks(s.asks).asks;
    for (const c of s.states ?? []) walk(c);
  };
  walk(chart);
  return chart;
}

/** Expense's chart, plus a `withdraw` action on Review (to map `ctx.action`). */
export function expenseChart(): ProcessState {
  const raw = JSON.parse(expenseLibrary()["Expense/process.fsm.json"]);
  raw.transitions.push(["Review", "withdrawn", ""]);
  raw.states[1].events.withdrawn = "Withdrawn by its author.";
  return chart(raw);
}

export function fanCharts(): { Fan: ProcessState; Child: ProcessState } {
  return {
    Fan: chart({
      key: "Fan",
      transitions: [
        ["", "*", "Spread"],
        ["Spread", "joined", ""],
        ["Spread", "childFailed", "Recover"],
        ["Spread", "late", "Late"],
        ["Recover", "recovered", ""],
        ["Late", "gaveUp", ""],
      ],
      states: [
        {
          key: "Spread",
          spawns: ["Child"],
          after: { "1h": "late" },
          at: { deadline: "late" },
          events: { joined: "All done.", late: "Too late." },
        },
        { key: "Recover", events: { recovered: "Noted." } },
        { key: "Late", events: { gaveUp: "Gave up." } },
      ],
    }),
    Child: chart({
      key: "Child",
      transitions: [
        ["", "*", "Work"],
        ["Work", "done", ""],
        ["Work", "failed", ""],
      ],
      states: [{ key: "Work", events: { done: "Done." } }],
    }),
  };
}

// region expense-A
export const expenseA: ProcessCode = {
  handlers: {
    Collect: (ctx) => void ctx.form("details"),
    Review(ctx) {
      const expense = ctx.variables.expense as { title: string };
      ctx.form("ok", { message: `Approve "${expense.title}"?` });
      ctx.action("withdraw", { label: "Withdraw" });
    },
  },
  triggers: {
    Collect(ctx) {
      const a = ctx.form("details")?.answer;
      if (a?.action === "accept") return { event: "collected", assign: { expense: a.value } };
    },
    Review(ctx) {
      if (ctx.action("withdraw")?.run) return "withdrawn";
      const a = ctx.form("ok")?.answer;
      if (a?.action === "decline") return "declined";
      if (a?.action === "accept") return String(a.value.decision);
    },
  },
};
// endregion

// region expense-B
export const expenseB: DesiredCode = {
  states: {
    Collect(v) {
      const a = v.form("details")?.answer;
      if (a?.action !== "accept") return { forms: { details: true } };
      return { set: { expense: a.value }, event: "collected" };
    },
    Review(v) {
      const expense = v.variables.expense as { title: string };
      const a = v.form("ok")?.answer;
      return {
        forms: { ok: { message: `Approve "${expense.title}"?` } },
        actions: { withdraw: { label: "Withdraw" } },
        event: v.action("withdraw")?.run
          ? "withdrawn"
          : a?.action === "decline"
            ? "declined"
            : a?.action === "accept"
              ? String(a.value.decision)
              : undefined,
      };
    },
  },
};
// endregion

// region fan-A
export const fanA: ProcessCode = {
  handlers: {
    Spread(ctx) {
      const items = ctx.variables.items as string[];
      items.forEach((item, i) => ctx.spawn(String(i), "Child", { prefix: ctx.variables.prefix }, item));
    },
  },
  triggers: {
    Spread(ctx) {
      const children = ctx.children();
      if (children.length && children.every((c) => c.status === "completed")) return "joined";
    },
    Recover: () => "recovered",
    Late: () => "gaveUp",
  },
};
export const childA: ProcessCode = {
  handlers: {
    async Work(ctx) {
      if (ctx.item === "bad" || ctx.item === "hang") return;
      await ctx.files.write("out.txt", `${ctx.variables.prefix}:${ctx.item}`);
    },
  },
  triggers: {
    async Work(ctx) {
      if (ctx.item === "bad") return "failed";
      if (await ctx.files.exists("out.txt")) return "done";
    },
  },
};
// endregion

// region fan-B
export const fanB: DesiredCode = {
  states: {
    Spread(v) {
      const items = v.variables.items as string[];
      const children = v.children();
      const spawn = items.map((item, i) => [String(i), { process: "Child", parameters: { prefix: v.variables.prefix }, item }]);
      const done = children.length && children.every((c) => c.status === "completed");
      return { spawn: Object.fromEntries(spawn), event: done ? "joined" : undefined };
    },
    Recover: () => ({ event: "recovered" }),
    Late: () => ({ event: "gaveUp" }),
  },
};
export const childB: DesiredCode = {
  states: {
    Work(v) {
      if (v.item === "bad") return { event: "failed" };
      if (v.item === "hang") return {};
      return { files: { "out.txt": `${v.variables.prefix}:${v.item}` }, event: "done" };
    },
  },
};
// endregion

// Today's code for the same behaviour, for the line counts (Expense: hitl-scenarios.ts plus the
// action raced against the answer; Fan: spawn-scenarios.ts without its shared-data counting).
// region expense-legacy
export async function Collect(ctx: any) {
  ctx.variables.expense = (await ctx.ask("details")).value;
  return "collected";
}
export async function Review(ctx: any) {
  const withdrawn = ctx.action("withdraw", { label: "Withdraw" }).then(() => "withdrawn");
  const answered = ctx.ask("ok", { message: `Approve "${ctx.variables.expense.title}"?` });
  const decided = answered.then((a: any) => (a.action === "decline" ? "declined" : a.value.decision));
  return Promise.race([withdrawn, decided]);
}
// endregion
// region fan-legacy
export async function Spread(ctx: any) {
  const children = [];
  for (const item of ctx.variables.items ?? []) {
    children.push(await ctx.spawn("Child", { prefix: ctx.variables.prefix }, item));
  }
  const ends = await Promise.all(children.map((c: any) => c.finished));
  if (ends.every((e: any) => e.status === "completed")) ctx.propose("joined");
}
export const Recover = () => "recovered";
export const Late = () => "gaveUp";
export async function Work(ctx: any) {
  if (ctx.item === "bad") throw new Error("a bad item");
  await ctx.files.write("out.txt", `${ctx.variables.prefix}:${ctx.item}`);
  ctx.propose("done");
}
// endregion
