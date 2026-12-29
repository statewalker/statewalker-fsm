// How Halm & Weir sells a lamp (source.md), as dated facts and rules.
//
// Three layers:
//  1. read(facts)  folds the facts into how accounts and baskets stand.
//  2. Every act on warehouse, payments, order book, courier or accounts is first written down as
//     an "intent" fact, and is then called until it has an answer. So a call whose answer was lost
//     is never forgotten, whatever we hear in the meantime.
//  3. Mails are given directly, as long as they still make sense.
// An order goes on before the address is confirmed; only the courier waits for that.

const HOUR = 36e5;
const DAY = 24 * HOUR;
const BASKET_KEPT = 3 * DAY;
const LINK_GOOD = 24 * HOUR;
const MONEY_WAIT = 4 * DAY;
const PROOF_WAIT = 3 * DAY; // from hearing of the money to a confirmed address
const RETURN_TIME = 14 * DAY;
const REQUESTS = 3;

// ---------------------------------------------------------------- reading the facts

function read(facts) {
  const s = {
    accounts: new Map(), // email -> account
    baskets: new Map(), // id -> basket
    links: new Map(), // token -> link
    linkOf: new Map(), // wanted (fact number) -> link
    intents: new Map(), // key -> intent
    did: new Map(), // key -> { at, n, answer }
    paymentNotice: { confirmed: new Set(), rejected: new Set() },
    confirmedAt: new Map(), // payment -> when its first "confirmed" notice was heard
    parcel: new Map(), // parcel id -> { collected, delivered, undeliverable }
    returned: new Map(), // basket id -> first fact
    greetings: [], // already-registered mails
    greeted: new Map(),
    closed: [], // accounts decided to be erased
  };

  const basket = (id) => {
    if (!s.baskets.has(id))
      s.baskets.set(id, {
        id, items: null, touched: null, dead: false, wish: null, everPressed: false, cancelAhead: false,
        owner: null, holds: [], requests: [], cancels: [], paid: [], dropped: null, givenUp: false,
        cancelled: null, tooLate: false, provenAt: null,
      });
    return s.baskets.get(id);
  };
  const account = (email) => {
    if (!s.accounts.has(email))
      s.accounts.set(email, { email, exists: false, erased: false, confirmed: false, confirmedAt: null, link: null, close: null });
    return s.accounts.get(email);
  };
  // Somebody the website says is signed in. A closed account only comes back by registering.
  const signedIn = (email, at) => {
    const a = account(email);
    if (a.erased) return null;
    a.exists = true;
    a.confirmed = true;
    a.confirmedAt ??= at;
    return a;
  };
  const inHand = (id, email) => {
    if (!id) return;
    const b = basket(id);
    if (!b.owner) b.owner = email;
  };
  const isClosed = (b) => b.holds.some((h) => s.did.get(h.key)?.answer.ok);
  // Has the basket been thrown away? Looked at before it is touched again.
  const touch = (b, at) => {
    if (b.touched !== null && at - b.touched >= BASKET_KEPT) b.dead = true;
    if (!b.dead) b.touched = at;
  };

  for (const f of facts) {
    const p = f.payload;
    if (f.type.startsWith("did:")) {
      s.did.set(p.id, { at: f.at, n: f.n, answer: p.answer });
      continue;
    }
    switch (f.type) {
      case "basket.changed": {
        const b = basket(p.basket);
        if (isClosed(b)) break;
        touch(b, f.at);
        if (!b.dead) b.items = p.items;
        break;
      }
      case "basket.order": {
        const b = basket(p.basket);
        const a = p.email ? signedIn(p.email, f.at) : null;
        if (a) inHand(p.basket, p.email);
        if (isClosed(b)) break;
        touch(b, f.at);
        if (b.dead) break;
        // "Order" on another basket, signed in: they stay.
        if (a) a.close = null;
        b.everPressed = true;
        if (b.cancelAhead) b.cancelAhead = false; // this press was cancelled before we heard of it
        else b.wish = { n: f.n };
        break;
      }
      case "customer.registered": {
        const a = account(p.email);
        if (a.confirmed) {
          // once a day is enough: the same registration may be reported again
          if (f.at - (s.greeted.get(p.email) ?? -Infinity) >= DAY) {
            s.greeted.set(p.email, f.at);
            s.greetings.push({ n: f.n, email: p.email });
          }
          break;
        }
        a.exists = true;
        a.erased = false;
        a.link = f.n;
        inHand(p.basket, p.email);
        break;
      }
      case "customer.linkClicked": {
        const link = s.links.get(p.token);
        if (!link) break;
        const a = account(link.email);
        if (!a.exists || a.confirmed || a.link !== link.wanted) break; // dead, or clicked before
        const sent = s.did.get(`mail:link:${link.wanted}`)?.at ?? link.at;
        if (f.at - sent <= LINK_GOOD) {
          a.confirmed = true;
          a.confirmedAt = f.at;
        } else a.link = f.n;
        break;
      }
      case "customer.signedIn": {
        if (signedIn(p.email, f.at)) inHand(p.basket, p.email);
        break;
      }
      case "customer.closeAccount": {
        const a = s.accounts.get(p.email);
        if (a?.exists && a.confirmed) a.close ??= f.n;
        break;
      }
      case "customer.cancelled": {
        const b = basket(p.basket);
        if (b.dropped && !livePaid(s, b)) break; // dropped already: nothing
        if (!b.holds.length && !b.everPressed) b.cancelAhead = true;
        b.wish = null;
        b.cancels.push(f.n);
        break;
      }
      case "payment.notice":
        s.paymentNotice[p.says]?.add(p.payment);
        if (p.says === "confirmed" && !s.confirmedAt.has(p.payment)) s.confirmedAt.set(p.payment, f.at);
        break;
      case "courier.notice": {
        const c = s.parcel.get(p.parcel) ?? {};
        c[p.says] ??= { at: f.at, n: f.n };
        s.parcel.set(p.parcel, c);
        break;
      }
      case "warehouse.returned":
        if (!s.returned.has(p.basket)) s.returned.set(p.basket, { at: f.at, n: f.n });
        break;

      // our own facts
      case "link": {
        s.links.set(p.token, { ...p, at: f.at });
        s.linkOf.set(p.wanted, { ...p, at: f.at });
        break;
      }
      case "intent": {
        s.intents.set(p.key, { ...p, at: f.at, n: f.n });
        const b = p.basket ? basket(p.basket) : null;
        if (p.op === "warehouse.hold") b.holds.push({ key: p.key, n: f.n, items: p.input.items, ...p.order });
        if (p.op === "payments.request") b.requests.push({ key: p.key, at: f.at, k: p.k });
        break;
      }
      case "paid":
        basket(p.basket).paid.push(p.payment);
        break;
      case "givenUp":
        basket(p.basket).givenUp = true;
        break;
      case "dropped":
        basket(p.basket).dropped = f.n;
        break;
      case "cancelled":
        basket(p.basket).cancelled = { covers: p.covers };
        break;
      case "tooLate":
        basket(p.basket).tooLate = true;
        break;
      case "erase": {
        const a = account(p.email);
        // what was proven stays proven for the orders made under this account
        for (const b of s.baskets.values()) if (b.owner === p.email) b.provenAt ??= a.confirmedAt;
        Object.assign(a, { exists: false, erased: true, confirmed: false, confirmedAt: null, link: null, close: null });
        s.closed.push({ email: p.email, key: p.key });
        s.greeted.delete(p.email);
        for (const b of s.baskets.values())
          if (b.owner === p.email && !isClosed(b)) Object.assign(b, { owner: null, wish: null });
        break;
      }
    }
  }
  // baskets with a call that has no answer yet
  s.busy = new Set([...s.intents.values()].filter((i) => !s.did.has(i.key)).map((i) => i.basket));
  return s;
}

