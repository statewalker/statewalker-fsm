import { merge, orderMail, read } from "../../lib/acts.ts";
import { confirmed, paidWith } from "../../lib/conditions.ts";
import { call, change } from "../../lib/facts.ts";

const status = (ctx, more) => merge(ctx, "baskets", ctx.variables.basket, more);
const money = (ctx, to) => change(ctx, "money", ctx.variables.basket, (old) => to(old ?? {}));
const mark = (ctx, field, p) => money(ctx, (old) => ({ ...old, [field]: { ...old[field], [p]: true } }));

export const Gone = (ctx) => status(ctx, { phase: "gone", open: false });
export const Done = (ctx) => status(ctx, { open: false });

export const Hold = async (ctx) => {
  const { basket, items, wishN, email, gen } = ctx.variables;
  await status(ctx, { phase: "holding", open: true, email, gen });
  await call(ctx, "hold", "warehouse.hold", { basket, items }, `hold:${basket}:${wishN}`);
};

/** A wish is used up: the basket is shopping again. */
const useUp = (ctx, used, open) =>
  change(ctx, "baskets", ctx.variables.basket, (old) =>
    old.used >= ctx.variables.wishN ? undefined : { ...old, phase: "shopping", open, used },
  );
// cancelled meanwhile: a press after the cancel is a new wish and stays
export const Forget = (ctx) => useUp(ctx, ctx.variables.wishN, false);
export const Shopping = async (ctx) => {
  if ((await read(ctx, "baskets"))[ctx.variables.basket]?.open) await status(ctx, { open: false });
};
export const Short = async (ctx) => {
  const { basket, items, wishN, missing } = ctx.variables;
  // every press since that asked for the same goods is answered by this too
  const said = (await read(ctx, "said-baskets"))[basket];
  const same = JSON.stringify(said.items.map(({ sku, qty }) => ({ sku, qty }))) === JSON.stringify(items);
  await useUp(ctx, same ? said.orderN : wishN, true); // open until the mail is out
  // the same basket short of the same goods is the same news
  await orderMail(ctx, "short", "goods-short", `short:${basket}:${JSON.stringify(items)}:${missing}`, { missing });
};

export const Close = async (ctx) => {
  await money(ctx, (old) => ({ ...old, amount: ctx.variables.amount }));
  await status(ctx, { phase: "held", open: true });
};

export const Request = async (ctx) => {
  const { basket, amount, try: n, askedAt } = ctx.variables;
  // the four days count from the first request
  await money(ctx, (old) => (old.firstAt ? undefined : { ...old, firstAt: askedAt }));
  await call(ctx, "request", "payments.request", { basket, amount }, `request:${basket}:${n}`);
};
export const Record = (ctx) =>
  money(ctx, (old) => (old.reqs?.includes(ctx.variables.p) ? undefined : { ...old, reqs: [...(old.reqs ?? []), ctx.variables.p] }));
export const Rejected = (ctx) => orderMail(ctx, "rejected", "payment-rejected", `rejected:${ctx.variables.p}`);
export const Told = (ctx) => mark(ctx, "told", ctx.variables.p);

const stop = async (ctx, name) => {
  const { open } = ctx.variables;
  if (open) await call(ctx, name, "payments.stop", { payment: open }, `stop:${open}`);
};
export const StopCancel = (ctx) => stop(ctx, "stop");
export const StopDrop = (ctx) => stop(ctx, "stop");
export const StopOther = (ctx) => stop(ctx, "stop-other");

/** Cancelled: all money goes back. The mail "cancelled" speaks for the order's own payment. */
export const Unpaid = async (ctx) => {
  const { basket, refused } = ctx.variables;
  if (refused) await mark(ctx, "seen", refused);
  const payments = await read(ctx, "said-payments");
  await money(ctx, (old) => (old.returnAll ? undefined : { ...old, returnAll: true, silent: old.keep ?? paidWith(old, payments) ?? null }));
};

const free = (ctx) => void call(ctx, "free", "warehouse.free", { hold: ctx.variables.hold }, `free:${ctx.variables.hold}`);
export const FreeCancel = free;
export const FreeDrop = free;
export const TellCancelled = (ctx) => orderMail(ctx, "cancelled", "cancelled", `cancelled:${ctx.variables.basket}`);
export const Seen = (ctx) => mark(ctx, "seen", ctx.variables.refused);
export const TellDropped = (ctx) => orderMail(ctx, "dropped", "order-dropped", `dropped:${ctx.variables.basket}`);
export const Dropped = (ctx) => status(ctx, { phase: "dropped", open: false });

export const Rehold = async (ctx) => {
  const { basket, items } = ctx.variables;
  await status(ctx, { open: true });
  await call(ctx, "rehold", "warehouse.hold", { basket, items }, `rehold:${basket}`);
};
export const Revive = (ctx) => status(ctx, { phase: "held", open: true });
export const GiveBack = (ctx) => money(ctx, (old) => ({ ...old, returnAll: true }));

export const Paid = async (ctx) => {
  const payments = await read(ctx, "said-payments");
  await money(ctx, (old) => (old.keep ? undefined : { ...old, keep: paidWith(old, payments) }));
};
export const Write = async (ctx) => {
  const { basket, email, amount, payment, refused } = ctx.variables;
  if (refused) await mark(ctx, "seen", refused); // paid twice: Money gives it back
  await call(ctx, "write", "orders.write", { basket, email, amount, payment }, `write:${basket}`);
};
export const Confirm = (ctx) => orderMail(ctx, "confirmed", "order-confirmed", `confirmed:${ctx.variables.basket}`);
export const Book = (ctx) => {
  const { basket, order } = ctx.variables;
  return void call(ctx, "book", "courier.book", { basket, order }, `book:${basket}`);
};

export const Recall = (ctx) => void call(ctx, "recall", "courier.recall", { parcel: ctx.variables.parcel }, `recall:${ctx.variables.parcel}`);
export const OnWay = (ctx) => orderMail(ctx, "on-its-way", "on-its-way", `on-its-way:${ctx.variables.basket}`);
export const TooLate = (ctx) => orderMail(ctx, "too-late", "too-late", `too-late:${ctx.variables.basket}`);
export const Delivered = (ctx) => status(ctx, { open: true });
export const Kept = (ctx) => status(ctx, { open: false });
export const Refuse = (ctx) => orderMail(ctx, "return-refused", "return-refused", `return-refused:${ctx.variables.basket}`);
export const Refused = (ctx) => status(ctx, { open: false });
export const Back = (ctx) => mark(ctx, "back", ctx.variables.payment);
