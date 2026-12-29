// rules.mjs: the lamp shop checkout, as rules over the list of facts (see source.md, KIT.md).
//
// `read` folds the facts, in order, into a view: who has confirmed an address, whose a
// basket is, and what each order attempt has reached. Rules look at the view and return
// what is due. Anything that depends on time, or that must never change once decided, is
// written as a fact of its own (basket.lapsed, order.begun, order.dropped, order.cancelled,
// refund.decided, account.closed, ...), so nothing is ever undone. Every call's key is the
// id of its rule item, so a repeated call gives the same answer and is never made twice.

const DAY = 864e5;
const LINK_TTL = DAY; // a confirm-address link is good for 24 hours
const BASKET_TTL = 3 * DAY; // a basket is kept 3 days after its last change or "Order"
const RETURN_WINDOW = 14 * DAY; // goods may come back for 14 days after delivery
const GIVE_UP_AFTER = 4 * DAY; // no money 4 days after the first request: give up
const MAX_REQUESTS = 3; // payment requests per attempt, in all

const clone = (x) => JSON.parse(JSON.stringify(x));
const amountOf = (items) => items.reduce((sum, i) => sum + i.qty * i.price, 0);
const skuLines = (items) => items.map(({ sku, qty }) => ({ sku, qty }));

// ---- the view -------------------------------------------------------------

let cache = { len: -1, view: null };

function read(facts) {
  if (cache.view && cache.len === facts.length) return cache.view;
  const v = {
    people: new Map(), // email -> { confirmed, link: { token, at } | null, closeN }
    baskets: new Map(), // id -> { items, touched, claim: { email, n }, lastPressN, cancelN, forgotN, expired, closed, attempts, returned }
    attempts: new Map(), // "basket/k" -> one attempt at buying a basket
    pays: new Map(), // payment id -> { p, att, notices, stopOk, stopConfirmedN, refunded, amount }
    parcels: new Map(), // parcel id -> { c, says: { collected, delivered, undeliverable }, recall }
    freed: new Set(), // hold ids released
    erased: new Set(), // account.closed fact numbers whose account was erased
    refunds: new Map(), // payment id -> { n, reason }
    closes: [], // { n, email }: account.closed facts
    outbox: [], // { id, input }: mails that registrations and late clicks make due
  };
  for (const f of facts) step(v, f);
  cache = { len: facts.length, view: v };
  return v;
}

function person(v, email) {
  if (!v.people.has(email)) v.people.set(email, { confirmed: false, link: null, closeN: null });
  return v.people.get(email);
}

function basketOf(v, id) {
  if (!v.baskets.has(id))
    v.baskets.set(id, {
      id,
      items: null,
      touched: null,
      claim: null,
      lastPressN: 0,
      cancelN: 0,
      forgotN: 0,
      expired: false,
      closed: false,
      attempts: 0,
      returned: null,
    });
  return v.baskets.get(id);
}

function attemptOf(v, B, k) {
  const key = `${B}/${k}`;
  if (!v.attempts.has(key))
    v.attempts.set(key, {
      B,
      k,
      email: null,
      items: [],
      amount: 0,
      begunN: 0,
      hold: null,
      holds: [],
      short: null,
      reqs: [],
      reqAt: [],
      giveUp: null,
      dropped: null,
      revived: false,
      reholdShort: false,
      order: null,
      parcel: null,
      cancelled: null,
    });
  return v.attempts.get(key);
}

function paymentOf(v, p) {
  if (!v.pays.has(p))
    v.pays.set(p, { p, att: null, notices: {}, stopOk: false, stopConfirmedN: null, refunded: false, amount: 0 });
  return v.pays.get(p);
}

function parcelOf(v, c) {
  if (!v.parcels.has(c)) v.parcels.set(c, { c, says: {}, recall: null });
  return v.parcels.get(c);
}

// A basket belongs to the first person who registered with it (unconfirmed), signed in with it,
// or pressed "Order" signed in.
function claim(v, B, email, n) {
  const b = basketOf(v, B);
  if (!b.claim) b.claim = { email, n };
}

