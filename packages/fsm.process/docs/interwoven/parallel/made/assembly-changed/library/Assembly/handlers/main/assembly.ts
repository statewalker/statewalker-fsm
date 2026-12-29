import { call, change, listen } from "../../lib/facts.ts";

/** Under which thing we write down what we hear: file and id. */
const ABOUT = {
  "member.": (p) => ["said-members", p.member], "fee.paid": (p) => ["said-members", p.member],
  "mail.returned": (p) => ["said-members", p.member], "attendance.said": (p) => ["said-members", p.member],
  "motion.": (p) => ["said-motions", p.motion], "vote.": (p) => ["said-motions", p.motion], "task.done": (p) => ["said-motions", p.motion],
  "ballot.cast": (p) => ["said-ballots", p.motion],
  "proxy.": (p) => ["said-proxies", p.from],
  "letter.": (p) => ["said-letters", p.motion],
  "meeting.": () => ["said-meeting", "meeting"], "minutes.": () => ["said-meeting", "meeting"],
};
const STARTS = {
  "member.joined": (p) => [["Member", { member: p.member }]],
  "motion.sent": (p) => [["Motion", { motion: p.motion }], ["Task", { motion: p.motion }]],
  "proxy.given": (p) => [["Proxy", { member: p.from }]],
  "meeting.closed": (_, n) => [["Minutes", { closing: n }]],
};
export async function Year(ctx) {
  await listen(
    ctx,
    async ({ type, payload, at }, n) => {
      const [, about] = Object.entries(ABOUT).find(([k]) => type.startsWith(k));
      const add = (l = []) => (l.some((e) => e.n === n) ? l : [...l, { n, at, type, ...payload }]);
      await change(ctx, ...about(payload), add);
    },
    ({ type, payload }, n) => STARTS[type]?.(payload, n) ?? [],
  );
}
const mine = (ctx, to) => change(ctx, "assembly", "assembly", (a) => ({ ...a, ...to }));
export function Agenda(ctx) {
  call(ctx, "agenda", "documents.make", { kind: "agenda", about: null, data: { motions: ctx.variables.agenda } }, "agenda");
}
export const Invited = (ctx) => mine(ctx, { invited: true });
export const Between = (ctx) => mine(ctx, { second: { n: ctx.variables.seen, motions: ctx.variables.left } });
export const Over = (ctx) => mine(ctx, { over: true });
