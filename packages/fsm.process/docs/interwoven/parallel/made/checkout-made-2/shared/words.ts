// Small helpers: times, the sum of a basket, mails.
import { call } from "./facts.ts";

export const DAY = 864e5;
export const BASKET_KEPT = 3 * DAY;
export const LINK_GOOD = DAY;
export const MONEY_AWAITED = 4 * DAY;
export const SEND_BACK = 14 * DAY;

export const sum = (items) => items.reduce((s, i) => s + Math.round(i.qty * i.price * 100), 0) / 100;
export const goods = (items) => items.map(({ sku, qty }) => ({ sku, qty }));

/** An id as a safe part of a child's name, different for different ids. */
export const safe = (s: string) => s.replace(/[^A-Za-z0-9]/g, (c) => `_${c.charCodeAt(0).toString(16)}_`);

/** `name` is the job of the state that sends; `about` names the thing the mail is about: the same mail about it is sent once. */
export const mail = (ctx, name: string, to: string, kind: string, basket: string | null, about: string, data = {}) =>
  call(ctx, name, "mail.send", { to, kind, basket, data }, `mail:${kind}:${about}`);
