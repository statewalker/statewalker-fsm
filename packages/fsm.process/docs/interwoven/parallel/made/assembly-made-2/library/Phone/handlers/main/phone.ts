import { call } from "../../lib/facts.ts";

export const Telephoning = (ctx) =>
  void call(ctx, "telephone", "office.task", { kind: "telephone", member: ctx.variables.member, about: null, data: {} }, `telephone:${ctx.variables.member}`);