function step(v, f) {
  const p = f.payload ?? {};
  switch (f.type) {
    case "customer.registered": {
      const who = person(v, p.email);
      if (who.confirmed) {
        // Confirmed already: only tell them so. Nothing else changes.
        v.outbox.push({ id: `reg:${f.n}`, input: { to: p.email, kind: "already-registered", basket: null, data: {} } });
        return;
      }
      who.link = { token: `ct-${f.n}`, at: f.at }; // any older link is dead now
      v.outbox.push({ id: `link:${f.n}`, input: { to: p.email, kind: "confirm-address", basket: null, data: { token: who.link.token } } });
      if (p.basket) claim(v, p.basket, p.email, f.n);
      return;
    }
    case "customer.linkClicked": {
      const found = [...v.people].find(([, w]) => w.link !== null && w.link.token === p.token);
      if (!found) return; // a dead or used link does nothing
      const [email, who] = found;
      if (f.at - who.link.at <= LINK_TTL) {
        who.confirmed = true;
        who.link = null;
      } else {
        who.link = { token: `ct-${f.n}`, at: f.at };
        v.outbox.push({ id: `link:${f.n}`, input: { to: email, kind: "confirm-address", basket: null, data: { token: who.link.token } } });
      }
      return;
    }
    case "customer.signedIn": {
      const who = person(v, p.email);
      who.confirmed = true;
      who.link = null;
      if (p.basket) claim(v, p.basket, p.email, f.n);
      return;
    }
    case "customer.closeAccount": {
      const who = person(v, p.email);
      who.confirmed = true; // only a signed-in customer can ask
      if (who.closeN === null) who.closeN = f.n;
      return;
    }
    case "customer.cancelled": {
      basketOf(v, p.basket).cancelN = f.n;
      return;
    }
    case "basket.changed": {
      const b = basketOf(v, p.basket);
      if (b.expired || b.closed) return; // a basket that is closed or thrown away no longer counts
      b.items = p.items;
      b.touched = Math.max(b.touched ?? 0, f.at);
      return;
    }
    case "basket.order": {
      const b = basketOf(v, p.basket);
      if (p.email) {
        claim(v, p.basket, p.email, f.n);
        const who = person(v, p.email); // signed in means the address is confirmed
        who.confirmed = true;
        who.link = null;
      }
      if (!b.expired && !b.closed) {
        b.lastPressN = f.n;
        b.touched = Math.max(b.touched ?? 0, f.at);
      }
      return;
    }
    case "payment.notice": {
      const pay = paymentOf(v, p.payment);
      if (pay.notices[p.says] === undefined) pay.notices[p.says] = f.n;
      return;
    }
    case "courier.notice": {
      const c = parcelOf(v, p.parcel);
      if (c.says[p.says] === undefined) c.says[p.says] = { n: f.n, at: f.at };
      return;
    }
    case "warehouse.returned": {
      const b = basketOf(v, p.basket);
      if (!b.returned) b.returned = { n: f.n, at: f.at };
      return;
    }

    // ---- facts this program writes itself ----
    case "basket.lapsed": {
      basketOf(v, p.basket).expired = true;
      return;
    }
    case "order.begun": {
      const b = basketOf(v, p.basket);
      b.attempts = Math.max(b.attempts, p.attempt);
      Object.assign(attemptOf(v, p.basket, p.attempt), { email: p.email, items: p.items, amount: p.amount, begunN: f.n });
      return;
    }
    case "order.forgotten": {
      basketOf(v, p.basket).forgotN = f.n;
      return;
    }
    case "order.dropped": {
      attemptOf(v, p.basket, p.attempt).dropped = { n: f.n, reason: p.reason };
      return;
    }
    case "order.giveUp": {
      attemptOf(v, p.basket, p.attempt).giveUp = { n: f.n, payment: p.payment };
      return;
    }
    case "order.cancelled": {
      attemptOf(v, p.basket, p.attempt).cancelled = { n: f.n };
      return;
    }
    case "refund.decided": {
      v.refunds.set(p.payment, { n: f.n, reason: p.reason });
      return;
    }
    case "account.stays": {
      const who = v.people.get(p.email);
      if (who) who.closeN = null;
      return;
    }
    case "account.closed": {
      v.closes.push({ n: f.n, email: p.email });
      v.people.delete(p.email); // erased: the person is new if they come back
      return;
    }

    // ---- what the outside said to our calls ----
    case "did:warehouse.hold": {
      const [kind, B, k] = p.id.split(":");
      const A = attemptOf(v, B, Number(k));
      if (p.answer.ok) {
        A.hold = p.answer.hold;
        A.holds.push(p.answer.hold);
        if (kind === "rehold") A.revived = true;
        else basketOf(v, B).closed = true; // the goods are held: the basket is closed
      } else if (kind === "rehold") {
        A.reholdShort = true;
      } else {
        A.short = { n: f.n, missing: p.answer.missing ?? [] };
      }
      return;
    }
    case "did:warehouse.free": {
      if (p.answer.ok) v.freed.add(p.input.hold);
      return;
    }
    case "did:payments.request": {
      const [, B, k, r] = p.id.split(":");
      const A = attemptOf(v, B, Number(k));
      const pay = paymentOf(v, p.answer.payment);
      pay.att = `${B}/${Number(k)}`;
      pay.amount = p.input.amount;
      A.reqs[Number(r) - 1] = pay.p;
      A.reqAt[Number(r) - 1] = f.at;
      return;
    }
    case "did:payments.stop": {
      const pay = paymentOf(v, p.input.payment);
      if (p.answer.ok) pay.stopOk = true;
      else if (p.answer.code === "already-confirmed") pay.stopConfirmedN = f.n;
      return;
    }
    case "did:payments.refund": {
      if (p.answer.ok) paymentOf(v, p.input.payment).refunded = true;
      return;
    }
    case "did:orders.write": {
      const [, B, k] = p.id.split(":");
      if (p.answer.ok) attemptOf(v, B, Number(k)).order = p.answer.order;
      return;
    }
    case "did:courier.book": {
      const [, B, k] = p.id.split(":");
      if (p.answer.ok) attemptOf(v, B, Number(k)).parcel = p.answer.parcel;
      return;
    }
    case "did:courier.recall": {
      parcelOf(v, p.input.parcel).recall = p.answer.ok ? "ok" : p.answer.code;
      return;
    }
    case "did:accounts.erase": {
      if (p.answer.ok) v.erased.add(Number(p.id.split(":")[1]));
      return;
    }
    default:
      return;
  }
}

