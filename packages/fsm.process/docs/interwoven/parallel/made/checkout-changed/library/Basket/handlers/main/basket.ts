import { change } from "../../lib/facts.ts";

export const ThrowAway = (ctx) => change(ctx, "baskets", ctx.variables.basket, (b) => (b?.is ? b : { is: "thrown" }));
