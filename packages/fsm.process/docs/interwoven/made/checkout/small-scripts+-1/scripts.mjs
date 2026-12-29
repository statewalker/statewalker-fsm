// The lamp shop, as durable scripts.
//
// Two kinds of run:
//   account  one per registration of a mail address ("account#gen"; gen grows each time it is closed)
//   basket   one per basket: the basket, its order, its payments and its parcel
//
// Rule for every step: all decisions read the db at the start of the step, every outside
// call has a key that is the same on a repeat, and the db is written only after the last
// call. So a step that is run again (after a failure or a stop) makes the same calls and
// gets the same answers.

const MIN = 60_000;
const DAY = 24 * 60 * MIN;
const BASKET_LIFE = 3 * DAY;
const LINK_LIFE = DAY;
const GIVE_UP = 4 * DAY;
const RETURN_WINDOW = 14 * DAY;
const MAX_REJECTIONS = 3;

const ACCOUNT_TYPES = [
  "customer.registered",
  "customer.linkClicked",
  "customer.signedIn",
  "customer.closeAccount",
  "basket.order",
  "account.review",
];
const BASKET_TYPES = [
  "basket.changed",
  "basket.order",
  "owner.confirmed",
  "customer.cancelled",
  "payment.notice",
  "courier.notice",
  "warehouse.returned",
];

// ---------------------------------------------------------------- helpers

const canon = (items) =>
  items
    .map(({ sku, qty, price }) => ({ sku, qty, price }))
    .sort((a, b) => (a.sku < b.sku ? -1 : a.sku > b.sku ? 1 : 0));
const sameItems = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));
const sumOf = (items) => items.reduce((s, i) => s + i.qty * i.price, 0);

const freshAccount = (email, gen) => ({
  email,
  gen,
  state: "pending", // pending | confirmed | erased
  leaving: false,
  token: null, // the one live confirm-address token
  tokenAt: null,
  seq: 0,
  lastReg: null, // { name, basket, at } of the last mailed registration
  lastAlreadyAt: null,
});

const freshBasket = (id) => ({
  id,
  status: "open", // open | closed (goods held) | gone (thrown away)
  items: null,
  lastAt: null, // last change or Order press
  owner: null,
  order: null,
});

const newOrder = () => ({
  status: "wish", // wish | short | paying | ordered | dropped | cancelled
  asks: 0, // warehouse hold asks so far (keys)
  hold: null,
  shortSent: [], // fingerprints of goods-short mails already sent
  amount: 0,
  pays: [], // { id, n, status: asked|rejected|stopped|confirmed|refunded, amount }
  rejections: 0,
  firstAt: null,
  giveUpAt: null,
  payment: null, // the payment that paid for the order
  money: null, // in | back
  orderId: null,
  parcel: null, // { id, status: booked|collected|delivered|undeliverable|recalled|returned|late, deliveredAt, windowOver }
  orphan: false, // the account was closed: nothing more is mailed
  mailed: {},
});

// An order is still open (may not be closed) while it waits for money or its parcel is not over.
function openOrder(b) {
  const o = b.order;
  if (!o) return false;
  if (o.status === "paying") return true;
  const x = o.parcel;
  return (
    o.status === "ordered" &&
    !!x &&
    (x.status === "booked" || x.status === "collected" || x.status === "delivered") &&
    !x.windowOver
  );
}

function paidPay(o) {
  return o.pays.find((x) => x.id === o.payment);
}

async function sendMail(env, b, kind, data, key) {
  const o = b.order;
  if (!b.owner || (o && o.orphan)) return;
  await env.call("mail.send", { to: b.owner, kind, basket: b.id, data }, `${kind}:${b.id}:${key}`);
}

// ---------------------------------------------------------------- the scripts

export const scripts = {
  async account(event, step, env) {
    let ev = event;
    for (;;) {
      const ended = await step.do("apply", () => onAccount(env, ev));
      if (ended) return;
      ev = await step.waitForEvent("next", { type: ACCOUNT_TYPES });
    }
  },

  async basket(event, step, env) {
    const bid = event.payload.basket;
    let ev = event;
    for (;;) {
      await step.do("apply", () => onBasket(env, bid, ev));
      const due = await step.do("due", () => nextDue(env, bid));
      const got = await step.waitForEvent("next", { type: BASKET_TYPES, until: due ?? undefined });
      ev = got ?? { id: `timer:${bid}:${due}`, type: "timer", payload: {} };
    }
  },
};

// ---------------------------------------------------------------- routing

