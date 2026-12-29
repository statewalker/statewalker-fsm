import { account } from "../../lib/conditions.ts";
import { call, change } from "../../lib/facts.ts";

export const Send = (ctx) => {
  const { email, mail } = ctx.variables;
  return void call(ctx, "mail", "mail.send", { to: email, kind: mail.kind, basket: null, data: mail.data }, mail.key);
};
export const Decide = (ctx) =>
  change(ctx, "closing", account(ctx.variables.email, ctx.variables.gen), (old) =>
    old?.is === "asked" ? { is: "closed" } : undefined,
  );
export const Erase = (ctx) => {
  const { email, gen } = ctx.variables;
  return void call(ctx, "erase", "accounts.erase", { email }, `erase:${account(email, gen)}`);
};
export const Goodbye = (ctx) => {
  const { email, gen } = ctx.variables;
  return void call(ctx, "goodbye", "mail.send", { to: email, kind: "account-closed", basket: null, data: {} }, `closed:${account(email, gen)}`);
};
