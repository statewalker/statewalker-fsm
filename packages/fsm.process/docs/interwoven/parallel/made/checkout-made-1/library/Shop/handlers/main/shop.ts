import { read } from "../../lib/acts.ts";
import { account, expired, LINK, shopping, wishes } from "../../lib/conditions.ts";
import { change, listen } from "../../lib/facts.ts";

// Everything here is done event by event, in the order heard, and is harmless when done twice.

const isClosed = async (ctx, email, gen) => (await read(ctx, "closing"))[account(email, gen)]?.is === "closed";

/** One change of an account for event n. `to` gets the living account, or nothing and the closed one before it. */
async function onAccount(ctx, email, n, to) {
  const closing = await read(ctx, "closing");
  await change(ctx, "said-accounts", email, (old) => {
    if (old?.lastN >= n) return;
    const gone = old && closing[account(email, old.gen)]?.is === "closed";
    const next = to(gone ? undefined : old, gone ? old : undefined);
    return next && { ...next, lastN: n };
  });
  return (await read(ctx, "said-accounts"))[email];
}
const fresh = (before) => ({ gen: (before?.gen ?? 0) + 1, confirmed: false, out: before?.out ?? [] });
const mail = (acct, n, kind, key, data = {}) => ({ ...acct, out: [...acct.out, { n, kind, key, data }] });
function newLink(acct, email, n, at) {
  const token = `${n}-${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;
  return mail({ ...acct, token, tokenAt: at }, n, "confirm-address", `confirm:${email}:${n}`, { token });
}

/** The website lets only a confirmed address sign in; an account we have erased it can not know. */
const signedIn = (ctx, email, n) =>
  onAccount(ctx, email, n, (acct, closed) => (closed ? undefined : { ...(acct ?? fresh()), confirmed: true, token: null }));

/** The basket in hand becomes theirs, unless it is somebody's already. */
async function claim(ctx, basket, email, acct) {
  if (!basket || !acct || (await isClosed(ctx, email, acct.gen))) return;
  const before = (await read(ctx, "said-owners"))[basket];
  // a closed account no longer holds a basket it never ordered
  const free = before && (await isClosed(ctx, before.email, before.gen)) && shopping((await read(ctx, "baskets"))[basket]);
  await change(ctx, "said-owners", basket, (old) => (old && !free ? undefined : { email, gen: acct.gen }));
}

/** Writes to a basket, if we still have it and it is still open for that. */
async function onBasket(ctx, basket, at, to) {
  const status = (await read(ctx, "baskets"))[basket];
  let taken = false;
  await change(ctx, "said-baskets", basket, (old) => {
    taken = false;
    if (!shopping(status) && status.phase !== "holding") return;
    if (expired(old, status, at)) return { ...old, gone: true };
    taken = true;
    return { ...old, ...to(old), touched: at };
  });
  return taken;
}

const note = (ctx) => async ({ type, payload: p, at }, n) => {
  if (type === "basket.changed") await onBasket(ctx, p.basket, at, () => ({ items: p.items }));
  if (type === "basket.order") {
    const acct = p.email ? await signedIn(ctx, p.email, n) : undefined;
    if (p.email) await claim(ctx, p.basket, p.email, acct);
    const said = (await read(ctx, "said-baskets"))[p.basket];
    const status = (await read(ctx, "baskets"))[p.basket];
    // pressing twice is the same as pressing once; on a re-run after a stop, this event's own press does not count
    const again = !shopping(status) || (said?.orderN !== n && wishes(said, status));
    const taken = await onBasket(ctx, p.basket, at, () => ({ orderN: n }));
    // pressing "Order" on another basket, signed in: the account stays
    if (taken && !again && p.email && acct)
      await change(ctx, "closing", account(p.email, acct.gen), (old) => (old?.is === "asked" ? { is: "kept" } : undefined));
  }
  if (type === "customer.registered") {
    const acct = await onAccount(ctx, p.email, n, (old, closed) => {
      const a = old ?? fresh(closed);
      if (!a.confirmed) return newLink(a, p.email, n, at);
      // the same registration reported again gets no second mail
      return mail(a, n, "already-registered", `already:${p.email}:${a.gen}:${p.basket}:${p.name}`);
    });
    if (acct.token) await change(ctx, "said-tokens", acct.token, () => ({ email: p.email }));
    if (!acct.confirmed) await claim(ctx, p.basket, p.email, acct);
  }
  if (type === "customer.linkClicked") {
    const email = (await read(ctx, "said-tokens"))[p.token]?.email;
    if (!email) return;
    const acct = await onAccount(ctx, email, n, (a) => {
      if (!a || a.confirmed || a.token !== p.token) return;
      if (at - a.tokenAt > LINK) return newLink(a, email, n, at);
      return { ...a, confirmed: true, token: null };
    });
    if (acct.token) await change(ctx, "said-tokens", acct.token, () => ({ email }));
  }
  if (type === "customer.signedIn") await claim(ctx, p.basket, p.email, await signedIn(ctx, p.email, n));
  if (type === "customer.closeAccount") {
    const acct = await signedIn(ctx, p.email, n);
    await change(ctx, "closing", account(p.email, acct.gen), (old) => (old?.is === "closed" ? undefined : { is: "asked" }));
  }
  if (type === "customer.cancelled")
    await change(ctx, "said-baskets", p.basket, (old) => old && { ...old, cancelN: n });
  if (type === "warehouse.returned")
    await change(ctx, "said-baskets", p.basket, (old) => old && { ...old, returnedAt: old.returnedAt ?? at });
  if (type === "payment.notice" && p.says !== "authorised")
    await change(ctx, "said-payments", p.payment, (old) => ({ ...old, [p.says]: true }));
  if (type === "courier.notice")
    await change(ctx, "said-parcels", p.parcel, (old) => ({ ...old, [p.says]: old?.[p.says] ?? at }));
};

const basket = (b) => [["Basket", { basket: b }], ["Money", { basket: b }]];
// the second parameter keeps apart the names of addresses that differ only in signs
const customer = (email) => [["Customer", { email, id: [...email].map((c) => c.codePointAt(0).toString(36)).join("_") }]];

export async function Serve(ctx) {
  await listen(ctx, note(ctx), ({ type, payload: p }) => [
    ...(type === "basket.changed" || type === "basket.order" ? basket(p.basket) : []),
    ...(p.email ? customer(p.email) : []),
  ]);
}
