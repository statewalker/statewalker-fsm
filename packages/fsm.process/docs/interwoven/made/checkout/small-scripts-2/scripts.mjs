// scripts.mjs: how we sell a lamp.
// Two kinds of run: "basket" (one per basket: from the first change until the
// order is over) and "customer" (one per account generation: registration,
// address confirmation, sign-in and closing the account).

const DAY = 864e5;
const BASKET_TTL = 3 * DAY; // a basket is kept 3 days after its last change or "Order"
const LINK_TTL = DAY; // a confirm-address link is good for 24 hours
const PAY_TTL = 4 * DAY; // no money 4 days after the first request: give up
const WINDOW = 14 * DAY; // the return window after delivery
const MAX_REQUESTS = 3; // payment requests in all

const BASKET_EVENTS = [
  "basket.changed",
  "basket.order",
  "customer.registered",
  "customer.signedIn",
  "address.confirmed",
  "customer.cancelled",
  "payment.notice",
  "courier.notice",
  "warehouse.returned",
];
const CUSTOMER_EVENTS = [
  "customer.registered",
  "customer.signedIn",
  "customer.linkClicked",
  "customer.closeAccount",
  "basket.order",
  "order.over",
];

/** Which runs hear an event. */
export function route(event, { db }) {
  const p = event.payload ?? {};
  const gen = (email) => db.get("accounts", email)?.gen ?? 0;
  const cust = (email, start = false) =>
    email ? [{ script: "customer", id: `${email}#${gen(email)}`, start }] : [];
  const bask = (basket, start = false) =>
    basket ? [{ script: "basket", id: String(basket), start }] : [];
  switch (event.type) {
    case "basket.changed":
      return bask(p.basket, true);
    case "basket.order":
      return [...bask(p.basket, true), ...cust(p.email)];
    case "customer.registered":
    case "customer.signedIn":
      return [...cust(p.email, true), ...bask(p.basket, true)];
    case "customer.linkClicked": {
      const t = db.get("tokens", p.token);
      return t ? [{ script: "customer", id: `${t.email}#${t.gen}`, start: false }] : [];
    }
    case "customer.cancelled":
      return bask(p.basket, true);
    case "customer.closeAccount":
      return cust(p.email);
    case "payment.notice": {
      const r = db.get("payments", p.payment);
      return r ? bask(r.basket) : [];
    }
    case "courier.notice": {
      const r = db.get("parcels", p.parcel);
      return r ? bask(r.basket) : [];
    }
    case "warehouse.returned":
      return bask(p.basket);
    case "address.confirmed":
      return db
        .find("baskets", (b) => b.owner === p.email)
        .map((b) => ({ script: "basket", id: String(b.id), start: false }));
    case "order.over":
      return cust(p.email);
    default:
      return [];
  }
}

const sum = (items) => items.reduce((t, i) => t + i.qty * i.price, 0);
const lines = (items) => items.map(({ sku, qty }) => ({ sku, qty }));

export const scripts = {
  // ---------------------------------------------------------------- basket
  async basket(event, step, env) {
    const S = {
      basket: String(event.payload.basket),
      owner: null, // the email whose basket this is (first come)
      wish: false, // "Order" was pressed and not yet carried out
      items: [],
      expires: event.at + BASKET_TTL, // only while not held
      hold: null,
      held: [], // the items the goods were held for
      total: 0,
      holds: 0, // counter for warehouse call keys
      attempts: 0, // payment requests made
      cur: null, // the open (latest) payment request
      firstAt: null, // time of the first payment request
      status: {}, // payment id -> open | rejected | stopped | confirmed
      paid: null, // the payment id that we have the money for
      dropped: false, // gave up on money; goods are free
      finished: false, // nothing more to do for this order
      parcel: null,
      collected: false,
      delivered: null, // time we heard "delivered"
      windowEnded: false,
      recalled: false,
      refunded: false,
      open: false, // what the customer-closing logic sees
      toggles: 0,
    };
    await reactB(S,event, step, env);
    for (;;) {
      const now = await step.do("clock", () => env.now());
      if (await progress(S, now, step, env)) return; // the basket is thrown away
      const due = deadline(S);
      const e = await step.waitForEvent("next", {
        type: BASKET_EVENTS,
        ...(due === undefined ? {} : { until: due }),
      });
      if (e) await reactB(S,e, step, env);
    }
  },

  // -------------------------------------------------------------- customer
  async customer(event, step, env) {
    const email = event.payload.email;
    const gen = await step.do("gen", () => env.db.get("accounts", email)?.gen ?? 0);
    const C = { email, gen, closing: false };
    await reactC(C,event, step, env);
    for (;;) {
      if (C.closing) {
        const open = await step.do("open?", () =>
          env.db.find("orders", (o) => o.email === email && o.open).length
        );
        if (open === 0) return closeAccount(C, step, env);
      }
      const e = await step.waitForEvent("next", { type: CUSTOMER_EVENTS });
      if (!e) continue;
      if (e.type === "basket.order") C.closing = false; // signed in and ordering: the account stays
      else await reactC(C,e, step, env);
    }
  },
};

