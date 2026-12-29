import { call } from "./facts.ts";

/** One mail to one person about one thing: `about` makes it once. */
export const mail = (ctx, name, to, kind, basket, about, data = {}) =>
  call(ctx, name, "mail.send", { to, kind, basket, data }, `${kind}:${about}`);
