import { call, change } from "../../lib/facts.ts";

export const Acting = (ctx) => {
  const { op, input, key } = ctx.variables.act;
  void call(ctx, "act", op, input, key);
};
export const Noting = (ctx) => change(ctx, "made", ctx.variables.made.key, (old) => old ?? ctx.variables.made.document);