function accountTarget(db, email, { start = false, gen, opening = false } = {}) {
  const row = db.get("accounts", email);
  if (!row) return start ? [{ script: "account", id: `${email}#0`, start: true }] : [];
  if (row.state === "erased") {
    // Only a new registration starts a new account; older events are over.
    return opening ? [{ script: "account", id: `${email}#${row.gen}`, start: true }] : [];
  }
  return [{ script: "account", id: `${email}#${gen ?? row.gen}`, start }];
}

export function route(event, { db }) {
  const p = event.payload ?? {};
  switch (event.type) {
    case "basket.changed":
      return [{ script: "basket", id: p.basket, start: true }];
    case "basket.order": {
      const out = [{ script: "basket", id: p.basket, start: true }];
      if (p.email) out.push(...accountTarget(db, p.email, { start: true }));
      return out;
    }
    case "customer.cancelled":
      return [{ script: "basket", id: p.basket }];
    case "customer.registered":
      return accountTarget(db, p.email, { start: true, opening: true });
    case "customer.linkClicked": {
      const t = db.get("tokens", p.token);
      return t ? accountTarget(db, t.email, { gen: t.gen }) : [];
    }
    case "customer.signedIn":
      return accountTarget(db, p.email, { start: true });
    case "customer.closeAccount":
      return accountTarget(db, p.email);
    case "account.review":
      return accountTarget(db, p.email);
    case "owner.confirmed":
      return db.find("baskets", (b) => b.owner === p.email).map((b) => ({ script: "basket", id: b.id }));
    case "payment.notice": {
      const x = db.get("payments", p.payment);
      return x ? [{ script: "basket", id: x.basket }] : [];
    }
    case "courier.notice": {
      const x = db.get("parcels", p.parcel);
      return x ? [{ script: "basket", id: x.basket }] : [];
    }
    case "warehouse.returned":
      return [{ script: "basket", id: p.basket }];
    default:
      return [];
  }
}

// ---------------------------------------------------------------- accounts

async function onAccount(env, ev) {
  const p = ev.payload ?? {};
  const now = env.now();
  switch (ev.type) {
    case "customer.registered":
      await register(env, ev, p, now);
      return false;
    case "customer.linkClicked":
      await clicked(env, ev, p, now);
      return false;
    case "customer.signedIn":
      await signedIn(env, ev, p);
      return false;
    case "customer.closeAccount": {
      const row = env.db.get("accounts", p.email);
      if (!row || row.state === "erased") return false;
      row.leaving = true;
      env.db.put("accounts", p.email, row);
      return review(env, p.email);
    }
    case "basket.order":
      await pressedSignedIn(env, ev, p);
      return false;
    case "account.review":
      return review(env, p.email);
  }
  return false;
}

// A basket in hand, without owner, is theirs. Written only after the calls of a step.
function claim(env, basketId, email) {
  const b = env.db.get("baskets", basketId) ?? freshBasket(basketId);
  if (b.status === "open" && !b.owner) {
    b.owner = email;
    env.db.put("baskets", basketId, b);
  }
}

async function register(env, ev, p, now) {
  const { email, name } = p;
  const basket = p.basket ?? null;
  let row = env.db.get("accounts", email);
  if (!row || row.state === "erased") row = freshAccount(email, row ? row.gen : 0);

  if (row.state === "confirmed") {
    if (row.lastAlreadyAt == null || now - row.lastAlreadyAt >= DAY) {
      await env.call("mail.send", { to: email, kind: "already-registered", basket: null, data: {} }, `already-registered:${email}:${ev.id}`);
      row.lastAlreadyAt = now;
    }
    env.db.put("accounts", email, row);
    return;
  }

  const last = row.lastReg;
  const repeat = !!last && last.name === name && last.basket === basket && now - last.at < MIN;
  if (!repeat) {
    const token = `${email}/${row.gen}/${row.seq + 1}`;
    await env.call("mail.send", { to: email, kind: "confirm-address", basket: null, data: { token } }, `confirm-address:${token}`);
    row.seq += 1;
    row.token = token;
    row.tokenAt = now;
    row.lastReg = { name, basket, at: now };
    env.db.put("tokens", token, { email, gen: row.gen });
  }
  if (basket) claim(env, basket, email);
  env.db.put("accounts", email, row);
}