// ---- reading the view -----------------------------------------------------

const isConfirmed = (pay) => !!pay && (pay.notices.confirmed !== undefined || pay.stopConfirmedN !== null);
const isRejected = (pay) => !!pay && pay.notices.rejected !== undefined;
const isOpen = (pay) => !!pay && !isConfirmed(pay) && !isRejected(pay) && !pay.stopOk;
const confirmedN = (pay) => Math.min(pay.notices.confirmed ?? Infinity, pay.stopConfirmedN ?? Infinity);

const attemptsOf = (v, B) => [...v.attempts.values()].filter((A) => A.B === B);
const inFlight = (v, B) => attemptsOf(v, B).some((A) => A.begunN > 0 && A.hold === null && A.short === null);
// A press is still waiting if it is newer than everything that settled the wish.
const resolvedAt = (v, B) =>
  Math.max(v.baskets.get(B)?.forgotN ?? 0, ...attemptsOf(v, B).map((A) => (A.short ? A.short.n : 0)));
// The payment that came first, if any.
function paidOf(v, A) {
  let best = null;
  for (const id of A.reqs) {
    const pay = v.pays.get(id);
    if (isConfirmed(pay) && (best === null || confirmedN(pay) < confirmedN(best))) best = pay;
  }
  return best;
}
const openOf = (v, A) => A.reqs.map((id) => v.pays.get(id)).filter(isOpen);
const askedToCancel = (v, A) => (v.baskets.get(A.B)?.cancelN ?? 0) > A.begunN;

function refundedOnReturn(v, A) {
  const b = v.baskets.get(A.B);
  const c = A.parcel ? v.parcels.get(A.parcel) : undefined;
  if (!b?.returned || !c || c.says.undeliverable) return false;
  const d = c.says.delivered;
  return !d || b.returned.at - d.at <= RETURN_WINDOW;
}