// ================================================================= basket

const payPending = (S) => !!S.hold && !S.paid && !S.dropped && !S.finished;
const isOpen = (S) => !!S.hold && !S.finished && (!!S.paid || !S.dropped);

function deadline(S) {
  const d = [];
  if (!S.hold) d.push(S.expires);
  if (payPending(S)) d.push(S.firstAt + PAY_TTL);
  if (S.delivered !== null && !S.refunded && !S.windowEnded) d.push(S.delivered + WINDOW);
  return d.length ? Math.min(...d) : undefined;
}

async function progress(S, now, step, env) {
  if (!S.hold) {
    if (now >= S.expires) return true;
    if (S.wish && S.owner) {
      const confirmed = await step.do("look", () => !!env.db.get("accounts", S.owner)?.confirmed);
      if (confirmed) await goods(S, step, env);
    }
  }
  if (payPending(S) && now >= S.firstAt + PAY_TTL) await giveUp(S, step, env);
  if (S.delivered !== null && !S.refunded && !S.windowEnded && now >= S.delivered + WINDOW) {
    S.windowEnded = true;
    S.finished = true;
  }
  await syncOpen(S, step, env);
  return false;
}

async function reactB(S,e, step, env) {
  switch (e.type) {
    case "basket.changed":
      if (!S.hold) {
        S.items = e.payload.items ?? [];
        S.expires = e.at + BASKET_TTL;
      }
      return;
    case "basket.order":
      if (S.hold) return; // pressing twice is the same as once
      S.wish = true;
      S.expires = e.at + BASKET_TTL;
      return setOwner(S, e.payload.email, step, env);
    case "customer.registered":
    case "customer.signedIn":
      return setOwner(S, e.payload.email, step, env);
    case "address.confirmed":
      return; // progress looks again
    case "customer.cancelled":
      return cancel(S, step, env);
    case "payment.notice":
      return payment(S, e.payload.payment, e.payload.says, step, env);
    case "courier.notice":
      return courier(S, e, step, env);
    case "warehouse.returned":
      return returned(S, e, step, env);
  }
}

async function setOwner(S, email, step, env) {
  if (!email || S.owner) return;
  S.owner = email;
  await step.do("owner", () => env.db.put("baskets", S.basket, { owner: email }));
}

function bmail(S, step, env, kind, key, data = {}) {
  return step.do("mail", () =>
    env.call("mail.send", { to: S.owner, kind, basket: S.basket, data }, key)
  );
}

async function goods(S, step, env) {
  const n = ++S.holds;
  const items = lines(S.items);
  const r = await step.do("hold", () =>
    env.call("warehouse.hold", { basket: S.basket, items }, `hold:${S.basket}:${n}`)
  );
  if (r.ok) {
    S.hold = r.hold;
    S.held = S.items;
    S.total = sum(S.held);
    S.wish = false;
    await requestPayment(S, step, env);
  } else {
    S.wish = false;
    const missing = [...r.missing].sort();
    await bmail(S, step, env, "goods-short", `goods-short:${S.basket}:${missing.join(",")}`, {
      missing: r.missing,
    });
  }
}

async function requestPayment(S, step, env) {
  const n = ++S.attempts;
  const r = await step.do("pay", async () => {
    const q = await env.call(
      "payments.request",
      { basket: S.basket, amount: S.total },
      `pay:${S.basket}:${n}`
    );
    env.db.put("payments", q.payment, { basket: S.basket });
    return { payment: q.payment, at: env.now() };
  });
  S.cur = r.payment;
  S.status[r.payment] = "open";
  S.firstAt ??= r.at;
}

async function freeGoods(S, step, env) {
  await step.do("free", () => env.call("warehouse.free", { hold: S.hold }, `free:${S.hold}`));
}

async function refund(S, pid, step, env) {
  await step.do("refund", async () => {
    const r = await env.call("payments.refund", { payment: pid, amount: S.total }, `refund:${pid}`);
    if (!r.ok) throw new Error(`refund of ${pid} refused: ${r.code}`);
  });
}

async function drop(S, step, env) {
  S.dropped = true;
  await freeGoods(S, step, env);
  await bmail(S, step, env, "order-dropped", `order-dropped:${S.basket}`);
}

