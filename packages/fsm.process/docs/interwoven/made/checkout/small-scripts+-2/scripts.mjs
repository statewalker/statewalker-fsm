// scripts.mjs: "How we sell a lamp" as durable scripts.
//
// Runs: "basket" (one per basket id: the order's whole life) and
// "account" (one per mail address). Both loop forever, so that a key is
// never blocked by an ended run.
//
// Every event is handled in one step. A handler reads the database, calls
// outside with keys derived from the event, and writes the database only at
// its end. A throw from a call therefore just runs the handler again: calls
// with the same key give the same answer, so nothing is done twice.

const DAY = 864e5;
const WINDOW = 14 * DAY;
const FOREVER = 4e15;

const BASKET_TYPES = [
  "basket.changed", "basket.order", "customer.cancelled", "customer.registered",
  "customer.signedIn", "account.confirmed", "payment.notice", "courier.notice",
  "warehouse.returned",
];
const ACCOUNT_TYPES = [
  "customer.registered", "customer.signedIn", "customer.linkClicked",
  "customer.closeAccount", "account.review",
];

export const scripts = {
  async basket(event, step, env) {
    const b = String(event.payload.basket);
    await step.do(`ev:${event.id}`, () => act(env, (t) => onBasket(t, b, event)));
    for (;;) {
      const until = nextDeadline(env.db.get("baskets", b)) ?? FOREVER;
      const ev = await step.waitForEvent("next", { type: BASKET_TYPES, until });
      if (ev) await step.do(`ev:${ev.id}`, () => act(env, (t) => onBasket(t, b, ev)));
      else await step.do(`timer:${until}`, () => act(env, (t) => onTimers(t, env, b)));
    }
  },

  async account(event, step, env) {
    const email = String(event.payload.email);
    await step.do(`ev:${event.id}`, () => act(env, (t) => onAccount(t, env, email, event)));
    for (;;) {
      const ev = await step.waitForEvent("next", { type: ACCOUNT_TYPES });
      if (ev) await step.do(`ev:${ev.id}`, () => act(env, (t) => onAccount(t, env, email, ev)));
    }
  },
};