/** The payment that stands for the basket now: paid, and not on its way back. */
function livePaid(s, b) {
  return b.paid.find((p) => !s.intents.has(`refund:${p}`)) ?? null;
}

/** When we first heard that the money of this payment is confirmed. */
function moneyHeard(s, payment) {
  const stop = s.did.get(`stop:${payment}`);
  return Math.min(
    s.confirmedAt.get(payment) ?? Infinity,
    stop?.answer.code === "already-confirmed" ? stop.at : Infinity,
  );
}

/** How the order of a basket stands, or null if nothing was ever held or asked of the warehouse. */
function order(s, b) {
  if (!b.holds.length) return null;
  const answer = (key) => s.did.get(key)?.answer;
  const pending = s.busy.has(b.id);
  const first = b.holds.find((h) => answer(h.key)?.ok);
  const held = b.holds
    .filter((h) => answer(h.key)?.ok)
    .map((h) => answer(h.key).hold)
    .filter((hold) => !s.intents.has(`free:${hold}`));
  const requests = b.requests
    .filter((r) => answer(r.key)?.ok)
    .map((r) => {
      const payment = answer(r.key).payment;
      const stop = answer(`stop:${payment}`);
      const confirmed = s.paymentNotice.confirmed.has(payment) || stop?.code === "already-confirmed";
      return {
        ...r, payment, confirmed,
        rejected: !confirmed && s.paymentNotice.rejected.has(payment),
        stopAsked: s.intents.has(`stop:${payment}`),
      };
    });
  const written = answer(`write:${b.id}`);
  const booked = answer(`book:${b.id}`);
  const notices = (booked && s.parcel.get(booked.parcel)) || {};
  const returned = s.intents.has(`book:${b.id}`) ? s.returned.get(b.id) : undefined;
  const lateReturn = !!(returned && notices.delivered && notices.delivered.n < returned.n && returned.at - notices.delivered.at > RETURN_TIME);
  const primary = livePaid(s, b);
  // cancels heard since the goods were first asked for in the attempt that counts
  const since = (first ?? b.holds.at(-1)).n;
  return {
    pending, first, held, requests, primary, written, booked, notices, returned, lateReturn,
    open: requests.find((r) => !r.confirmed && !r.rejected && !r.stopAsked),
    cancelling: b.cancels.some((n) => n > since) && !b.tooLate,
    gone: !!(notices.collected || notices.delivered || notices.undeliverable || returned),
  };
}