// Whether an order still keeps the account open. "event": waits for something to happen.
// { end }: only waits for a time. null: nothing to wait for.
function blockOf(v, A, now) {
  if (A.cancelled || A.short) return null;
  if (A.order === null) return A.dropped && !A.revived ? null : "event";
  if (v.baskets.get(A.B)?.returned) return null;
  if (A.parcel === null) return "event";
  const s = v.parcels.get(A.parcel)?.says ?? {};
  if (s.undeliverable) return null;
  if (s.delivered) {
    const end = s.delivered.at + RETURN_WINDOW;
    return now < end ? { end } : null;
  }
  return "event";
}

// A press by them, after they asked to close, on a basket other than their own orders' baskets.
function staysDue(facts, v, email, closeN) {
  const own = new Set();
  for (const A of v.attempts.values()) if (A.email === email) own.add(A.B);
  return facts.some((f) => f.type === "basket.order" && f.payload.email === email && f.n > closeN && !own.has(f.payload.basket));
}

// ---- rules: each returns what is due now, or what becomes due at `at` ---

function rMails(facts) {
  return read(facts).outbox.map((m) => ({ id: m.id, call: "mail.send", input: m.input }));
}

function rLapse(facts) {
  const v = read(facts);
  const out = [];
  for (const b of v.baskets.values()) {
    if (b.expired || b.closed || b.touched === null || inFlight(v, b.id)) continue;
    out.push({ id: `lapse:${b.id}`, at: b.touched + BASKET_TTL, state: { type: "basket.lapsed", payload: { basket: b.id } } });
  }
  return out;
}

// The order goes on by itself once we know whose basket it is and the address is confirmed.
function rBegin(facts) {
  const v = read(facts);
  const out = [];
  for (const b of v.baskets.values()) {
    if (b.expired || b.closed || !b.claim || b.items === null || b.items.length === 0) continue;
    if (inFlight(v, b.id) || !(b.lastPressN > resolvedAt(v, b.id))) continue;
    const who = v.people.get(b.claim.email);
    if (!who || !who.confirmed) continue;
    const k = b.attempts + 1;
    out.push({
      id: `begin:${b.id}:${k}`,
      state: {
        type: "order.begun",
        payload: { basket: b.id, attempt: k, email: b.claim.email, items: clone(b.items), amount: amountOf(b.items) },
      },
    });
  }
  return out;
}

// Pressed, then cancelled before any goods were held: forget the wish, send nothing.
function rForget(facts) {
  const v = read(facts);
  const out = [];
  for (const b of v.baskets.values()) {
    if (b.closed || b.cancelN === 0 || inFlight(v, b.id)) continue;
    if (!(b.lastPressN > resolvedAt(v, b.id)) || !(b.cancelN > b.lastPressN)) continue;
    out.push({ id: `forget:${b.id}:${b.cancelN}`, state: { type: "order.forgotten", payload: { basket: b.id } } });
  }
  return out;
}

function rHold(facts) {
  const v = read(facts);
  const out = [];
  for (const A of v.attempts.values()) {
    if (A.begunN === 0 || A.hold !== null || A.short !== null) continue;
    out.push({ id: `hold:${A.B}:${A.k}`, call: "warehouse.hold", input: { basket: A.B, items: skuLines(A.items) } });
  }
  return out;
}

function rShortMail(facts) {
  const v = read(facts);
  const out = [];
  for (const A of v.attempts.values()) {
    if (A.short === null || askedToCancel(v, A)) continue;
    out.push({
      id: `short:${A.B}:${A.k}`,
      call: "mail.send",
      input: { to: A.email, kind: "goods-short", basket: A.B, data: { missing: A.short.missing } },
    });
  }
  return out;
}

function rPay(facts) {
  const v = read(facts);
  const out = [];
  for (const A of v.attempts.values()) {
    if (A.hold === null || A.short !== null || A.dropped || A.giveUp || paidOf(v, A) || askedToCancel(v, A)) continue;
    const n = A.reqs.length;
    if (n >= MAX_REQUESTS) continue;
    if (n > 0 && !isRejected(v.pays.get(A.reqs[n - 1]))) continue; // ask again only after a rejection
    out.push({ id: `pay:${A.B}:${A.k}:${n + 1}`, call: "payments.request", input: { basket: A.B, amount: A.amount } });
  }
  return out;
}

