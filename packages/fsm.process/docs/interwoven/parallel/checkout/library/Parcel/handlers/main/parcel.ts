import { call, change } from "../../lib/facts.ts";
import { mail } from "../../lib/mail.ts";

const mine = (ctx, is) => change(ctx, "parcels", ctx.variables.basket, () => ({ is }));
const undo = (ctx, is) => change(ctx, "orders", ctx.variables.basket, (o) => (o.is === "paid" ? { ...o, is } : o));
const tell = (ctx, kind) => void mail(ctx, "mail", ctx.variables.email, kind, ctx.variables.basket, ctx.variables.basket);

export const Book = (ctx) => void call(ctx, "book", "courier.book", { basket: ctx.variables.basket, order: ctx.variables.order }, `parcel:${ctx.variables.basket}`);
export const Booked = (ctx) => mine(ctx, "booked");
export const Recall = (ctx) => void call(ctx, "recall", "courier.recall", { parcel: ctx.variables.parcel }, `recall:${ctx.variables.parcel}`);
export const TellOnItsWay = (ctx) => tell(ctx, "on-its-way");
export const TellTooLate = (ctx) => tell(ctx, "too-late");
export const RefuseReturn = (ctx) => tell(ctx, "return-refused");
export const Delivered = (ctx) => mine(ctx, "delivered");
export const Kept = (ctx) => mine(ctx, "kept");
export const Recalled = (ctx) => undo(ctx, "cancelled");
export const Failed = (ctx) => undo(ctx, "returned");
