// The checkout process of Halm & Weir (see source.md).
//
// Rules this program keeps to, because the world repeats, delays and reorders
// events, fails calls, and stops in the middle of a handler:
//  - Every call has a key derived from state that is only written after the
//    call's answer is used. A rerun therefore asks with the same keys and gets
//    the same answers, and nothing is done twice.
//  - Anything a handler must finish is re-derived from state by `progress`,
//    which runs at the end of every handler and timer. If a run stops half way,
//    the next run finds the pending work again.
//  - Mails about an order are skipped once its owner's account is erased
//    (`basket.closed`); account-closed is the last mail.

const HOUR = 36e5;
const DAY = 864e5;
const BASKET_KEPT = 3 * DAY;
const LINK_LIFE = 24 * HOUR;
const RETURN_WINDOW = 14 * DAY;
const GIVE_UP = 4 * DAY;
const MAX_REQUESTS = 3;

// ---------- small helpers ----------

const lineItems = (items) => items.map(({ sku, qty }) => ({ sku, qty }));
const amountOf = (items) => items.reduce((t, { price, qty }) => t + Number(price) * Number(qty), 0);

function basket(x, id) {
  const row = x.db.get("baskets", id);
  if (row) return row;
  return {
    id: String(id),
    items: [],
    last: x.now(),
    owner: null,
    wish: false,
    status: "open",
    attempts: 0,
    requests: 0,
    rejections: 0,
    closed: false,
  };
}
const saveBasket = (x, b) => x.db.put("baskets", b.id, b);
const alive = (x, b) => x.now() - b.last < BASKET_KEPT;

const customer = (x, email) => x.db.get("customers", email);
const payment = (x, id) => (id == null ? undefined : x.db.get("payments", id));
const savePayment = (x, p) => x.db.put("payments", p.id, p);

function mail(x, to, kind, b, data, key) {
  return x.call("mail.send", { to, kind, basket: b ? b.id : null, data: data ?? {} }, key);
}
// Mails about an order go out only while the owner's account is open.
function aboutOrder(x, b, kind, data, key) {
  if (b.closed) return undefined;
  return mail(x, b.owner, kind, b, data, key);
}

function must(r, allowed) {
  if (!r.ok && !allowed.includes(r.code)) throw new Error(`refused: ${r.code}`);
  return r;
}

// Notices that come before the row they belong to is written wait here.
function orphan(x, kind, ref, says) {
  x.db.put("orphans", `${kind}|${ref}|${says}`, { kind, ref, says });
}
async function drainOrphans(x, kind, ref) {
  for (const o of x.db.find("orphans", (r) => r.kind === kind && r.ref === ref)) {
    if (kind === "pay") await paymentSays(x, ref, o.says);
    else await parcelSays(x, ref, o.says);
    x.db.delete("orphans", o.id);
  }
}

// ---------- customers ----------

function signIn(x, email, orderPressed) {
  let c = customer(x, email);
  if (!c || c.erased) c = { email, epoch: c ? c.epoch + 1 : 1, closing: false };
  c.confirmed = true;
  c.erased = false;
  c.link = null;
  if (orderPressed) c.closing = false; // pressing Order again: the account stays
  x.db.put("customers", email, c);
}

// Every basket somebody registered with or signed in with is theirs, if it is
// still kept and nobody had it first.
function claim(x, id, email) {
  const b = basket(x, id);
  if (!alive(x, b) || b.owner) return;
  b.owner = email;
  saveBasket(x, b);
}

async function closeAccount(x, c) {
  await must(await x.call("accounts.erase", { email: c.email }, `erase:${c.email}:${c.epoch}`), []);
  await mail(x, c.email, "account-closed", null, {}, `closed:${c.email}:${c.epoch}`);
  for (const b of x.db.find("baskets", (r) => r.owner === c.email)) {
    b.closed = true;
    saveBasket(x, b);
  }
  x.db.put("customers", c.email, { ...c, confirmed: false, erased: true, closing: false, link: null });
}

// Something of theirs is open: an order waiting for money, one on its way, or
// one delivered less than 14 days ago.
function hasOpenOrder(x, email) {
  return x.db.find("baskets", (b) => b.owner === email).some((b) => {
    if (b.status === "paying") return true;
    if (b.status === "ordered") {
      if (b.moneyBack || b.refusedReturn) return false;
      if (b.deliveredAt === undefined) return true;
      return x.now() - b.deliveredAt < RETURN_WINDOW;
    }
    return false;
  });
}

// ---------- the order ----------

