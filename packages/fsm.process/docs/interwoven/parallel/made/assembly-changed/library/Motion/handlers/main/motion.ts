import { call, change } from "../../lib/facts.ts";
import { tell } from "../../lib/mail.ts";

const mine = (ctx, to) =>
  change(ctx, "motions", ctx.variables.motion, (m = {}) => ({ ...m, ...to(m), by: ctx.variables.by, seen: ctx.variables.seen }));
/** What all members must hear: a new entry in the motion's news. */
const news = (ctx, kind, more = {}, also = (_) => ({})) =>
  mine(ctx, (m) => {
    const n = ctx.variables.seen;
    return { ...more, ...also(m), news: m.news?.some((x) => x.n === n) ? m.news : [...(m.news ?? []), { n, kind }] };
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
/** A new text voids every letter on it; those whose letter was good are told. */
export const Changed = (ctx) => {
  const { seen: n, rewritten, voided } = ctx.variables;
  return news(ctx, "agenda-changed", {}, (m) =>
    !rewritten || m.news?.some((x) => x.n === n)
      ? {}
      : {
          letters: (m.letters ?? []).map((l) => (l.end ? l : { ...l, end: n })),
          replies: [...(m.replies ?? []), ...voided.map((member) => ({ n, member, kind: "letter-void" }))],
        },
  );
};
/** A letter is written down; the member's own process answers it. */
const letter = (ctx) =>
  mine(ctx, (m) => {
    const p = ctx.variables.post;
    if (!p || m.replies?.some((r) => r.n === p.n)) return {};
    const kind = p.why ? "letter-refused" : "letter-accepted";
    const letters = p.why ? (m.letters ?? []) : [...(m.letters ?? []), { n: p.n, member: p.member, choice: p.choice }];
    return { letters, replies: [...(m.replies ?? []), { ...p, kind }] };
  });
export const LetterSent = letter;
export const LetterOn = letter;
export const LetterVoting = letter;
export const LetterWithdrawn = letter;
export const LetterRest = letter;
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