async function clicked(env, ev, p, now) {
  const t = env.db.get("tokens", p.token);
  if (!t) return;
  const row = env.db.get("accounts", t.email);
  if (!row || row.gen !== t.gen || row.state !== "pending" || row.token !== p.token) return; // dead or used
  if (now - row.tokenAt <= LINK_LIFE) {
    row.state = "confirmed";
    row.token = null;
    env.db.put("accounts", t.email, row);
    await env.emit("owner.confirmed", { email: t.email }, `owner:${ev.id}`);
    return;
  }
  // Late, but the link is ours: send a new one.
  const token = `${t.email}/${row.gen}/${row.seq + 1}`;
  await env.call("mail.send", { to: t.email, kind: "confirm-address", basket: null, data: { token } }, `confirm-address:${token}`);
  row.seq += 1;
  row.token = token;
  row.tokenAt = now;
  env.db.put("tokens", token, { email: t.email, gen: row.gen });
  env.db.put("accounts", t.email, row);
}

async function signedIn(env, ev, p) {
  const row = env.db.get("accounts", p.email) ?? freshAccount(p.email, 0);
  if (row.state === "erased") return;
  row.state = "confirmed"; // the website has checked the password: the address is proven
  row.token = null;
  env.db.put("accounts", p.email, row);
  if (p.basket) claim(env, p.basket, p.email);
  await env.emit("owner.confirmed", { email: p.email }, `owner:${ev.id}`);
}

// Signed in, pressing Order on an open basket: the account is confirmed and stops leaving.
async function pressedSignedIn(env, ev, p) {
  const b = env.db.get("baskets", p.basket);
  if (b && b.status !== "open") return;
  const row = env.db.get("accounts", p.email) ?? freshAccount(p.email, 0);
  if (row.state === "erased") return;
  row.state = "confirmed";
  row.token = null;
  row.leaving = false;
  env.db.put("accounts", p.email, row);
  await env.emit("owner.confirmed", { email: p.email }, `owner:${ev.id}`);
}

// Close the account once nothing of theirs is open. Returns true when the run is over.
async function review(env, email) {
  const row = env.db.get("accounts", email);
  if (!row || row.state === "erased" || !row.leaving) return false;
  if (env.db.find("baskets", (b) => b.owner === email && openOrder(b)).length) return false;

  const mine = env.db.find("baskets", (b) => b.owner === email);
  await env.call("accounts.erase", { email }, `erase:${email}:${row.gen}`);
  await env.call("mail.send", { to: email, kind: "account-closed", basket: null, data: {} }, `account-closed:${email}:${row.gen}`);
  for (const b of mine) {
    if (b.order && (b.order.status === "wish" || b.order.status === "short")) b.order = null;
    else if (b.order) b.order.orphan = true;
    b.owner = null;
    env.db.put("baskets", b.id, b);
  }
  env.db.put("accounts", email, { email, gen: row.gen + 1, state: "erased" });
  return true;
}

// ---------------------------------------------------------------- baskets

async function onBasket(env, bid, ev) {
  const now = env.now();
  const p = ev.payload ?? {};
  const b = env.db.get("baskets", bid) ?? freshBasket(bid);
  const wasOpen = openOrder(b);

  switch (ev.type) {
    case "basket.changed":
      if (changed(b, p.items, now)) await tryWish(env, b);
      break;
    case "basket.order": {
      const acct = p.email ? env.db.get("accounts", p.email) : null;
      if (acct && acct.state === "erased") break; // closed account: nothing
      pressed(b, p.email, now);
      await tryWish(env, b);
      break;
    }
    case "owner.confirmed":
      if (b.owner && b.owner === p.email) await tryWish(env, b);
      break;
    case "customer.cancelled":
      await cancelled(env, b);
      break;
    case "payment.notice":
      await notice(env, b, p);
      break;
    case "courier.notice":
      await courierSays(env, b, p);
      break;
    case "warehouse.returned":
      await returned(env, b, now);
      break;
    case "timer":
      await timers(env, b, now);
      break;
  }

  if (wasOpen && !openOrder(b) && b.owner) {
    await env.emit("account.review", { email: b.owner }, `review:${bid}:${ev.id}`);
  }
  env.db.put("baskets", bid, b);
}

// Contents reported. Returns true when they changed (and so a waiting Order may go on).
function changed(b, items, now) {
  if (b.status !== "open") return false;
  if (b.items && sameItems(b.items, items)) return false;
  b.items = items;
  b.lastAt = now;
  return true;
}

// Order pressed. A press restarts the three days; pressing again is the same as pressing once.
function pressed(b, email, now) {
  if (b.status !== "open") return;
  b.lastAt = now;
  if (email && !b.owner) b.owner = email;
  if (!b.order) b.order = newOrder();
  if (b.order.status === "short") b.order.status = "wish";
}

