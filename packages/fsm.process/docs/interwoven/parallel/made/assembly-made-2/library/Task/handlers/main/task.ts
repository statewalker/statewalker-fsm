import { call, change } from "../../lib/facts.ts";
import { read } from "../../lib/send.ts";

async function tell(ctx, kind) {
  const { motion, step } = ctx.variables;
  const who = (await read(ctx, "said-motions"))[motion].responsible;
  await change(ctx, "tasks", motion, (old) => {
    if (old?.step >= step) return undefined;
    const id = `task:${motion}:${kind}`;
    const news = old?.news ?? [];
    return { step, news: news.some((x) => x.id === id) ? news : [...news, { id, kind, about: motion, to: [who] }] };
  });
}
export const Assigned = (ctx) => tell(ctx, "your-task");
export const Overdue = (ctx) => tell(ctx, "task-overdue");
export const Searching = (ctx) =>
  void call(ctx, "find", "office.task", { kind: "find-responsible", member: null, about: ctx.variables.motion, data: {} }, `find:${ctx.variables.motion}`);