/** Which runs hear an event. */
export function route(event, { db }) {
  const p = event.payload ?? {};
  const out = [];
  const add = (script, id, start) => {
    if (id === undefined || id === null) return;
    out.push(start ? { script, id: String(id), start: true } : { script, id: String(id) });
  };
  const owned = (email) => db.find("baskets", (b) => b.owner === email).map((b) => b.id);
  switch (event.type) {
    case "basket.changed":
    case "basket.order":
    case "customer.cancelled":
      add("basket", p.basket, true);
      break;
    case "customer.registered":
      add("account", p.email, true);
      add("basket", p.basket, true);
      break;
    case "customer.signedIn":
      add("account", p.email, true);
      add("basket", p.basket, true);
      for (const b of owned(p.email)) add("basket", b, false);
      break;
    case "customer.linkClicked": {
      const tk = db.get("tokens", String(p.token));
      if (tk) add("account", tk.email, false);
      break;
    }
    case "customer.closeAccount":
      add("account", p.email, true);
      break;
    case "account.review":
      add("account", p.email, false);
      break;
    case "account.confirmed":
      for (const b of owned(p.email)) add("basket", b, false);
      break;
    case "payment.notice": {
      const x = db.get("payments", String(p.payment));
      if (x) add("basket", x.basket, false);
      break;
    }
    case "courier.notice": {
      const x = db.get("parcels", String(p.parcel));
      if (x) add("basket", x.basket, false);
      break;
    }
    case "warehouse.returned":
      add("basket", p.basket, false);
      break;
  }
  const seen = new Set();
  return out.filter((x) => {
    const k = `${x.script}/${x.id}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

// ---------------------------------------------------------------- plumbing

/** Runs body with a transaction over the database; writes only at the end. */
async function act(env, body) {
  const t = tx(env);
  await body(t);
  t.flush();
}

function tx(env) {
  const cache = new Map();
  const emits = [];
  const slot = (table, id) => {
    const k = `${table}/${id}`;
    let e = cache.get(k);
    if (!e) {
      e = { table, id, row: env.db.get(table, id) ?? null, dirty: false };
      cache.set(k, e);
    }
    return e;
  };
  return {
    now: env.now(),
    get: (table, id) => slot(table, String(id)).row,
    set(table, id, row) {
      const e = slot(table, String(id));
      e.row = row;
      e.dirty = true;
    },
    emit: (type, payload, id) => emits.push({ type, payload, id }),
    call: (op, input, key) => env.call(op, input, key),
    find: (table, test) => env.db.find(table, test),
    flush() {
      for (const x of emits) env.emit(x.type, x.payload, x.id);
      for (const e of cache.values()) {
        if (e.row !== null) env.db.put(e.table, e.id, e.row);
        else if (e.dirty) env.db.delete(e.table, e.id);
      }
    },
  };
}

const mail = (t, kind, to, basket, key, data = {}) =>
  t.call("mail.send", { to, kind, basket: basket ?? null, data }, key);
const bmail = (t, B, kind, key, data = {}) => mail(t, kind, B.owner, B.id, key, data);

function newBasket(id) {
  return {
    id, known: false, items: [], touched: null, owner: null, wish: false,
    closed: false, thrown: false, dropped: false, cancelled: false,
    hold: null, shortKey: null, currentPay: null, requests: 0, requestAt: null,
    giveUpAt: null, paid: null, orphaned: false, parcel: null, collected: false,
    tooLate: false, deliveredAt: null, undeliverable: false, moneyBack: false,
    recalled: false, returnRefused: false, windowOver: false,
  };
}

/** The next time something of this basket is due, or undefined. */
function nextDeadline(B) {
  if (!B) return undefined;
  const at = [];
  if (!B.closed && !B.thrown && B.touched !== null) at.push(B.touched + 3 * DAY);
  if (B.currentPay && !B.paid && !B.dropped && !B.cancelled && B.giveUpAt !== null) at.push(B.giveUpAt);
  if (B.deliveredAt !== null && !B.windowOver) at.push(B.deliveredAt + WINDOW);
  return at.length ? Math.min(...at) : undefined;
}

const holdItems = (B) => B.items.map((i) => ({ sku: i.sku, qty: i.qty }));
const amountOf = (B) => B.items.reduce((s, i) => s + i.qty * i.price, 0);

// ---------------------------------------------------------------- basket

async function onBasket(t, b, ev) {
  let B = t.get("baskets", b);
  if (!B) B = newBasket(b);
  t.set("baskets", b, B);
  switch (ev.type) {
    case "basket.changed": await onChanged(t, B, ev, ev.id); break;
    case "basket.order": await onPress(t, B, ev, ev.id); break;
    case "customer.cancelled": await onCancel(t, B, ev.id); break;
    case "customer.registered": onRegisteredInHand(t, B, ev); break;
    case "customer.signedIn": await onSignedInBasket(t, B, ev, ev.id); break;
    case "account.confirmed": await tryOrder(t, B, ev.id); break;
    case "payment.notice": await onPayment(t, B, ev, ev.id); break;
    case "courier.notice": await onCourier(t, B, ev); break;
    case "warehouse.returned": await onReturned(t, B); break;
  }
  finish(t, B, ev.id);
}

async function onTimers(t, env, b) {
  const B = t.get("baskets", b);
  if (!B) return;
  const now = t.now;
  if (!B.closed && !B.thrown && B.touched !== null && now >= B.touched + 3 * DAY) {
    B.thrown = true;
    B.wish = false;
  }
  if (B.currentPay && !B.paid && !B.dropped && !B.cancelled && B.giveUpAt !== null && now >= B.giveUpAt) {
    await giveUp(t, B);
  }
  if (B.deliveredAt !== null && !B.windowOver && now >= B.deliveredAt + WINDOW) B.windowOver = true;
  finish(t, B, `timer:${now}`);
}

/** Tells the owner's account that something may be over. */
function finish(t, B, tag) {
  t.set("baskets", B.id, B);
  if (B.owner && !B.orphaned) t.emit("account.review", { email: B.owner }, `review:${B.id}:${tag}`);
}

async function onChanged(t, B, ev, tag) {
  if (B.closed || B.thrown) return;
  const items = ev.payload.items;
  if (B.known && JSON.stringify(B.items) === JSON.stringify(items)) return;
  B.known = true;
  B.items = items;
  B.touched = t.now;
  await tryOrder(t, B, tag);
}

async function onPress(t, B, ev, tag) {
  if (B.closed || B.thrown) return;
  const email = ev.payload.email;
  if (email) {
    if (!t.get("accounts", email) && t.get("closed", email)) return;
    await confirmAccount(t, email, tag);
    t.get("accounts", email).leaving = false;
    if (!B.owner && !B.paid && !B.orphaned) B.owner = email;
  }
  B.wish = true;
  B.touched = t.now;
  await tryOrder(t, B, tag);
}

function onRegisteredInHand(t, B, ev) {
  if (B.closed || B.thrown || B.owner || B.paid || B.orphaned) return;
  const A = t.get("accounts", ev.payload.email);
  if (A && A.confirmed) return;
  B.owner = ev.payload.email;
}

async function onSignedInBasket(t, B, ev, tag) {
  const email = ev.payload.email;
  if (ev.payload.basket === B.id && !B.closed && !B.thrown && !B.owner && !B.paid && !B.orphaned) {
    if (t.get("accounts", email) || !t.get("closed", email)) {
      await confirmAccount(t, email, tag);
      B.owner = email;
    }
  }
  await tryOrder(t, B, tag);
}

/** Goes on with a waiting wish, if it may. */
async function tryOrder(t, B, tag) {
  if (!B.wish || B.closed || B.thrown || !B.known || !B.owner || B.orphaned) return;
  if (!B.items.length) return;
  const A = t.get("accounts", B.owner);
  if (!A || !A.confirmed) return;

  const h = await t.call("warehouse.hold", { basket: B.id, items: holdItems(B) }, `hold:${tag}`);
  if (!h.ok) {
    const missing = [...h.missing].sort();
    const key = JSON.stringify({ items: holdItems(B), missing });
    if (B.shortKey !== key) {
      B.shortKey = key;
      await bmail(t, B, "goods-short", `mail:${B.id}:goods-short:${key}`, { missing });
    }
    return;
  }
  B.hold = h.hold;
  B.closed = true;
  B.wish = false;
  B.shortKey = null;
  B.requestAt ??= t.now;
  B.giveUpAt = B.requestAt + 4 * DAY;
  B.requests = 0;
  await requestPayment(t, B, tag);
}

async function requestPayment(t, B, tag) {
  const amount = amountOf(B);
  const r = await t.call("payments.request", { basket: B.id, amount }, `pay:${tag}`);
  t.set("payments", r.payment, { id: r.payment, basket: B.id, amount, status: "asked" });
  B.currentPay = r.payment;
  B.requests += 1;
}

async function onPayment(t, B, ev, tag) {
  const P = t.get("payments", ev.payload.payment);
  if (!P || P.basket !== B.id) return;
  if (ev.payload.says === "confirmed") {
    if (P.status === "confirmed") return;
    P.status = "confirmed";
    await money(t, B, P, tag);
  } else if (ev.payload.says === "rejected") {
    if (P.status !== "asked" || B.paid || B.cancelled || B.dropped) return;
    P.status = "rejected";
    B.currentPay = null;
    if (B.requests >= 3) {
      await giveUpNow(t, B);
    } else {
      await bmail(t, B, "payment-rejected", `mail:${B.id}:payment-rejected:${tag}`);
      await requestPayment(t, B, tag);
    }
  }
}

/** The four-day limit: stop the open request, or take its confirmation. */
async function giveUp(t, B) {
  const P = t.get("payments", B.currentPay);
  const r = await t.call("payments.stop", { payment: P.id }, `stop:${P.id}`);
  if (r.ok) {
    P.status = "stopped";
    B.currentPay = null;
    await giveUpNow(t, B);
  } else if (r.code === "already-confirmed") {
    P.status = "confirmed";
    await money(t, B, P, `giveup:${P.id}`);
  } else {
    throw new Error(`payments.stop: ${r.code}`);
  }
}

async function giveUpNow(t, B) {
  await freeHold(t, B);
  B.dropped = true;
  B.wish = false;
  await bmail(t, B, "order-dropped", `mail:${B.id}:order-dropped`);
}

async function freeHold(t, B) {
  if (B.hold) await t.call("warehouse.free", { hold: B.hold }, `free:${B.hold}`);
}

/** A payment is confirmed: the money is ours, or goes back. */
async function money(t, B, P, tag) {
  if (B.orphaned) {
    await refund(t, P);
    return;
  }
  if (B.paid || B.cancelled) {
    await refundMoney(t, B, P);
    return;
  }
  if (B.dropped) {
    const h = await t.call("warehouse.hold", { basket: B.id, items: holdItems(B) }, `hold:${tag}`);
    if (!h.ok) {
      await refundMoney(t, B, P);
      return;
    }
    B.hold = h.hold;
    B.dropped = false;
  }
  await writeOrder(t, B, P, tag);
}

async function writeOrder(t, B, P, tag) {
  const o = await t.call("orders.write", { basket: B.id, email: B.owner, amount: P.amount, payment: P.id }, `order:${B.id}`);
  P.status = "confirmed";
  B.paid = { payment: P.id, amount: P.amount, order: o.order };
  B.wish = false;
  await bmail(t, B, "order-confirmed", `mail:${B.id}:order-confirmed`);
  const bk = await t.call("courier.book", { basket: B.id, order: o.order }, `book:${B.id}`);
  B.parcel = bk.parcel;
  t.set("parcels", bk.parcel, { id: bk.parcel, basket: B.id });
  if (B.currentPay && B.currentPay !== P.id) {
    const Q = t.get("payments", B.currentPay);
    if (Q.status === "asked") {
      const r = await t.call("payments.stop", { payment: Q.id }, `stop:${Q.id}`);
      if (r.ok) Q.status = "stopped";
      else if (r.code === "already-confirmed") {
        Q.status = "confirmed";
        await refundMoney(t, B, Q);
      } else throw new Error(`payments.stop: ${r.code}`);
    }
  }
  B.currentPay = null;
}

async function refund(t, P) {
  await t.call("payments.refund", { payment: P.id, amount: P.amount }, `refund:${P.id}`);
  P.refunded = true;
}

async function refundMoney(t, B, P) {
  await refund(t, P);
  if (!B.paid || B.paid.payment === P.id) B.moneyBack = true;
  if (!B.orphaned) await bmail(t, B, "money-back", `mail:${B.id}:money-back:${P.id}`);
}

async function onCancel(t, B, tag) {
  if (B.cancelled) return;
  if (B.paid) {
    if (B.moneyBack || B.undeliverable || B.windowOver) return;
    if (B.collected || B.deliveredAt !== null) {
      if (!B.tooLate) {
        B.tooLate = true;
        await bmail(t, B, "too-late", `mail:${B.id}:too-late`);
      }
      return;
    }
    const r = await t.call("courier.recall", { parcel: B.parcel }, `recall:${B.parcel}`);
    if (r.ok) {
      B.recalled = true;
      B.cancelled = true;
      B.moneyBack = true;
      await refund(t, t.get("payments", B.paid.payment));
      await freeHold(t, B);
      await bmail(t, B, "cancelled", `mail:${B.id}:cancelled`);
    } else {
      B.collected = true;
      if (!B.tooLate) {
        B.tooLate = true;
        await bmail(t, B, "too-late", `mail:${B.id}:too-late`);
      }
    }
    return;
  }
  if (B.dropped) return;
  if (B.currentPay) {
    const P = t.get("payments", B.currentPay);
    if (P.status === "asked") {
      const r = await t.call("payments.stop", { payment: P.id }, `stop:${P.id}`);
      if (r.ok) P.status = "stopped";
      else if (r.code === "already-confirmed") {
        P.status = "confirmed";
        await refund(t, P);
      } else throw new Error(`payments.stop: ${r.code}`);
      B.currentPay = null;
      B.cancelled = true;
      B.wish = false;
      await freeHold(t, B);
      await bmail(t, B, "cancelled", `mail:${B.id}:cancelled`);
      return;
    }
  }
  // Only a wish: forgotten, no mail.
  B.wish = false;
}

async function onCourier(t, B, ev) {
  const pc = t.get("parcels", ev.payload.parcel);
  if (!pc || pc.basket !== B.id || B.recalled || B.moneyBack || B.undeliverable) return;
  switch (ev.payload.says) {
    case "collected":
      if (B.collected || B.deliveredAt !== null) return;
      B.collected = true;
      await bmail(t, B, "on-its-way", `mail:${B.id}:on-its-way`);
      return;
    case "delivered":
      if (B.deliveredAt !== null) return;
      B.deliveredAt = t.now;
      B.collected = true;
      return;
    case "undeliverable": {
      if (B.deliveredAt !== null) return;
      B.undeliverable = true;
      await refundMoney(t, B, t.get("payments", B.paid.payment));
      return;
    }
  }
}

async function onReturned(t, B) {
  if (!B.paid || B.moneyBack) return;
  const inTime = B.deliveredAt === null || t.now <= B.deliveredAt + WINDOW;
  if (inTime) {
    await refundMoney(t, B, t.get("payments", B.paid.payment));
    return;
  }
  B.windowOver = true;
  if (!B.returnRefused) {
    B.returnRefused = true;
    if (!B.orphaned) await bmail(t, B, "return-refused", `mail:${B.id}:return-refused`);
  }
}

// ---------------------------------------------------------------- account

async function confirmAccount(t, email, tag) {
  let A = t.get("accounts", email);
  if (!A) {
    A = { id: email, name: null, confirmed: false, leaving: false, last: null, mailedAt: null, token: null, tokenAt: null };
    t.set("accounts", email, A);
  }
  if (A.confirmed) return;
  A.confirmed = true;
  t.emit("account.confirmed", { email }, `confirmed:${email}:${tag}`);
}

async function onAccount(t, env, email, ev) {
  const p = ev.payload ?? {};
  switch (ev.type) {
    case "customer.registered": await onRegister(t, email, p, ev.id); break;
    case "customer.signedIn": {
      if (!t.get("accounts", email) && t.get("closed", email)) return;
      await confirmAccount(t, email, ev.id);
      break;
    }
    case "customer.linkClicked": await onLink(t, email, p, ev.id); break;
    case "customer.closeAccount": {
      const A = t.get("accounts", email);
      if (!A || !A.confirmed || A.leaving) return;
      A.leaving = true;
      await closeIfDone(t, env, email, ev.id);
      break;
    }
    case "account.review": {
      const A = t.get("accounts", email);
      if (!A || !A.leaving) return;
      await closeIfDone(t, env, email, ev.id);
      break;
    }
  }
}

async function onRegister(t, email, p, tag) {
  const now = t.now;
  const A = t.get("accounts", email);
  const C = t.get("closed", email);
  const prev = (A ?? C)?.last ?? null;
  const same = !!prev && prev.name === p.name && prev.basket === (p.basket ?? null);
  const last = { name: p.name, basket: p.basket ?? null, at: now };

  if (A && A.confirmed) {
    if (same && now - prev.at < DAY) return;
    A.last = last;
    if (A.mailedAt === null || now - A.mailedAt >= DAY) {
      A.mailedAt = now;
      await mail(t, "already-registered", email, null, `mail:${tag}:already-registered`);
    }
    return;
  }
  if (A) {
    if (same && now - prev.at < 60e3) return;
    A.name = p.name;
    A.last = last;
    await newLink(t, A, tag);
    return;
  }
  if (C && same && now - prev.at < DAY) return;
  const row = { id: email, name: p.name, confirmed: false, leaving: false, last, mailedAt: null, token: null, tokenAt: null };
  t.set("closed", email, null);
  t.set("accounts", email, row);
  await newLink(t, row, tag);
}

async function newLink(t, A, tag) {
  const token = `link-${tag}`;
  A.token = token;
  A.tokenAt = t.now;
  A.confirmed = false;
  t.set("tokens", token, { id: token, email: A.id });
  await mail(t, "confirm-address", A.id, null, `mail:${tag}:confirm-address`, { token });
}

async function onLink(t, email, p, tag) {
  const tk = t.get("tokens", String(p.token));
  const A = t.get("accounts", email);
  if (!tk || tk.email !== email || !A || A.confirmed || A.token !== String(p.token)) return;
  if (t.now - A.tokenAt <= DAY) {
    A.confirmed = true;
    t.emit("account.confirmed", { email }, `confirmed:${email}:${tag}`);
  } else {
    await newLink(t, A, tag);
  }
}

/** Is something of this account still open? */
function isOpen(B, email) {
  if (!B || B.owner !== email) return false;
  if (B.currentPay && !B.paid && !B.dropped && !B.cancelled) return true;
  if (B.paid && !(B.moneyBack || B.undeliverable || B.windowOver)) return true;
  return false;
}

async function closeIfDone(t, env, email, tag) {
  const ids = env.db.find("baskets", (b) => b.owner === email).map((b) => b.id);
  for (const id of ids) if (isOpen(t.get("baskets", id), email)) return;
  const A = t.get("accounts", email);
  await mail(t, "account-closed", email, null, `mail:${email}:account-closed`);
  await t.call("accounts.erase", { email }, `erase:${email}`);
  for (const id of ids) {
    const B = t.get("baskets", id);
    if (B.paid) B.orphaned = true;
    B.owner = null;
    B.wish = false;
  }
  t.set("accounts", email, null);
  t.set("closed", email, { id: email, at: t.now, last: A.last });
}