// Goes on as soon as the owner is confirmed, the contents are known and not empty.
async function tryWish(env, b) {
  const o = b.order;
  if (!o || o.status !== "wish" || b.status !== "open" || !b.owner) return;
  const acct = env.db.get("accounts", b.owner);
  if (!acct || acct.state !== "confirmed") return;
  if (!b.items || b.items.length === 0) return;

  o.asks += 1;
  const r = await env.call(
    "warehouse.hold",
    { basket: b.id, items: b.items.map(({ sku, qty }) => ({ sku, qty })) },
    `hold:${b.id}:${o.asks}`,
  );
  if (!r.ok) {
    const fp = JSON.stringify({ items: canon(b.items), missing: [...r.missing].sort() });
    if (!o.shortSent.includes(fp)) {
      await sendMail(env, b, "goods-short", { missing: r.missing }, `${o.asks}`);
      o.shortSent.push(fp);
    }
    o.status = "short";
    return;
  }

  o.hold = r.hold;
  o.amount = sumOf(b.items);
  o.status = "paying";
  b.status = "closed";
  o.firstAt = env.now();
  o.giveUpAt = env.now() + GIVE_UP;
  await requestPayment(env, b);
}

async function requestPayment(env, b) {
  const o = b.order;
  const n = o.pays.length + 1;
  const r = await env.call("payments.request", { basket: b.id, amount: o.amount }, `pay:${b.id}:${n}`);
  if (!r.ok) throw new Error(`payments.request refused: ${JSON.stringify(r)}`);
  o.pays.push({ id: r.payment, n, status: "asked", amount: o.amount });
  env.db.put("payments", r.payment, { basket: b.id });
}

async function notice(env, b, p) {
  const o = b.order;
  if (!o) return;
  const pay = o.pays.find((x) => x.id === p.payment);
  if (!pay) return;

  if (p.says === "confirmed") {
    if (pay.status === "confirmed" || pay.status === "refunded") return;
    pay.status = "confirmed";
    return money(env, b, pay);
  }
  if (p.says === "rejected") {
    if (pay.status !== "asked" || o.status !== "paying") return;
    pay.status = "rejected";
    o.rejections += 1;
    if (env.now() >= o.giveUpAt || o.rejections >= MAX_REJECTIONS) return giveUp(env, b);
    await sendMail(env, b, "payment-rejected", {}, pay.id);
    return requestPayment(env, b);
  }
  // authorised: nothing to do
}

// Money is in for this payment. Decide what it means for the order.
async function money(env, b, pay) {
  const o = b.order;
  if (o.orphan || !b.owner) return refund(env, b, pay, false);
  if (o.status === "paying") return book(env, b, pay);
  if (o.status === "dropped") {
    o.asks += 1;
    const r = await env.call(
      "warehouse.hold",
      { basket: b.id, items: b.items.map(({ sku, qty }) => ({ sku, qty })) },
      `hold:${b.id}:${o.asks}`,
    );
    if (!r.ok) return refund(env, b, pay, true);
    o.hold = r.hold;
    o.status = "paying";
    return book(env, b, pay);
  }
  // cancelled, already ordered (a second payment), or not ordered at all
  return refund(env, b, pay, true);
}

// The order is written, confirmed and booked; any other open request is stopped.
async function book(env, b, pay) {
  const o = b.order;
  const w = await env.call(
    "orders.write",
    { basket: b.id, email: b.owner, amount: o.amount, payment: pay.id },
    `order:${b.id}`,
  );
  if (!w.ok) throw new Error(`orders.write refused: ${JSON.stringify(w)}`);
  await sendMail(env, b, "order-confirmed", {}, "1");
  const c = await env.call("courier.book", { basket: b.id, order: w.order }, `book:${b.id}`);
  if (!c.ok) throw new Error(`courier.book refused: ${JSON.stringify(c)}`);
  env.db.put("parcels", c.parcel, { basket: b.id });

  o.orderId = w.order;
  o.payment = pay.id;
  o.money = "in";
  o.status = "ordered";
  o.parcel = { id: c.parcel, status: "booked" };

  for (const x of o.pays) {
    if (x.status !== "asked") continue;
    const r = await env.call("payments.stop", { payment: x.id }, `stop:${x.id}`);
    if (r.ok) x.status = "stopped";
    else {
      x.status = "confirmed"; // already confirmed: a second payment
      await refund(env, b, x, true);
    }
  }
}

async function refund(env, b, pay, mail) {
  const o = b.order;
  await env.call("payments.refund", { payment: pay.id, amount: pay.amount }, `refund:${pay.id}`);
  pay.status = "refunded";
  if (pay.id === o.payment) o.money = "back";
  if (mail && !o.orphan) await sendMail(env, b, "money-back", {}, pay.id);
}

