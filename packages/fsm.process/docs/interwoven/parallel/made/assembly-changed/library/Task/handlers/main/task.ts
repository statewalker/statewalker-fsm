import { call } from "../../lib/facts.ts";
import { tell } from "../../lib/mail.ts";

const toThem = (kind) => (ctx) => tell(ctx, "mail", ctx.variables.responsible, kind, ctx.variables.motion, ctx.variables.motion);
export const TellResponsible = toThem("your-task");
export const TellOverdue = toThem("task-overdue");
export function FindOther(ctx) {
  const { motion } = ctx.variables;
  call(ctx, "mail", "office.task", { kind: "find-responsible", member: null, about: motion, data: {} }, `find:${motion}`);
}