// Goods are held and the money requested. Writes only after both answers.
async function tryHold(x, b) {
  const n = b.attempts + 1;
  const h = await x.call("warehouse.hold", { basket: b.id, items: lineItems(b.items) }, `hold:${b.id}:${n}`);
  if (!h.ok) {
    if (h.code !== "short") throw new Error(`warehouse refused: ${h.code}`);
    await aboutOrder(x, b, "goods-short", { missing: h.missing }, `short:${b.id}:${JSON.stringify(b.items)}`);
    b.attempts = n;
    b.wish = false;
    saveBasket(x, b);
    return;
  }
  const amount = amountOf(b.items);
  const m = b.requests + 1;
  const q = await x.call("payments.request", { basket: b.id, amount }, `pay:${b.id}:${m}`);
  savePayment(x, { id: q.payment, basket: b.id, amount, status: "open", n: m });
  if (b.firstRequestAt === undefined) b.firstRequestAt = x.now();
  Object.assign(b, {
    hold: h.hold,
    attempts: n,
    wish: false,
    status: "paying",
    requests: m,
    current: q.payment,
  });
  saveBasket(x, b);
  x.later(`drop:${b.id}`, b.firstRequestAt + GIVE_UP, "order.giveUp", { basket: b.id });
  await drainOrphans(x, "pay", q.payment);
}

// Orders and books the courier. Mail after the order is written, as the spec says.
async function placeOrder(x, b, p) {
  const o = await x.call(
    "orders.write",
    { basket: b.id, email: b.owner, amount: p.amount, payment: p.id },
    `order:${b.id}`,
  );
  await aboutOrder(x, b, "order-confirmed", {}, `order-confirmed:${b.id}`);
  const c = await x.call("courier.book", { basket: b.id, order: o.order }, `book:${b.id}`);
  x.db.put("parcels", c.parcel, { id: c.parcel, basket: b.id });
  return { order: o.order, parcel: c.parcel };
}

// Money back for one confirmed payment.
async function refundBack(x, b, p) {
  if (p.status === "refunded") return;
  await must(await x.call("payments.refund", { payment: p.id, amount: p.amount }, `refund:${p.id}`), []);
  await aboutOrder(x, b, "money-back", {}, `money-back:${p.id}`);
  p.status = "refunded";
  savePayment(x, p);
}

// The money for payment p is confirmed. Confirmed is final, whatever came before.
async function money(x, p) {
  if (p.status === "confirmed" || p.status === "refunded") return;
  const b = basket(x, p.basket);
  if (b.status === "paying") return accept(x, b, p);
  if (b.status === "dropped" && b.paidBy === undefined && !b.lateRefused) return rehold(x, b, p);
  return refundBack(x, b, p); // cancelled, ordered already (paid twice), or late after a refused hold
}

async function accept(x, b, p) {
  const { order, parcel } = await placeOrder(x, b, p);
  let stopped = null;
  let late = null;
  if (b.current && b.current !== p.id) {
    const other = payment(x, b.current);
    if (other && other.status === "open") {
      const r = must(await x.call("payments.stop", { payment: other.id }, `stop:${other.id}`), ["already-confirmed"]);
      if (r.ok) stopped = other;
      else late = other;
    }
  }
  if (late) await refundBack(x, b, late); // it was paid too: the second payment goes back
  p.status = "confirmed";
  savePayment(x, p);
  if (stopped) {
    stopped.status = "stopped";
    savePayment(x, stopped);
  }
  Object.assign(b, { status: "ordered", paidBy: p.id, order, parcel, current: null });
  saveBasket(x, b);
  x.cancelLater(`drop:${b.id}`);
  await drainOrphans(x, "cour", parcel);
}

// Money came after we gave up: ask the warehouse again.
async function rehold(x, b, p) {
  const n = b.attempts + 1;
  const h = await x.call("warehouse.hold", { basket: b.id, items: lineItems(b.items) }, `hold:${b.id}:${n}`);
  if (!h.ok) {
    if (h.code !== "short") throw new Error(`warehouse refused: ${h.code}`);
    await refundBack(x, b, p);
    b.attempts = n;
    b.lateRefused = true;
    saveBasket(x, b);
    return;
  }
  const { order, parcel } = await placeOrder(x, b, p);
  p.status = "confirmed";
  savePayment(x, p);
  Object.assign(b, { status: "ordered", paidBy: p.id, order, parcel, hold: h.hold, attempts: n });
  saveBasket(x, b);
  await drainOrphans(x, "cour", parcel);
}

