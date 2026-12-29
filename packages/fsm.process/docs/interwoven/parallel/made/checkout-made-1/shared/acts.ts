// Small helpers for handlers.
import { call, change } from "./facts.ts";
import { account } from "./conditions.ts";

type Any = any;

export const read = async (ctx: Any, file: string): Promise<Record<string, Any>> =>
  JSON.parse((await ctx.shared.read(`${file}.json`))?.content ?? "{}");

export const merge = (ctx: Any, file: string, id: string, more: Any) =>
  change(ctx, file, id, (old) => ({ ...old, ...more }));

/** A mail about an order. Nothing follows "account-closed", so none goes to a closed account. */
export async function orderMail(ctx: Any, name: string, kind: string, key: string, data: Any = {}) {
  const { basket, email, gen } = ctx.variables;
  const closing = (await read(ctx, "closing"))[account(email, gen)];
  if (closing?.is === "closed") return;
  await call(ctx, name, "mail.send", { to: email, kind, basket, data }, key);
}
