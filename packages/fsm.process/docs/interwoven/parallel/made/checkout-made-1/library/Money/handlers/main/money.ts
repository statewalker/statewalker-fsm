import { orderMail } from "../../lib/acts.ts";
import { call, change } from "../../lib/facts.ts";

export const Refund = (ctx) => {
  const { p, amount } = ctx.variables;
  return void call(ctx, "refund", "payments.refund", { payment: p, amount }, `refund:${p}`);
};
export const Tell = async (ctx) => {
  if (!ctx.variables.silent) await orderMail(ctx, "mail", "money-back", `money-back:${ctx.variables.p}`);
};
export const Mark = (ctx) =>
  change(ctx, "money", ctx.variables.basket, (old) => ({ ...old, done: { ...old.done, [ctx.variables.p]: true } }));