// ---------------------------------------------------------------- what is due

const intent = (key, op, input, more = {}) => ({
  id: `intent:${key}`,
  state: { type: "intent", payload: { key, op, input, ...more } },
});
const note = (id, type, payload, at) => ({ id, at, state: { type, payload } });

/** Calls that were decided and have no answer yet. */
function calls(s) {
  return [...s.intents.values()]
    .filter((i) => !s.did.has(i.key))
    .map((i) => ({ id: i.key, call: i.op, input: i.input }));
}

/** Every mail that makes sense as things stand (sent ones too: their id is done). */
function mails(s) {
  const out = [];
  const mail = (id, to, kind, basket = null, data = {}) =>
    out.push({ id, call: "mail.send", input: { to, kind, basket, data } });

  for (const a of s.accounts.values()) {
    const link = a.exists && !a.confirmed && s.linkOf.get(a.link);
    if (link) mail(`mail:link:${link.wanted}`, a.email, "confirm-address", null, { token: link.token });
  }
  for (const g of s.greetings) mail(`mail:already:${g.n}`, g.email, "already-registered");
  for (const c of s.closed) if (s.did.has(c.key)) mail(`mail:closed:${c.key}`, c.email, "account-closed");

  for (const b of s.baskets.values()) {
    const o = order(s, b);
    if (!o) continue;
    const to = (o.first ?? b.holds.at(-1)).email;
    const about = (kind, id = `mail:${kind}:${b.id}`, data) => mail(id, to, kind, b.id, data);

    for (const h of b.holds) {
      const a = s.did.get(h.key)?.answer;
      if (h.late || !a || a.ok || o.first || b.cancels.some((n) => n > h.n)) continue;
      about("goods-short", `mail:short:${b.id}:${JSON.stringify([h.items, a.missing])}`, { missing: a.missing });
    }
    if (!o.first) continue;

    const anyMoney = b.paid.length > 0 || o.requests.some((r) => r.confirmed);
    if (!anyMoney && !o.cancelling && !b.dropped)
      for (const r of o.requests) if (r.rejected && r.k < REQUESTS) about("payment-rejected", `mail:rejected:${r.payment}`);
    if (b.dropped && !b.paid.length) about("order-dropped");
    if (o.written && !o.cancelling) about("order-confirmed");
    if (o.notices.collected && !o.notices.delivered && !o.notices.undeliverable && !o.returned && !b.cancelled)
      about("on-its-way");
    if (b.cancelled) about("cancelled");
    if (b.tooLate) about("too-late");
    for (const r of o.requests)
      if (s.did.get(`refund:${r.payment}`)?.answer.ok && b.cancelled?.covers !== r.payment)
        about("money-back", `mail:money-back:${r.payment}`);
    if (o.lateReturn && !o.notices.undeliverable && !b.cancelled) about("return-refused");
  }
  return out;
}

