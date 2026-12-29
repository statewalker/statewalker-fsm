import { call } from "../../lib/facts.ts";
/** Something slow. */
export const Busy = (ctx) => void call(ctx, "slow", "slow", {}, `${ctx.variables.id}:${ctx.visit}`);
