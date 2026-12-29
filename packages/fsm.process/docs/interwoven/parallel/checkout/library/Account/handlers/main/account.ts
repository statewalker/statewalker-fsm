import { call, change } from "../../lib/facts.ts";
import { mail } from "../../lib/mail.ts";

const mine = (ctx, to) => change(ctx, "accounts", ctx.variables.email, to);

export function SendLink(ctx) {
  const { email, link } = ctx.variables;
  mail(ctx, "link", email, "confirm-address", null, `${email}#${link}`, { token: `${email}#${link}` });
}
export async function Proven(ctx) {
  const { provenAt } = ctx.variables;
  await mine(ctx, (a) => (a?.proven?.at(-1)?.from === provenAt ? a : { proven: [...(a?.proven ?? []), { from: provenAt }] }));
}
export function TellAlready(ctx) {
  mail(ctx, "already", ctx.variables.email, "already-registered", null, `${ctx.variables.seen}`);
}
export function Erase(ctx) {
  const { email, seenClose } = ctx.variables;
  call(ctx, "erase", "accounts.erase", { email }, `erase:${email}:${seenClose}`);
}
export async function TellClosed(ctx) {
  const { email, seenClose, erasedAt } = ctx.variables;
  await mine(ctx, (a) => ({ proven: a.proven.map((p) => ({ to: erasedAt, ...p })) }));
  mail(ctx, "closed", email, "account-closed", null, `${seenClose}`);
}
