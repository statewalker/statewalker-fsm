import { call, change } from "../../lib/facts.ts";

const decide = (ctx, is) => change(ctx, "bookings", ctx.variables.guest, (old) => old ?? { is }); // the first one wins
export const Keep = (ctx) => decide(ctx, "kept");
export const GiveAway = (ctx) => decide(ctx, "given");
export const Tell = (ctx) => void call(ctx, "mail", "mail.send", { to: ctx.variables.guest, kind: "table-given" }, `given:${ctx.variables.guest}`);
