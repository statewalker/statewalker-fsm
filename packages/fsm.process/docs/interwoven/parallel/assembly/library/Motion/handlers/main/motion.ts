import { call, change } from "../../lib/facts.ts";
import { tell } from "../../lib/mail.ts";

const mine = (ctx, to) =>
  change(ctx, "motions", ctx.variables.motion, (m = {}) => ({ ...m, ...to(m), by: ctx.variables.by, seen: ctx.variables.seen }));
/** What all members must hear: a new entry in the motion's news. */
const news = (ctx, kind, more = {}) =>
  mine(ctx, (m) => {
    const n = ctx.variables.seen;
    return { ...more, news: m.news?.some((x) => x.n === n) ? m.news : [...(m.news ?? []), { n, kind }] };
  });
const toMaker = (kind) => (ctx) => tell(ctx, "mail", ctx.variables.by, kind, ctx.variables.motion, `${ctx.variables.motion}:${ctx.variables.seen}`);
const toHall = (ctx, kind, data = {}) =>
  void call(ctx, "hall", "hall.tell", { kind, about: ctx.variables.motion, data }, `${kind}:${ctx.variables.motion}:${ctx.variables.seen}`);
const refuse = (ctx) => toHall(ctx, "ballot-refused", ctx.variables.refused);

export const TellLate = toMaker("motion-late");
export const TellUnsupported = toMaker("motion-unsupported");
export const Listed = (ctx) => mine(ctx, () => ({ is: "on" }));
export function NewAgenda(ctx) {
  const { motion, agenda, seen } = ctx.variables;
  call(ctx, "agenda", "documents.make", { kind: "agenda", about: motion, data: { motions: agenda } }, `agenda:${motion}:${seen}`);
}
export const Changed = (ctx) => news(ctx, "agenda-changed");
export const TellTooLate = toMaker("change-too-late");
export const Withdraw = (ctx) => news(ctx, "motion-withdrawn", { is: "withdrawn" });
export const TakeOver = (ctx) => news(ctx, "motion-stands", { is: "on" });
export const RefuseBallot = refuse;
export const Refuse = refuse;
export const RefuseLater = refuse;
export const TellNoQuorum = (ctx) => toHall(ctx, "no-quorum");
export async function Result(ctx) {
  const { motion, result, end, decidedAt } = ctx.variables;
  await mine(ctx, () => ({ is: end, decidedAt }));
  call(ctx, "document", "documents.make", { kind: "result", about: motion, data: result }, `result:${motion}`);
  toHall(ctx, "result", result);
}
export const Carry = (ctx) => mine(ctx, () => ({ closed: ctx.variables.held }));
export const Rest = (ctx) => mine(ctx, () => ({ is: ctx.variables.end }));