/** The next step for one basket. */
function step(s, b, now) {
  const o = order(s, b);

  // Nothing held yet, or everything asked so far was short: does a wish to order stand?
  if (!o || (!o.first && !o.pending)) {
    const a = b.owner && s.accounts.get(b.owner);
    if (!b.wish || b.dead || !b.items?.length || !a?.exists) return [];
    if (now - b.touched >= BASKET_KEPT) return [];
    const items = b.items.map(({ sku, qty }) => ({ sku, qty }));
    const last = b.holds.at(-1);
    if (last) {
      if (b.wish.n < last.n) return [];
      // pressed again while we were still asking, with the same basket: that is the same press
      if (b.wish.n < s.did.get(last.key).n && JSON.stringify(last.items) === JSON.stringify(items)) return [];
    }
    const amount = Math.round(b.items.reduce((sum, i) => sum + i.qty * i.price, 0) * 100) / 100;
    return [
      intent(`hold:${b.id}:${b.wish.n}`, "warehouse.hold", { basket: b.id, items }, {
        basket: b.id,
        order: { email: b.owner, amount },
      }),
    ];
  }
  if (o.pending || !o.first) return [];

  const { email, amount, items } = o.first;
  const act = (key, op, input, more) => [intent(key, op, input, { basket: b.id, ...more })];
  const stop = (r) => act(`stop:${r.payment}`, "payments.stop", { payment: r.payment });
  const free = () => act(`free:${o.held[0]}`, "warehouse.free", { hold: o.held[0] });
  const refund = (payment) => act(`refund:${payment}`, "payments.refund", { payment, amount });
  const mark = (type, more = {}, at) => [note(`${type}:${b.id}`, type, { basket: b.id, ...more }, at)];

  // money we have heard of
  const settled = !!(b.cancelled || o.written || s.intents.has(`write:${b.id}`));
  const fresh = o.requests.find((r) => r.confirmed && !b.paid.includes(r.payment) && !s.intents.has(`refund:${r.payment}`));
  if (fresh) {
    // a second payment, or money for an order that is cancelled: it goes back
    if (o.primary || settled) return refund(fresh.payment);
    return [note(`paid:${fresh.payment}`, "paid", { basket: b.id, payment: fresh.payment })];
  }

  if (b.cancelled) {
    if (o.held.length) return free();
    if (b.cancelled.covers && !s.intents.has(`refund:${b.cancelled.covers}`)) return refund(b.cancelled.covers);
    return [];
  }

  if (o.cancelling) {
    if (s.intents.has(`book:${b.id}`)) {
      const recall = s.did.get(`recall:${b.id}`)?.answer;
      if (recall?.ok) return mark("cancelled", { covers: o.primary });
      if (recall || o.gone) return mark("tooLate");
      return act(`recall:${b.id}`, "courier.recall", { parcel: o.booked.parcel });
    }
    if (!o.primary && o.open) return stop(o.open);
    return mark("cancelled", { covers: o.primary });
  }

  if (o.primary) {
    // nothing else may still ask this customer for money
    if (o.open) return stop(o.open);
    if (!s.intents.has(`book:${b.id}`)) {
      if (!o.held.length) {
        // money after we gave up: ask the warehouse again
        const key = `hold:${b.id}:late:${o.primary}`;
        if (s.did.get(key)?.answer.ok === false) return refund(o.primary);
        return act(key, "warehouse.hold", { basket: b.id, items }, { order: { email, amount, late: true } });
      }
      if (!o.written)
        return act(`write:${b.id}`, "orders.write", { basket: b.id, email, amount, payment: o.primary });
      // no parcel leaves for an address that is not confirmed
      const until = moneyHeard(s, o.primary) + PROOF_WAIT;
      const provenAt = b.provenAt ?? s.accounts.get(email)?.confirmedAt;
      if (provenAt != null && provenAt <= until)
        return act(`book:${b.id}`, "courier.book", { basket: b.id, order: o.written.order });
      return mark("cancelled", { covers: o.primary }, until);
    }
    const back = o.notices.undeliverable || (o.returned && !o.lateReturn);
    return back ? refund(o.primary) : [];
  }

  // no money
  if (b.paid.length) // refunded; goods that have left with the courier are no longer a hold to free
    return o.held.length && !s.intents.has(`book:${b.id}`) ? free() : [];
  if (b.dropped) return o.held.length ? free() : [];
  if (b.givenUp) {
    if (o.open) return stop(o.open);
    return mark("dropped");
  }
  const t0 = b.requests[0]?.at;
  const last = o.requests.at(-1);
  const overdue = t0 !== undefined && now >= t0 + MONEY_WAIT;
  if (overdue || (last?.rejected && last.k >= REQUESTS)) return mark("givenUp");
  if (!last || last.rejected) {
    const k = (last?.k ?? 0) + 1;
    return act(`pay:${b.id}:${k}`, "payments.request", { basket: b.id, amount }, { k });
  }
  return mark("givenUp", {}, t0 + MONEY_WAIT);
}