function rRejectMail(facts) {
  const v = read(facts);
  const out = [];
  for (const A of v.attempts.values()) {
    if (A.dropped || paidOf(v, A) || askedToCancel(v, A)) continue;
    A.reqs.forEach((id, i) => {
      // no mail after the third rejection: we give up quietly
      if (i < MAX_REQUESTS - 1 && isRejected(v.pays.get(id)))
        out.push({ id: `rej:${id}`, call: "mail.send", input: { to: A.email, kind: "payment-rejected", basket: A.B, data: {} } });
    });
  }
  return out;
}

function rDrop3(facts) {
  const v = read(facts);
  const out = [];
  for (const A of v.attempts.values()) {
    if (A.dropped || A.cancelled || A.reqs.length < MAX_REQUESTS) continue;
    if (!isRejected(v.pays.get(A.reqs[MAX_REQUESTS - 1])) || paidOf(v, A)) continue;
    out.push({ id: `drop:${A.B}:${A.k}`, state: { type: "order.dropped", payload: { basket: A.B, attempt: A.k, reason: "rejected" } } });
  }
  return out;
}

// Four days after the first request with no money: stop the open request, then give up.
function rGiveUp(facts) {
  const v = read(facts);
  const out = [];
  for (const A of v.attempts.values()) {
    if (A.hold === null || A.reqs.length === 0 || A.giveUp || A.dropped || A.cancelled) continue;
    if (paidOf(v, A) || askedToCancel(v, A)) continue;
    const last = v.pays.get(A.reqs[A.reqs.length - 1]);
    out.push({
      id: `giveup:${A.B}:${A.k}`,
      at: A.reqAt[0] + GIVE_UP_AFTER,
      state: { type: "order.giveUp", payload: { basket: A.B, attempt: A.k, payment: last && isOpen(last) ? last.p : null } },
    });
  }
  return out;
}

function rDropNoMoney(facts) {
  const v = read(facts);
  const out = [];
  for (const A of v.attempts.values()) {
    if (!A.giveUp || A.dropped || A.cancelled || paidOf(v, A)) continue;
    const pay = A.giveUp.payment ? v.pays.get(A.giveUp.payment) : null;
    if (pay && !pay.stopOk) continue; // the stop has not answered yet
    out.push({ id: `drop:${A.B}:${A.k}`, state: { type: "order.dropped", payload: { basket: A.B, attempt: A.k, reason: "no-money" } } });
  }
  return out;
}

// Stop every request still open, when the money is in, when the customer cancels, or when we give up.
function rStop(facts) {
  const v = read(facts);
  const out = [];
  for (const A of v.attempts.values()) {
    if (!(paidOf(v, A) || askedToCancel(v, A) || A.giveUp)) continue;
    for (const pay of openOf(v, A)) out.push({ id: `stop:${pay.p}`, call: "payments.stop", input: { payment: pay.p } });
  }
  return out;
}

// After the parcel is booked, a cancel asks the courier to take it back. If the courier says it was
// collected, the cancel is too late and the order goes on.
function rRecall(facts) {
  const v = read(facts);
  const out = [];
  for (const A of v.attempts.values()) {
    if (!A.parcel || A.cancelled || !askedToCancel(v, A)) continue;
    const recall = v.parcels.get(A.parcel)?.recall ?? null;
    if (recall === null) {
      out.push({ id: `recall:${A.parcel}`, call: "courier.recall", input: { parcel: A.parcel } });
    } else if (recall === "collected") {
      out.push({ id: `toolate:${A.B}:${A.k}`, call: "mail.send", input: { to: A.email, kind: "too-late", basket: A.B, data: {} } });
    }
  }
  return out;
}

function rCancelDecide(facts) {
  const v = read(facts);
  const out = [];
  for (const A of v.attempts.values()) {
    if (A.hold === null || A.cancelled || !askedToCancel(v, A) || (A.dropped && !A.revived)) continue;
    if (openOf(v, A).length > 0) continue;
    if (paidOf(v, A)) {
      if (!A.order || !A.parcel) continue;
      if (v.parcels.get(A.parcel)?.recall !== "ok") continue;
    }
    out.push({ id: `cancel:${A.B}:${A.k}`, state: { type: "order.cancelled", payload: { basket: A.B, attempt: A.k } } });
  }
  return out;
}