async function rejected(x, p) {
  if (p.status !== "open") return;
  const b = basket(x, p.basket);
  if (b.status !== "paying" || b.current !== p.id) return;
  const r = b.rejections + 1;
  if (r >= MAX_REQUESTS) {
    await must(await x.call("warehouse.free", { hold: b.hold }, `free:${b.hold}`), []);
    await aboutOrder(x, b, "order-dropped", {}, `dropped:${b.id}`);
    p.status = "rejected";
    savePayment(x, p);
    Object.assign(b, { rejections: r, status: "dropped", current: null });
    saveBasket(x, b);
    x.cancelLater(`drop:${b.id}`);
    return;
  }
  await aboutOrder(x, b, "payment-rejected", {}, `rejected:${p.id}`);
  const m = b.requests + 1;
  const q = await x.call("payments.request", { basket: b.id, amount: p.amount }, `pay:${b.id}:${m}`);
  p.status = "rejected";
  savePayment(x, p);
  savePayment(x, { id: q.payment, basket: b.id, amount: p.amount, status: "open", n: m });
  Object.assign(b, { rejections: r, requests: m, current: q.payment });
  saveBasket(x, b);
  await drainOrphans(x, "pay", q.payment);
}

// Four days after the first request with no money: stop it, or it is confirmed.
async function giveUp(x, b) {
  if (b.status !== "paying") return;
  const p = payment(x, b.current);
  const r = must(await x.call("payments.stop", { payment: p.id }, `stop:${p.id}`), ["already-confirmed"]);
  if (!r.ok) return money(x, p);
  await must(await x.call("warehouse.free", { hold: b.hold }, `free:${b.hold}`), []);
  await aboutOrder(x, b, "order-dropped", {}, `dropped:${b.id}`);
  p.status = "stopped";
  savePayment(x, p);
  Object.assign(b, { status: "dropped", current: null });
  saveBasket(x, b);
}

async function cancelled(x, b) {
  if (b.status === "open") {
    if (b.wish) {
      b.wish = false;
      saveBasket(x, b);
    }
    return;
  }
  if (b.status === "paying") {
    const p = payment(x, b.current);
    const r = must(await x.call("payments.stop", { payment: p.id }, `stop:${p.id}`), ["already-confirmed"]);
    await must(await x.call("warehouse.free", { hold: b.hold }, `free:${b.hold}`), []);
    if (!r.ok) await must(await x.call("payments.refund", { payment: p.id, amount: p.amount }, `refund:${p.id}`), []);
    await aboutOrder(x, b, "cancelled", {}, `cancelled:${b.id}`);
    p.status = r.ok ? "stopped" : "refunded";
    savePayment(x, p);
    Object.assign(b, { status: "cancelled", current: null });
    saveBasket(x, b);
    x.cancelLater(`drop:${b.id}`);
    return;
  }
  if (b.status === "ordered") {
    if (b.moneyBack || b.refusedReturn) return;
    if (b.collected || b.deliveredAt !== undefined) {
      await aboutOrder(x, b, "too-late", {}, `too-late:${b.id}`);
      return;
    }
    const p = payment(x, b.paidBy);
    const r = must(await x.call("courier.recall", { parcel: b.parcel }, `recall:${b.parcel}`), ["collected"]);
    if (!r.ok) {
      await aboutOrder(x, b, "too-late", {}, `too-late:${b.id}`);
      b.collected = true;
      saveBasket(x, b);
      return;
    }
    await must(await x.call("payments.refund", { payment: p.id, amount: p.amount }, `refund:${p.id}`), []);
    await must(await x.call("warehouse.free", { hold: b.hold }, `free:${b.hold}`), []);
    await aboutOrder(x, b, "cancelled", {}, `cancelled:${b.id}`);
    p.status = "refunded";
    savePayment(x, p);
    Object.assign(b, { status: "cancelled", moneyBack: true });
    saveBasket(x, b);
  }
}

// ---------- notices ----------

async function paymentSays(x, pid, says) {
  const p = payment(x, pid);
  if (!p) return orphan(x, "pay", pid, says);
  if (says === "confirmed") return money(x, p);
  if (says === "rejected") return rejected(x, p);
  // "authorised" changes nothing for us
}

async function parcelSays(x, parcelId, says) {
  const row = x.db.get("parcels", parcelId);
  if (!row) return orphan(x, "cour", parcelId, says);
  const b = basket(x, row.basket);
  if (b.status === "cancelled") return; // the parcel was called back
  if (says === "collected") {
    if (b.collected || b.deliveredAt !== undefined || b.moneyBack) {
      b.collected = true;
      return saveBasket(x, b);
    }
    await aboutOrder(x, b, "on-its-way", {}, `on-its-way:${b.id}`);
    b.collected = true;
    saveBasket(x, b);
    return;
  }
  if (says === "delivered") {
    if (b.deliveredAt !== undefined) return;
    b.deliveredAt = x.now();
    b.collected = true;
    saveBasket(x, b);
    x.later(`window:${b.id}`, b.deliveredAt + RETURN_WINDOW, "order.window", { basket: b.id });
    return;
  }
  if (says === "undeliverable") {
    if (b.moneyBack || b.paidBy === undefined) return;
    await refundBack(x, b, payment(x, b.paidBy));
    b.moneyBack = true;
    saveBasket(x, b);
  }
}