async function giveUp(S, step, env) {
  const cur = S.cur;
  if (S.status[cur] === "open") {
    const r = await step.do("stop", () => env.call("payments.stop", { payment: cur }, `stop:${cur}`));
    if (r.ok) S.status[cur] = "stopped";
    else if (r.code === "already-confirmed") {
      S.status[cur] = "confirmed";
      return money(S, cur, step, env);
    }
  }
  return drop(S, step, env);
}

async function payment(S, pid, says, step, env) {
  if (says === "confirmed") {
    if (S.status[pid] === "confirmed") return;
    S.status[pid] = "confirmed";
    return money(S, pid, step, env);
  }
  if (says === "rejected") {
    if (!payPending(S) || S.status[pid] !== "open") return;
    S.status[pid] = "rejected";
    if (S.attempts >= MAX_REQUESTS) return drop(S, step, env);
    await bmail(S, step, env, "payment-rejected", `payment-rejected:${S.basket}:${S.attempts}`);
    return requestPayment(S, step, env);
  }
  // "authorised": nothing to do
}

// Money of payment `pid` has come (confirmed, final).
async function money(S, pid, step, env) {
  if (S.paid === pid) return;
  if (S.paid) return giveBack(S, pid, step, env); // paid twice: the second goes back
  if (S.finished) return giveBack(S, pid, step, env); // came after the customer cancelled
  if (S.dropped) {
    // we gave up, but the money is here: ask the warehouse again
    const r = await step.do("rehold", () =>
      env.call("warehouse.hold", { basket: S.basket, items: lines(S.held) }, `rehold:${S.basket}:${pid}`)
    );
    if (!r.ok) {
      S.finished = true;
      return giveBack(S, pid, step, env);
    }
    S.hold = r.hold;
    S.dropped = false;
    S.paid = pid;
    return makeOrder(S, step, env);
  }
  S.paid = pid;
  return makeOrder(S, step, env);
}

async function giveBack(S, pid, step, env) {
  await refund(S, pid, step, env);
  await bmail(S, step, env, "money-back", `money-back:${S.basket}:${pid}`);
}

async function makeOrder(S, step, env) {
  for (const p of Object.keys(S.status)) {
    if (p === S.paid || S.status[p] !== "open") continue;
    const r = await step.do("stop", () => env.call("payments.stop", { payment: p }, `stop:${p}`));
    if (r.ok) S.status[p] = "stopped";
    else if (r.code === "already-confirmed") {
      S.status[p] = "confirmed";
      await giveBack(S, p, step, env);
    }
  }
  const o = await step.do("order", () =>
    env.call(
      "orders.write",
      { basket: S.basket, email: S.owner, amount: S.total, payment: S.paid },
      `order:${S.basket}`
    )
  );
  await bmail(S, step, env, "order-confirmed", `order-confirmed:${S.basket}`);
  S.parcel = await step.do("book", async () => {
    const b = await env.call("courier.book", { basket: S.basket, order: o.order }, `book:${S.basket}`);
    env.db.put("parcels", b.parcel, { basket: S.basket });
    return b.parcel;
  });
}

async function cancel(S, step, env) {
  if (S.finished) return; // cancelling twice is the same as once
  if (!S.hold) {
    S.wish = false; // only the wish is forgotten
    return;
  }
  if (S.dropped) return; // already dropped: nothing
  if (!S.paid) {
    let found = null;
    for (const p of Object.keys(S.status)) {
      if (S.status[p] !== "open") continue;
      const r = await step.do("stop", () => env.call("payments.stop", { payment: p }, `stop:${p}`));
      if (r.ok) S.status[p] = "stopped";
      else if (r.code === "already-confirmed") {
        S.status[p] = "confirmed";
        found ??= p;
      }
    }
    if (found) {
      S.paid = found;
      await makeOrder(S, step, env);
    }
  }
  if (!S.paid) {
    // before the money: the goods go free
    S.finished = true;
    await freeGoods(S, step, env);
    await bmail(S, step, env, "cancelled", `cancelled:${S.basket}`);
    return;
  }
  // with the money: call the courier back
  const r = await step.do("recall", () =>
    env.call("courier.recall", { parcel: S.parcel }, `recall:${S.parcel}`)
  );
  if (!r.ok) {
    await bmail(S, step, env, "too-late", `too-late:${S.basket}`);
    return;
  }
  S.recalled = true;
  S.refunded = true;
  S.finished = true;
  await refund(S, S.paid, step, env);
  await freeGoods(S, step, env);
  await bmail(S, step, env, "cancelled", `cancelled:${S.basket}`);
}

