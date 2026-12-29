import { call } from "../../lib/facts.ts";

export const Sending = (ctx) => {
  const { op, input, key } = ctx.variables.act;
  void call(ctx, "act", op, input, key);
};