async function returned(x, id) {
  const b = x.db.get("baskets", id);
  if (!b || b.paidBy === undefined || b.moneyBack) return;
  if (b.deliveredAt !== undefined && x.now() - b.deliveredAt >= RETURN_WINDOW) {
    if (b.refusedReturn) return;
    await aboutOrder(x, b, "return-refused", {}, `return-refused:${b.id}`);
    b.refusedReturn = true;
    saveBasket(x, b);
    return;
  }
  await refundBack(x, b, payment(x, b.paidBy));
  b.moneyBack = true;
  saveBasket(x, b);
}

// ---------- state-driven work, run after every handler and timer ----------

async function progress(x) {
  for (const row of x.db.find("baskets", (b) => b.wish && b.status === "open")) {
    const b = basket(x, row.id);
    if (!alive(x, b)) {
      b.wish = false;
      saveBasket(x, b);
      continue;
    }
    const c = b.owner ? customer(x, b.owner) : undefined;
    if (!c || !c.confirmed || b.items.length === 0) continue;
    await tryHold(x, b);
  }
  for (const c of x.db.find("customers", (r) => r.closing && r.confirmed)) {
    if (!hasOpenOrder(x, c.email)) await closeAccount(x, c);
  }
}

// ---------- the events ----------

export const on = {
  "basket.changed": async (event, x) => {
    const { basket: id, items } = event.payload;
    const b = basket(x, id);
    if (alive(x, b) && b.status === "open") {
      b.items = items;
      b.last = x.now();
      saveBasket(x, b);
    }
    await progress(x);
  },

  "basket.order": async (event, x) => {
    const { basket: id, email } = event.payload;
    if (email) signIn(x, email, true);
    const b = basket(x, id);
    if (alive(x, b) && !(email && b.owner && b.owner !== email)) {
      if (email && !b.owner) b.owner = email;
      if (b.status === "open") {
        b.wish = true;
        b.last = x.now();
      }
      saveBasket(x, b);
    }
    await progress(x);
  },

  "customer.registered": async (event, x) => {
    const { email, name, basket: id } = event.payload;
    const c = customer(x, email);
    if (c && c.confirmed) {
      await mail(x, email, "already-registered", null, {}, `already:${email}:${c.epoch}`);
    } else {
      const token = `link:${event.id}`;
      await mail(x, email, "confirm-address", null, { token }, `confirm:${event.id}`);
      const epoch = !c ? 1 : c.erased ? c.epoch + 1 : c.epoch;
      x.db.put("customers", email, {
        email,
        name,
        epoch,
        confirmed: false,
        erased: false,
        closing: false,
        link: { token, issuedAt: x.now() },
      });
      x.db.put("tokens", token, { email });
      if (id) claim(x, id, email);
    }
    await progress(x);
  },

  "customer.linkClicked": async (event, x) => {
    const { token } = event.payload;
    const t = x.db.get("tokens", token);
    const c = t ? customer(x, t.email) : undefined;
    if (c && !c.confirmed && !c.erased && c.link && c.link.token === token) {
      if (x.now() - c.link.issuedAt <= LINK_LIFE) {
        x.db.put("customers", c.email, { ...c, confirmed: true, link: null });
      } else {
        const next = `link:${event.id}`;
        await mail(x, c.email, "confirm-address", null, { token: next }, `confirm:${event.id}`);
        x.db.put("tokens", next, { email: c.email });
        x.db.put("customers", c.email, { ...c, link: { token: next, issuedAt: x.now() } });
      }
    }
    await progress(x);
  },

  "customer.signedIn": async (event, x) => {
    const { email, basket: id } = event.payload;
    signIn(x, email, false);
    if (id) claim(x, id, email);
    await progress(x);
  },

  "customer.cancelled": async (event, x) => {
    await cancelled(x, basket(x, event.payload.basket));
    await progress(x);
  },

  "customer.closeAccount": async (event, x) => {
    const c = customer(x, event.payload.email);
    if (c && c.confirmed && !c.erased) x.db.put("customers", c.email, { ...c, closing: true });
    await progress(x);
  },

  "payment.notice": async (event, x) => {
    await paymentSays(x, event.payload.payment, event.payload.says);
    await progress(x);
  },

  "courier.notice": async (event, x) => {
    await parcelSays(x, event.payload.parcel, event.payload.says);
    await progress(x);
  },

  "warehouse.returned": async (event, x) => {
    await returned(x, event.payload.basket);
    await progress(x);
  },

  "order.giveUp": async (event, x) => {
    await giveUp(x, basket(x, event.payload.basket));
    await progress(x);
  },

  "order.window": async (event, x) => {
    await progress(x);
  },
};
