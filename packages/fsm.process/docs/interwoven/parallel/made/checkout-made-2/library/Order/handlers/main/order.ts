import { call, change } from "../../lib/facts.ts";
import { goods, mail } from "../../lib/words.ts";

const deal = (ctx, is) => change(ctx, "deals", ctx.variables.basket, (old) => ({ ...old, email: ctx.variables.email, is }));
const ask = (ctx, what) => change(ctx, "asks", ctx.variables.basket, (old) => ({ ...old, ...what(old ?? {}) }));
const close = (ctx, is) => change(ctx, "money", ctx.variables.basket, (old) => old ?? { is }); // money or not: the first wins

/** A mail about this order; none after the account was erased. */
async function tell(ctx, name, kind, about = ctx.variables.basket) {
  const { basket, email, gen } = ctx.variables;
  const accounts = JSON.parse((await ctx.shared.read("accounts.json"))?.content ?? "{}");
  if ((accounts[email]?.erased ?? 0) > gen) return;
  await mail(ctx, name, email, kind, basket, about);
}
const refund = (ctx, name) => {
  const { payment, amount } = ctx.variables;
  return call(ctx, name, "payments.refund", { payment, amount }, `refund:${payment}`);
};
const free = (ctx, name) => call(ctx, name, "warehouse.free", { hold: ctx.variables.hold }, `free:${ctx.variables.hold}`);

export const Unpaid = (ctx) => ask(ctx, (old) => ({ upto: Math.max(old.upto ?? 0, ctx.variables.k), first: old.first ?? ctx.variables.now }));
export const Rejected = (ctx) => tell(ctx, "rejectedMail", "payment-rejected", `${ctx.variables.basket}:${ctx.variables.k}`);
export const StopToCancel = (ctx) => ask(ctx, () => ({ stop: true }));
export const CloseCancel = (ctx) => close(ctx, "cancelled");
export const StopToDrop = (ctx) => ask(ctx, () => ({ stop: true }));
export const CloseDrop = (ctx) => close(ctx, "dropped");
export const FreeingDropped = (ctx) => free(ctx, "dropFree");
export const TellingDropped = (ctx) => tell(ctx, "droppedMail", "order-dropped");
export const Dropped = (ctx) => deal(ctx, "over");
export async function Rehold(ctx) {
  const { basket, items } = ctx.variables;
  await deal(ctx, "open");
  await call(ctx, "rehold", "warehouse.hold", { basket, items: goods(items) }, `rehold:${basket}`);
}

export async function Writing(ctx) {
  const { basket, email, amount, payment } = ctx.variables;
  await call(ctx, "write", "orders.write", { basket, email, amount, payment }, `write:${basket}`);
}
export const Confirming = (ctx) => tell(ctx, "confirmedMail", "order-confirmed");
export async function BookingCourier(ctx) {
  const { basket, order } = ctx.variables;
  await call(ctx, "book", "courier.book", { basket, order }, `book:${basket}`);
}
export const SendingOnWay = (ctx) => tell(ctx, "onWayMail", "on-its-way");
export const Kept = (ctx) => deal(ctx, "over");
export const TooLate = (ctx) => tell(ctx, "lateMail", "too-late");
export const Refusing = (ctx) => tell(ctx, "refusedMail", "return-refused");

export const Recalling = (ctx) => void call(ctx, "recall", "courier.recall", { parcel: ctx.variables.parcel }, `recall:${ctx.variables.parcel}`);
export const Refunding = (ctx) => void refund(ctx, "cancelRefund");
export const Freeing = (ctx) => void free(ctx, "cancelFree");
export const TellingCancelled = (ctx) => tell(ctx, "cancelledMail", "cancelled");

export const GivingBack = (ctx) => void refund(ctx, "backRefund");
export const GivingBackQuietly = (ctx) => void refund(ctx, "quietRefund");
export const TellingMoneyBack = (ctx) => tell(ctx, "moneyBackMail", "money-back", `${ctx.variables.basket}:${ctx.variables.payment}`);

export const Cancelled = (ctx) => deal(ctx, "over");
export const Returned = (ctx) => deal(ctx, "over");
export const Refused = (ctx) => deal(ctx, "over");