// Stop the open request (unless money is already confirmed), free the goods, tell the customer.
async function giveUp(env, b) {
  const o = b.order;
  const open = o.pays.find((x) => x.status === "asked");
  if (open) {
    const r = await env.call("payments.stop", { payment: open.id }, `stop:${open.id}`);
    if (r.ok) open.status = "stopped";
    else if (r.code === "already-confirmed") {
      open.status = "confirmed";
      return money(env, b, open);
    } else throw new Error(`payments.stop refused: ${JSON.stringify(r)}`);
  }
  if (o.hold) await env.call("warehouse.free", { hold: o.hold }, `free:${b.id}:${o.hold}`);
  await sendMail(env, b, "order-dropped", {}, "1");
  o.status = "dropped";
}

async function cancelled(env, b) {
  const o = b.order;
  if (!o) return;
  if (o.status === "wish" || o.status === "short") {
    b.order = null; // forget the wish: no mail
    return;
  }
  if (o.status === "paying") {
    const open = o.pays.find((x) => x.status === "asked");
    if (open) {
      const r = await env.call("payments.stop", { payment: open.id }, `stop:${open.id}`);
      if (r.ok) open.status = "stopped";
      else {
        open.status = "confirmed";
        await refund(env, b, open, false); // the mail below says the money comes back
      }
    }
    if (o.hold) await env.call("warehouse.free", { hold: o.hold }, `free:${b.id}:${o.hold}`);
    await sendMail(env, b, "cancelled", {}, "1");
    o.status = "cancelled";
    return;
  }
  if (o.status === "ordered") {
    const x = o.parcel;
    if (!x || ["undeliverable", "returned", "late", "recalled"].includes(x.status)) return;
    if (x.status === "booked") {
      const r = await env.call("courier.recall", { parcel: x.id }, `recall:${x.id}`);
      x.status = r.ok ? "recalled" : "collected";
    }
    if (x.status === "recalled") {
      if (o.money === "in") await refund(env, b, paidPay(o), false);
      if (o.hold) await env.call("warehouse.free", { hold: o.hold }, `free:${b.id}:${o.hold}`);
      await sendMail(env, b, "cancelled", {}, "1");
      o.status = "cancelled";
      return;
    }
    // collected (or delivered): too late, once
    if (!o.mailed["too-late"]) {
      await sendMail(env, b, "too-late", {}, "1");
      o.mailed["too-late"] = true;
    }
  }
}

async function courierSays(env, b, p) {
  const o = b.order;
  const x = o?.parcel;
  if (!x || x.id !== p.parcel) return;
  if (p.says === "collected") {
    if (x.status === "booked") {
      x.status = "collected";
      await sendMail(env, b, "on-its-way", {}, "1");
    }
  } else if (p.says === "delivered") {
    if (x.status === "booked" || x.status === "collected") {
      x.status = "delivered";
      x.deliveredAt = env.now();
    }
  } else if (p.says === "undeliverable") {
    if (x.status === "booked" || x.status === "collected") {
      x.status = "undeliverable";
      if (o.money === "in") await refund(env, b, paidPay(o), true);
    }
  }
}

async function returned(env, b, now) {
  const o = b.order;
  const x = o?.parcel;
  if (!x) return;
  if (["recalled", "undeliverable", "returned", "late"].includes(x.status)) return;
  if (x.status === "delivered" && now - x.deliveredAt >= RETURN_WINDOW) {
    x.status = "late";
    await sendMail(env, b, "return-refused", {}, "1");
    return;
  }
  x.status = "returned";
  if (o.money === "in") await refund(env, b, paidPay(o), true);
}

async function timers(env, b, now) {
  if (b.status === "open" && b.lastAt != null && now - b.lastAt >= BASKET_LIFE) {
    b.status = "gone"; // thrown away; a wish that waited goes with it, no mail
    if (b.order && (b.order.status === "wish" || b.order.status === "short")) b.order = null;
  }
  if (b.order && b.order.status === "paying" && now >= b.order.giveUpAt) await giveUp(env, b);
  const x = b.order?.parcel;
  if (x && x.status === "delivered" && !x.windowOver && now - x.deliveredAt >= RETURN_WINDOW) x.windowOver = true;
}

// The next moment something is due for this basket, or null.
function nextDue(env, bid) {
  const b = env.db.get("baskets", bid);
  if (!b) return null;
  const at = [];
  if (b.status === "open" && b.lastAt != null) at.push(b.lastAt + BASKET_LIFE);
  if (b.order && b.order.status === "paying") at.push(b.order.giveUpAt);
  const x = b.order?.parcel;
  if (x && x.status === "delivered" && !x.windowOver) at.push(x.deliveredAt + RETURN_WINDOW);
  return at.length ? Math.min(...at) : null;
}