function rCancelMail(facts) {
  const v = read(facts);
  return [...v.attempts.values()]
    .filter((A) => A.cancelled)
    .map((A) => ({ id: `cancelled:${A.B}:${A.k}`, call: "mail.send", input: { to: A.email, kind: "cancelled", basket: A.B, data: {} } }));
}

// Why a confirmed payment goes back, if it does. The first reason that holds wins.
function refundReason(v, A, pay) {
  const paid = paidOf(v, A);
  if (paid && paid.p !== pay.p) return "money-back"; // paid twice
  if (A.cancelled) return confirmedN(pay) < A.cancelled.n ? "cancel" : "money-back";
  if (A.dropped && !A.revived && A.reholdShort) return "money-back"; // the goods are gone
  const c = A.parcel ? v.parcels.get(A.parcel) : undefined;
  if (c && c.says.undeliverable) return "money-back";
  if (A.order && refundedOnReturn(v, A)) return "money-back";
  return null;
}

function rRefundDecide(facts) {
  const v = read(facts);
  const out = [];
  for (const pay of v.pays.values()) {
    if (!pay.att || !isConfirmed(pay) || v.refunds.has(pay.p)) continue;
    const A = v.attempts.get(pay.att);
    if (!A) continue;
    const reason = refundReason(v, A, pay);
    if (reason) out.push({ id: `rdec:${pay.p}`, state: { type: "refund.decided", payload: { payment: pay.p, basket: A.B, reason } } });
  }
  return out;
}

function rRefund(facts) {
  const v = read(facts);
  const out = [];
  for (const p of v.refunds.keys()) {
    const pay = v.pays.get(p);
    if (!pay || pay.refunded) continue;
    out.push({ id: `refund:${p}`, call: "payments.refund", input: { payment: p, amount: pay.amount } });
  }
  return out;
}

function rMoneyBackMail(facts) {
  const v = read(facts);
  const out = [];
  for (const [p, d] of v.refunds) {
    const pay = v.pays.get(p);
    if (d.reason !== "money-back" || !pay || !pay.refunded) continue;
    const A = v.attempts.get(pay.att);
    if (!A) continue;
    out.push({ id: `mb:${p}`, call: "mail.send", input: { to: A.email, kind: "money-back", basket: A.B, data: {} } });
  }
  return out;
}

// Money that came after we gave up: ask the warehouse again.
function rRehold(facts) {
  const v = read(facts);
  const out = [];
  for (const A of v.attempts.values()) {
    if (!A.dropped || A.revived || A.reholdShort || A.order || A.cancelled || !paidOf(v, A)) continue;
    out.push({ id: `rehold:${A.B}:${A.k}`, call: "warehouse.hold", input: { basket: A.B, items: skuLines(A.items) } });
  }
  return out;
}

function rWrite(facts) {
  const v = read(facts);
  const out = [];
  for (const A of v.attempts.values()) {
    const paid = paidOf(v, A);
    if (!paid || A.order || A.cancelled || A.hold === null || (A.dropped && !A.revived)) continue;
    out.push({ id: `write:${A.B}:${A.k}`, call: "orders.write", input: { basket: A.B, email: A.email, amount: A.amount, payment: paid.p } });
  }
  return out;
}

function rOrderMail(facts) {
  return [...read(facts).attempts.values()]
    .filter((A) => A.order && !A.cancelled)
    .map((A) => ({ id: `ordermail:${A.B}:${A.k}`, call: "mail.send", input: { to: A.email, kind: "order-confirmed", basket: A.B, data: {} } }));
}

function rBook(facts) {
  return [...read(facts).attempts.values()]
    .filter((A) => A.order && !A.parcel)
    .map((A) => ({ id: `book:${A.B}:${A.k}`, call: "courier.book", input: { basket: A.B, order: A.order } }));
}

