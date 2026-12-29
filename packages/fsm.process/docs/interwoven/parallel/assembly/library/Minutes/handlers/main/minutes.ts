import { call, change } from "../../lib/facts.ts";

export function Make(ctx) {
  const { results, seen } = ctx.variables;
  call(ctx, "document", "documents.make", { kind: "minutes", about: null, data: { results } }, `minutes:${seen}`);
}
export function Ask(ctx) {
  call(ctx, "task", "office.task", { kind: "sign-minutes", member: null, about: null, data: {} }, `sign:${ctx.variables.closing}:${ctx.visit}`);
}
export function Signed(ctx) {
  const { held, seen, signedAt } = ctx.variables;
  return change(ctx, "minutes", String(held), () => ({ signed: { n: seen, at: signedAt } }));
}
