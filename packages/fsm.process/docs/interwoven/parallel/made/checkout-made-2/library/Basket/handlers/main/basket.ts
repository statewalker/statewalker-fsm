import { call, change } from "../../lib/facts.ts";
import { goods, mail, sum } from "../../lib/words.ts";

const deal = (ctx, is) => {
  const { basket, email, wish } = ctx.variables;
  return change(ctx, "deals", basket, () => ({ email, is, press: wish }));
};

export async function Holding(ctx) {
  const { basket, items, wish } = ctx.variables;
  await deal(ctx, "open");
  await call(ctx, "hold", "warehouse.hold", { basket, items: goods(items) }, `hold:${basket}:${wish}`);
}
export async function Short(ctx) {
  const { basket, email, wish, missing } = ctx.variables;
  await mail(ctx, "shortMail", email, "goods-short", basket, `${basket}:${wish}`, { missing });
}
export const Forgotten = (ctx) => deal(ctx, "short");
export async function Closing(ctx) {
  const { basket, email, items, hold, wish, gen } = ctx.variables;
  await change(ctx, "baskets", basket, (old) => old ?? { is: "bought", email, items, amount: sum(items), hold, wish, gen });
}
export const ThrownAway = (ctx) => change(ctx, "baskets", ctx.variables.basket, (old) => old ?? { is: "gone" });