// Goods go free when the order is dropped or cancelled. The hold an order was paid for is kept.
function rFree(facts) {
  const v = read(facts);
  const out = [];
  for (const A of v.attempts.values()) {
    if (!A.dropped && !A.cancelled) continue;
    const keep = !A.cancelled && (A.revived || A.order) ? A.hold : null;
    for (const h of A.holds) if (h !== keep && !v.freed.has(h)) out.push({ id: `free:${h}`, call: "warehouse.free", input: { hold: h } });
  }
  return out;
}

function rDropMail(facts) {
  const v = read(facts);
  const out = [];
  for (const A of v.attempts.values()) {
    if (!A.dropped || A.revived || A.cancelled) continue;
    if (!A.holds.every((h) => v.freed.has(h))) continue;
    out.push({ id: `dropmail:${A.B}:${A.k}`, call: "mail.send", input: { to: A.email, kind: "order-dropped", basket: A.B, data: {} } });
  }
  return out;
}

// Collected, and not already known to be delivered or undeliverable (or returned).
function rOnWay(facts) {
  const v = read(facts);
  const out = [];
  for (const A of v.attempts.values()) {
    if (!A.parcel || A.cancelled || v.baskets.get(A.B)?.returned) continue;
    const s = v.parcels.get(A.parcel)?.says ?? {};
    if (!s.collected || s.delivered || s.undeliverable) continue;
    out.push({ id: `onway:${A.parcel}`, call: "mail.send", input: { to: A.email, kind: "on-its-way", basket: A.B, data: {} } });
  }
  return out;
}

function rReturnRefused(facts) {
  const v = read(facts);
  const out = [];
  for (const A of v.attempts.values()) {
    if (!A.order || A.cancelled || !v.baskets.get(A.B)?.returned || refundedOnReturn(v, A)) continue;
    const c = A.parcel ? v.parcels.get(A.parcel) : undefined;
    if (!c || c.says.undeliverable) continue;
    out.push({ id: `retref:${A.B}:${A.k}`, call: "mail.send", input: { to: A.email, kind: "return-refused", basket: A.B, data: {} } });
  }
  return out;
}

// A customer who asked to close the account and then presses "Order" on another basket changed their mind.
function rStays(facts, now) {
  const v = read(facts);
  const out = [];
  for (const [email, who] of v.people) {
    if (who.closeN === null) continue;
    if (staysDue(facts, v, email, who.closeN))
      out.push({ id: `stays:${email}:${who.closeN}`, state: { type: "account.stays", payload: { email } } });
  }
  return out;
}

// Closed when nothing of theirs is open. Waiting only for a delivery window to end: due at its end.
function rClose(facts, now) {
  const v = read(facts);
  const out = [];
  for (const [email, who] of v.people) {
    if (who.closeN === null || staysDue(facts, v, email, who.closeN)) continue;
    let waiting = false;
    let end = 0;
    for (const A of v.attempts.values()) {
      if (A.email !== email) continue;
      const r = blockOf(v, A, now);
      if (r === "event") waiting = true;
      else if (r) end = Math.max(end, r.end);
    }
    if (waiting) continue;
    out.push({
      id: `close:${email}:${who.closeN}`,
      ...(end > now ? { at: end } : {}),
      state: { type: "account.closed", payload: { email } },
    });
  }
  return out;
}

function rErase(facts) {
  return read(facts).closes.map((c) => ({ id: `erase:${c.n}`, call: "accounts.erase", input: { email: c.email } }));
}

function rAccountMail(facts) {
  const v = read(facts);
  return v.closes
    .filter((c) => v.erased.has(c.n))
    .map((c) => ({ id: `acct:${c.n}`, call: "mail.send", input: { to: c.email, kind: "account-closed", basket: null, data: {} } }));
}

export const rules = [
  rMails,
  rLapse,
  rBegin,
  rForget,
  rHold,
  rShortMail,
  rPay,
  rRejectMail,
  rDrop3,
  rGiveUp,
  rDropNoMoney,
  rStop,
  rRecall,
  rCancelDecide,
  rCancelMail,
  rRefundDecide,
  rRefund,
  rMoneyBackMail,
  rRehold,
  rWrite,
  rOrderMail,
  rBook,
  rFree,
  rDropMail,
  rOnWay,
  rReturnRefused,
  rStays,
  rClose,
  rErase,
  rAccountMail,
];
