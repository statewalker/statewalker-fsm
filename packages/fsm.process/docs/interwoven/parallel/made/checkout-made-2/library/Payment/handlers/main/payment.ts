import { call, change } from "../../lib/facts.ts";
import { mail } from "../../lib/words.ts";

const read = async (ctx, file) => JSON.parse((await ctx.shared.read(`${file}.json`))?.content ?? "{}");
const id = (ctx) => `${ctx.variables.basket}-${ctx.variables.k}`;

/** What became of this request. */
const become = async (ctx, is) => {
  const email = ctx.variables.email ?? (await read(ctx, "baskets"))[ctx.variables.basket]?.email;
  await change(ctx, "payments", id(ctx), () => ({ email, is }));
};

export async function Requesting(ctx) {
  const { basket, amount } = ctx.variables;
  await call(ctx, "request", "payments.request", { basket, amount }, `pay:${id(ctx)}`);
}
export const Stopping = (ctx) => void call(ctx, "stop", "payments.stop", { payment: ctx.variables.payment }, `stop:${ctx.variables.payment}`);
export const Rejected = (ctx) => become(ctx, "rejected");
export const Stopped = (ctx) => become(ctx, "stopped");

export async function Claiming(ctx) {
  const { basket, payment } = ctx.variables;
  // paid, unless cancelled or paid already; after giving up it is still paid
  await change(ctx, "money", basket, (old) => (!old || old.is === "dropped" ? { is: "paid", payment } : undefined));
  await become(ctx, "confirmed");
}
export async function Surplus(ctx) {
  const { basket, payment, amount } = ctx.variables;
  await become(ctx, "surplus");
  await call(ctx, "refund", "payments.refund", { payment, amount }, `refund:${payment}`);
}
export async function TellingMoneyBack(ctx) {
  const { basket, email, payment, gen } = ctx.variables;
  if (((await read(ctx, "accounts"))[email]?.erased ?? 0) > gen) return;
  await mail(ctx, "moneyBackMail", email, "money-back", basket, `${basket}:${payment}`);
}
export const Refunded = (ctx) => become(ctx, "confirmed");