/** Close the accounts that asked for it, once nothing of theirs is open. */
function closing(s, unsent) {
  const out = [];
  for (const a of s.accounts.values()) {
    if (a.close === null) continue;
    let open = unsent.some((m) => m.input.to === a.email);
    let at = 0;
    for (const b of s.baskets.values()) {
      const o = order(s, b);
      if (!o || !b.holds.some((h) => h.email === a.email)) continue;
      if (o.pending) open = true;
      else if (!o.first || b.cancelled) continue;
      else if (b.dropped && !o.primary) continue;
      else if (!o.primary) {
        // refunded is over; still waiting for money is not
        if (!b.paid.length) open = true;
      } else if (o.notices.delivered) at = Math.max(at, o.notices.delivered.at + RETURN_TIME);
      else open = true;
    }
    if (open) continue;
    const key = `erase:${a.email}:${a.close}`;
    out.push(note(`decide:${key}`, "erase", { email: a.email, key }, at));
  }
  return out;
}

function due(facts, now) {
  const s = read(facts);
  const out = [];

  // links that are wanted and not yet made; the token is chosen once and then kept
  for (const a of s.accounts.values())
    if (a.exists && !a.confirmed && a.link !== null && !s.linkOf.has(a.link))
      out.push(note(`link:${a.link}`, "link", { email: a.email, wanted: a.link, token: globalThis.crypto.randomUUID() }));

  // an account that is closed is erased
  for (const c of s.closed)
    if (!s.intents.has(c.key)) out.push(intent(c.key, "accounts.erase", { email: c.email }, { email: c.email }));

  out.push(...calls(s));

  const all = mails(s);
  out.push(...all);
  for (const b of s.baskets.values()) out.push(...step(s, b, now));

  // only when nothing else is left to do for them
  out.push(...closing(s, all.filter((m) => !s.did.has(m.id))));

  const done = new Set([...s.did.keys(), ...facts.filter((f) => f.by).map((f) => f.by)]);
  return out.filter((d) => !done.has(d.id));
}

export const rules = [due];
