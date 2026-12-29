import { call, change } from "../../lib/facts.ts";
import { mail } from "../../lib/words.ts";

const account = (ctx, what) => change(ctx, "accounts", ctx.variables.email, (old) => ({ ...old, ...what }));

export async function Linking(ctx) {
  const { email, why, linkFrom } = ctx.variables;
  await account(ctx, { is: "unconfirmed" });
  // one link per reason; the token can not be guessed, and stays the same if this runs again
  const token = crypto.randomUUID();
  await change(ctx, "links", email, (old) => (old?.why === why ? undefined : { why, token, made: linkFrom }));
  const link = JSON.parse((await ctx.shared.read("links.json")).content)[email];
  await mail(ctx, "link", email, "confirm-address", null, `${email}:${why}`, { token: link.token });
}
export const Confirmed = (ctx) => account(ctx, { is: "confirmed" });
const remind = (ctx) => mail(ctx, "remindMail", ctx.variables.email, "already-registered", null, `${ctx.variables.email}:${ctx.variables.why}`);
export const Reminding = remind;
export const RemindingWhileClosing = remind;
export async function Erasing(ctx) {
  const { email, gen } = ctx.variables;
  await account(ctx, { is: "closed", erased: gen });
  await call(ctx, "erase", "accounts.erase", { email }, `erase:${email}:${gen}`);
}
export const SayingGoodbye = (ctx) => mail(ctx, "byeMail", ctx.variables.email, "account-closed", null, `${ctx.variables.email}:${ctx.variables.gen}`);