async function courier(S, e, step, env) {
  const { parcel, says } = e.payload;
  if (!S.parcel || parcel !== S.parcel || S.recalled) return;
  if (says === "collected") {
    if (S.collected) return;
    S.collected = true;
    if (S.delivered === null) await bmail(S, step, env, "on-its-way", `on-its-way:${S.basket}`);
  } else if (says === "delivered") {
    if (S.delivered !== null) return;
    S.delivered = e.at;
    S.collected = true;
  } else if (says === "undeliverable") {
    if (S.refunded || !S.paid) return;
    S.collected = true;
    S.refunded = true;
    S.finished = true;
    await giveBack(S, S.paid, step, env);
  }
}

async function returned(S, e, step, env) {
  if (!S.paid || S.refunded || S.recalled) return;
  if (S.delivered === null || e.at - S.delivered <= WINDOW) {
    S.refunded = true;
    S.finished = true;
    await giveBack(S, S.paid, step, env);
  } else {
    await bmail(S, step, env, "return-refused", `return-refused:${S.basket}`);
  }
}

// Keeps db.orders in step with whether the order still waits for money,
// is on its way, or is within its return window; tells the customer run when it is over.
async function syncOpen(S, step, env) {
  const want = isOpen(S);
  if (want === S.open) return;
  S.open = want;
  S.toggles++;
  const n = S.toggles;
  await step.do("record", async () => {
    env.db.put("orders", S.basket, { email: S.owner, open: want });
    if (!want) await env.emit("order.over", { email: S.owner }, `over:${S.basket}:${n}`);
  });
}

// ================================================================ customer

async function reactC(C,e, step, env) {
  switch (e.type) {
    case "customer.registered":
      return register(C, e, step, env);
    case "customer.signedIn": {
      const a = await step.do("acct", () => env.db.get("accounts", C.email) ?? {});
      if (!a.confirmed) await confirmNow(C, step, env);
      return;
    }
    case "customer.linkClicked": {
      const a = await step.do("acct", () => env.db.get("accounts", C.email) ?? {});
      if (a.confirmed || a.token !== e.payload.token) return; // dead or used link
      if (e.at - a.issuedAt <= LINK_TTL) return confirmNow(C, step, env);
      return mintLink(C, a.name, step, env); // too late: a new link
    }
    case "customer.closeAccount":
      C.closing = true;
      return;
    case "order.over":
      return; // the loop looks again
  }
}

async function register(C, e, step, env) {
  const name = e.payload.name;
  const a = await step.do("acct", () => env.db.get("accounts", C.email) ?? {});
  if (a.confirmed) {
    await step.do("mail", () =>
      env.call(
        "mail.send",
        { to: C.email, kind: "already-registered", basket: null, data: {} },
        `already-registered:${C.email}:${C.gen}`
      )
    );
    return;
  }
  // the same registration reported again while its link is still good: no new link
  if (a.token && a.name === name && e.at - a.issuedAt < LINK_TTL) return;
  return mintLink(C, name, step, env);
}

async function mintLink(C, name, step, env) {
  const m = await step.do("link", () => {
    const a = env.db.get("accounts", C.email) ?? {};
    const n = (a.links ?? 0) + 1;
    const token = `tok-${C.gen}-${n}-${C.email}`;
    env.db.put("tokens", token, { email: C.email, gen: C.gen });
    env.db.put("accounts", C.email, {
      ...a,
      gen: C.gen,
      name,
      links: n,
      token,
      issuedAt: env.now(),
      confirmed: false,
    });
    return { token, n };
  });
  await step.do("mail", () =>
    env.call(
      "mail.send",
      { to: C.email, kind: "confirm-address", basket: null, data: { token: m.token } },
      `confirm:${C.email}:${C.gen}:${m.n}`
    )
  );
}

async function confirmNow(C, step, env) {
  await step.do("confirm", async () => {
    const a = env.db.get("accounts", C.email) ?? {};
    env.db.put("accounts", C.email, { ...a, gen: C.gen, confirmed: true, token: null });
    await env.emit("address.confirmed", { email: C.email }, `confirmed:${C.email}:${C.gen}`);
  });
}

async function closeAccount(C, step, env) {
  await step.do("erase", () => env.call("accounts.erase", { email: C.email }, `erase:${C.email}:${C.gen}`));
  await step.do("mail", () =>
    env.call(
      "mail.send",
      { to: C.email, kind: "account-closed", basket: null, data: {} },
      `account-closed:${C.email}:${C.gen}`
    )
  );
  await step.do("reset", () => env.db.put("accounts", C.email, { gen: C.gen + 1 }));
}
