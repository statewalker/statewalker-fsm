// How Halm & Weir sells a lamp (see source.md).
//
// Two scripts:
//   basket   one per basket: the wish to order, goods, money, parcel, return.
//   account  one per mail address: confirmation links and closing the account.
// An order needs no confirmed address until the courier is to be booked.
//
// Shared tables:
//   accounts  email  -> { gen, confirmed, closed, token }   (a closed one stays as a bare marker)
//   owners    basket -> { email }                           (the first one who had it in hand)
//   links     token  -> { email, gen, by, sentAt }
//   orders    basket -> { email, gen, status, awaiting, deliveredAt } (baskets that are being, or were, ordered)
//   gone      basket                                        (thrown away)
//   payments  payment -> { basket }     parcels  parcel -> { basket }
//   strays    notices that came before we knew what they were about
//   presses   signed-in presses of "Order" on a basket not ordered before

const DAY = 864e5;
const KEEP_BASKET = 3 * DAY;
const LINK_GOOD = DAY;
const PAY_WITHIN = 4 * DAY;
const CONFIRM_WITHIN = 3 * DAY;   // from the money to the confirmed address
const RETURN_WITHIN = 14 * DAY;
const MAX_REQUESTS = 3;

// ---------------------------------------------------------------- routing

// Who somebody is, and whose basket is whose, is noted here: in the order in
// which things are reported, whatever the scripts are busy with.
function claim(db, basket, email) {
  if (basket && !db.get("owners", basket)) db.put("owners", basket, { email });
}

/** The website vouches for a signed-in person. False if that account is closed (an old report). */
function signedIn(db, email, basket) {
  const acc = db.get("accounts", email);
  if (acc?.closed) return false;
  if (!acc?.confirmed) db.put("accounts", email, { gen: 1, ...acc, confirmed: true, closed: false });
  claim(db, basket, email);
  return true;
}

export function route(event, { db }) {
  const p = event.payload;
  const basket = (id, start = false) => ({ script: "basket", id, start });
  const account = (email) => ({ script: "account", id: email, start: true });

  switch (event.type) {
    case "basket.changed":
      return [basket(p.basket, true)];
    case "basket.order": {
      if (!p.email || !signedIn(db, p.email, p.basket)) return [basket(p.basket, true)];
      if (!db.get("presses", event.id) && !db.get("orders", p.basket) && !db.get("gone", p.basket))
        db.put("presses", event.id, {});
      return [account(p.email), basket(p.basket, true)];
    }
    case "customer.registered": {
      let acc = db.get("accounts", p.email);
      if (!acc || acc.closed) {
        acc = { gen: (acc?.gen ?? 0) + 1, confirmed: false, closed: false };
        db.put("accounts", p.email, acc);
      }
      if (!acc.confirmed) claim(db, p.basket, p.email);
      return [account(p.email)];
    }
    case "customer.linkClicked": {
      const link = db.get("links", p.token);
      const acc = link && db.get("accounts", link.email);
      if (!acc || acc.closed || acc.gen !== link.gen) return [];
      if (!acc.confirmed && acc.token === p.token && event.at - link.sentAt <= LINK_GOOD)
        db.put("accounts", link.email, { ...acc, confirmed: true });
      return [account(link.email)];
    }
    case "customer.signedIn":
      return signedIn(db, p.email, p.basket) ? [account(p.email)] : [];
    case "customer.closeAccount":
      return signedIn(db, p.email, null) ? [account(p.email)] : [];
    case "payment.notice": {
      const known = db.get("payments", p.payment);
      if (known) return [basket(known.basket)];
      // When we first heard it counts for the time to confirm the address.
      const stray = `payment:${p.payment}:${p.says}`;
      db.put("strays", stray, { ref: p.payment, type: event.type, payload: p, at: db.get("strays", stray)?.at ?? event.at });
      return [];
    }
    case "courier.notice": {
      const known = db.get("parcels", p.parcel);
      if (known) return [basket(known.basket)];
      db.put("strays", `parcel:${p.parcel}:${p.says}`, { ref: p.parcel, type: event.type, payload: p });
      return [];
    }
    case "account.check":
      return [account(p.email)];
    case "customer.cancelled":
    case "warehouse.returned":
    case "basket.ready":
      return [basket(p.basket)];
    default:
      return [];
  }
}

// ---------------------------------------------------------------- outages

// The host gives a step up after ten tries, an hour or two. A run that ended there
// would leave money and goods behind for good: rest, and do the step again.
const persistent = (step) => ({
  ...step,
  async do(name, fn) {
    for (;;) {
      try {
        return await step.do(name, fn);
      } catch {
        await step.sleep(`${name}-outage`, "1 hour");
      }
    }
  },
});

// ---------------------------------------------------------------- account

const BLOCKING = (o, now) =>
  o.status === "paying" || o.status === "shipping" || (o.status === "delivered" && now < o.deliveredAt + RETURN_WITHIN);

async function account(first, step, env) {
  const { db } = env;
  const email = first.payload.email ?? (await step.do("who", () => db.get("links", first.payload.token).email));
  let closing = false;
  let next = first; // the event that began the run is not in its inbox

  const mail = (kind, data, key) => env.call("mail.send", { to: email, kind, basket: null, data }, key);

  const sendLink = (event) =>
    step.do("link", async () => {
      let link = db.find("links", (l) => l.by === event.id && l.email === email)[0];
      if (!link) {
        const token = crypto.randomUUID();
        db.put("links", token, { email, gen: db.get("accounts", email).gen, by: event.id, sentAt: env.now() });
        link = { id: token };
      }
      db.put("accounts", email, { ...db.get("accounts", email), token: link.id });
      await mail("confirm-address", { token: link.id }, `confirm:${link.id}`);
    });

  // Orders that waited to know this person, or for the address to be confirmed, go on.
  // Runs that are going on replay their steps by name and number: a new place to
  // wake from needs a name of its own.
  const wakeBaskets = (event, name = "wake") =>
    step.do(name, async () => {
      const acc = db.get("accounts", email);
      if (!acc || acc.closed) return;
      for (const o of db.find("owners", (o) => o.email === email)) {
        const order = db.get("orders", o.id);
        if ((!order || order.awaiting) && !db.get("gone", o.id))
          await env.emit("basket.ready", { basket: o.id }, `ready:${event.id}:${o.id}`);
      }
    });

  for (;;) {
    let until;
    if (closing) {
      const state = await step.do("may-close", () => {
        const now = env.now();
        const open = db.find("orders", (o) => o.email === email && BLOCKING(o, now));
        const ends = open.filter((o) => o.status === "delivered").map((o) => o.deliveredAt + RETURN_WITHIN);
        return { free: open.length === 0, next: ends.length ? Math.min(...ends) : null };
      });
      if (state.free) {
        await step.do("close", async () => {
          const acc = db.get("accounts", email);
          db.put("accounts", email, { gen: acc.gen, confirmed: false, closed: true });
          for (const o of db.find("owners", (o) => o.email === email))
            if (!db.get("orders", o.id)) db.delete("owners", o.id);
          for (const l of db.find("links", (l) => l.email === email)) db.delete("links", l.id);
          await env.call("accounts.erase", { email }, `erase:${email}:${acc.gen}`);
          await mail("account-closed", {}, `closed:${email}:${acc.gen}`);
        });
        closing = false;
      } else until = state.next ?? undefined;
    }

    const event = next ?? await step.waitForEvent("next", {
      type: ["customer.registered", "customer.linkClicked", "customer.signedIn", "basket.order",
        "customer.closeAccount", "account.check"],
      until,
    });
    next = null;
    if (!event) continue;

    switch (event.type) {
      case "customer.registered": {
        const acc = await step.do("account", () => db.get("accounts", email));
        if (acc.closed) break;
        if (!acc.confirmed) await sendLink(event);
        else
          await step.do("already", async () => {
            // Once a day at most: a registration reported twice is no reason to write twice.
            const last = acc.told;
            if (last && last.by !== event.id && event.at - last.at < DAY) return;
            db.put("accounts", email, { ...db.get("accounts", email), told: { by: event.id, at: event.at } });
            await mail("already-registered", {}, `already:${email}:${event.id}`);
          });
        await wakeBaskets(event, "wake-registered");
        break;
      }
      case "customer.linkClicked": {
        const expired = await step.do("clicked", () => {
          const acc = db.get("accounts", email);
          const link = db.get("links", event.payload.token);
          return !!link && !acc.closed && !acc.confirmed && acc.token === event.payload.token &&
            event.at - link.sentAt > LINK_GOOD;
        });
        if (expired) await sendLink(event);
        else await wakeBaskets(event);
        break;
      }
      case "customer.signedIn":
        await wakeBaskets(event);
        break;
      case "basket.order":
        // "Order" on another basket: they have changed their mind about leaving.
        if (await step.do("press", () => !!db.get("presses", event.id))) closing = false;
        await wakeBaskets(event);
        break;
      case "customer.closeAccount":
        closing = await step.do("asked", () => !db.get("accounts", email).closed);
        // Only a signed-in person can ask: this may be how we learn that the address is confirmed.
        await wakeBaskets(event, "wake-closing");
        break;
    }
  }
}

// ---------------------------------------------------------------- basket

const contents = (items) =>
  (items ?? []).filter((i) => i.qty > 0).map(({ sku, qty, price }) => ({ sku, qty, price }))
    .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
const goods = (items) => items.map(({ sku, qty }) => ({ sku, qty }));
const sum = (items) => Math.round(items.reduce((s, i) => s + i.qty * i.price, 0) * 100) / 100;

async function basket(first, step, env) {
  const { db } = env;
  const id = first.payload.basket;

  let email;          // whose order it is
  let hold = null;    // goods held for us
  let amount = 0;
  let items = [];
  let checks = 0;

  const call = (name, op, input, key) => step.do(name, () => env.call(op, input, key));

  // No mail about an order of an account that was closed: "account-closed" was the last one.
  const erased = () => {
    const order = db.get("orders", id);
    const acc = db.get("accounts", email);
    return !!acc?.closed || (!!order && acc?.gen !== order.gen);
  };
  const mail = (kind, key, data = {}) =>
    step.do("mail", async () => {
      if (!erased()) await env.call("mail.send", { to: email, kind, basket: id, data }, key);
    });

  const setStatus = (status, more = {}) => {
    const n = ++checks;
    return step.do("status", async () => {
      db.put("orders", id, { ...db.get("orders", id), ...more, status });
      if (status !== "paying") await env.emit("account.check", { email }, `check:${id}:${n}`);
    });
  };

  // ---- 1. in the basket: until the goods are held, or the basket is thrown away

  let wish = false;
  let version = 0;
  let attempts = 0;
  let expires = first.at + KEEP_BASKET;
  let event = first;

  while (!hold) {
    if (event.type === "basket.changed") {
      const next = contents(event.payload.items);
      // The same contents again is a repeated report, not a change.
      if (version === 0 || JSON.stringify(next) !== JSON.stringify(items)) {
        items = next;
        version++;
        expires = event.at + KEEP_BASKET;
      }
    } else if (event.type === "basket.order") {
      wish = true;
      expires = event.at + KEEP_BASKET;
    } else if (event.type === "customer.cancelled") wish = false;

    if (wish && items.length) {
      const n = attempts + 1;
      const who = await step.do("whose", () => {
        const owner = db.get("owners", id)?.email;
        const acc = owner && db.get("accounts", owner);
        if (!acc || acc.closed) return null;
        db.put("orders", id, { email: owner, gen: acc.gen, status: "paying" });
        return owner;
      });
      if (who) {
        attempts = n;
        email = who;
        const held = await call("hold", "warehouse.hold", { basket: id, items: goods(items) }, `hold:${id}:${n}`);
        if (held.ok) {
          hold = held.hold;
          amount = sum(items);
          break;
        }
        wish = false;
        const c = ++checks;
        await step.do("not-held", async () => {
          db.delete("orders", id);
          await env.emit("account.check", { email }, `check:${id}:${c}`);
        });
        const missing = [...held.missing].sort();
        await mail("goods-short", `short:${id}:${version}:${missing}`, { missing: held.missing });
      }
    }

    event = await step.waitForEvent("basket", {
      type: ["basket.changed", "basket.order", "customer.cancelled", "basket.ready"],
      until: expires,
    });
    if (!event || event.at >= expires) {
      await step.do("throw-away", () => db.put("gone", id, {}));
      return;
    }
  }

  // ---- 2. money, parcel, return. The basket is closed now.

  let phase = "paying";         // paying | ordered | dropped | cancelled
  const requests = [];          // { payment, rejected, confirmed }
  let paid = null;              // the payment the order was made with
  let moneyWasSeen = false;     // any confirmation, ever
  let parcel = null;
  let collected = false, deliveredAt = null, undeliverable = false, returned = false;
  let courierHasIt = false;
  let refunded = false;         // the money of the order has gone back
  let orderNo;                  // in the order book
  let bookBy;                   // paid, address not confirmed: until when we wait for it

  const refund = (payment) =>
    call("refund", "payments.refund", { payment, amount }, `refund:${payment}`);
  const moneyBack = async (payment) => {
    await refund(payment);
    await mail("money-back", `money-back:${payment}`);
  };
  const free = () => call("free", "warehouse.free", { hold }, `free:${hold}`);
  const confirm = (r) => {
    r.confirmed = true;
    moneyWasSeen = true;
  };
  const openRequest = () => requests.find((r) => !r.rejected && !r.confirmed);
  /** Stops a request. False if the money turns out to be there already. */
  const stop = async (r) => {
    const answer = await call("stop", "payments.stop", { payment: r.payment }, `stop:${r.payment}`);
    return answer.ok || answer.code !== "already-confirmed";
  };

  const request = async () => {
    const n = requests.length + 1;
    const answer = await call("request", "payments.request", { basket: id, amount }, `pay:${id}:${n}`);
    requests.push({ payment: answer.payment });
    await step.do("note-payment", async () => {
      db.put("payments", answer.payment, { basket: id });
      for (const s of db.find("strays", (s) => s.ref === answer.payment))
        await env.emit(s.type, { ...s.payload, heard: s.at }, `stray:${s.id}`);
    });
  };

  const book = async () => {
    bookBy = undefined;
    const booked = await call("book", "courier.book", { basket: id, order: orderNo }, `book:${id}`);
    parcel = booked.parcel;
    await step.do("note-parcel", async () => {
      db.put("parcels", parcel, { basket: id });
      for (const s of db.find("strays", (s) => s.ref === parcel))
        await env.emit(s.type, s.payload, `stray:${s.id}`);
    });
    await setStatus("shipping", { awaiting: false });
  };

  /** While we wait for the address: book if it is confirmed, call off if the time is over. */
  const lookAtAddress = async () => {
    const what = await step.do("address-yet", () => {
      if (db.get("accounts", email)?.confirmed) return "book";
      return env.now() >= bookBy ? "call-off" : "wait";
    });
    if (what === "book") await book();
    else if (what === "call-off") await callOff();
  };

  /** `heard`: when we were told of the money; not given if we have only just found out. */
  const order = async (r, heard) => {
    phase = "ordered";
    paid = r.payment;
    const written = await call("write", "orders.write", { basket: id, email, amount, payment: paid }, `order:${id}`);
    await mail("order-confirmed", `confirmed:${id}`);
    orderNo = written.order;
    // Runs that booked before this rule also come through here when they replay: for
    // them the answer must be "do not wait", even if their account has been closed since.
    const until = await step.do("address", () => {
      const row = db.get("orders", id);
      const acc = db.get("accounts", email);
      if (!acc || acc.closed || acc.gen !== row.gen || acc.confirmed) return null;
      db.put("orders", id, { ...row, awaiting: true });
      return (heard ?? env.now()) + CONFIRM_WITHIN;
    });
    if (until === null) await book();
    else bookBy = until;
    const other = openRequest();
    if (other && !(await stop(other))) {
      confirm(other);
      await moneyBack(other.payment);
    }
  };

  const drop = async () => {
    const open = openRequest();
    if (open && !(await stop(open))) {
      confirm(open);
      return order(open);
    }
    phase = "dropped";
    await free();
    await mail("order-dropped", `dropped:${id}`);
    await setStatus("over");
  };

  const cancelledMail = async () => {
    phase = "cancelled";
    await free();
    await mail("cancelled", `cancelled:${id}`);
    await setStatus("over");
  };

  // The money is here and no courier is coming: all of it goes back.
  const callOff = async () => {
    bookBy = undefined;
    await refund(paid);
    refunded = true;
    return cancelledMail();
  };

  const cancel = async () => {
    if (phase === "paying") {
      const open = openRequest();
      if (open && !(await stop(open))) {
        confirm(open);
        await refund(open.payment);
      }
      return cancelledMail();
    }
    if (phase !== "ordered") return;
    if (bookBy !== undefined) return callOff();
    if (!courierHasIt && !collected && !deliveredAt && !undeliverable && !returned) {
      const answer = await call("recall", "courier.recall", { parcel }, `recall:${parcel}`);
      if (answer.ok) {
        return callOff();
      }
      courierHasIt = true;
    }
    await mail("too-late", `too-late:${id}`);
  };

  const confirmed = async (r, heard) => {
    if (r.confirmed) return;
    const paidBefore = moneyWasSeen;
    confirm(r);
    if (paidBefore) return moneyBack(r.payment);
    if (phase === "paying") return order(r, heard);
    if (phase !== "dropped") return moneyBack(r.payment);
    // Money after we gave up: ask the warehouse again.
    const still = await step.do("still-here", () => {
      if (erased()) return false;
      db.put("orders", id, { ...db.get("orders", id), status: "paying" });
      return true;
    });
    if (still) {
      const held = await call("rehold", "warehouse.hold", { basket: id, items: goods(items) }, `rehold:${id}`);
      if (held.ok) {
        hold = held.hold;
        return order(r, heard);
      }
      await setStatus("over");
    }
    await moneyBack(r.payment);
  };

  const rejected = async (r) => {
    if (r.confirmed || r.rejected) return;
    r.rejected = true;
    if (phase !== "paying") return;
    if (requests.length >= MAX_REQUESTS) return drop();
    await mail("payment-rejected", `rejected:${r.payment}`);
    await request();
  };

  const courier = async (says, at) => {
    if (phase !== "ordered") return;
    if (says === "collected") {
      if (collected || deliveredAt || undeliverable || returned) return;
      collected = true;
      await mail("on-its-way", `on-its-way:${id}`);
    } else if (says === "delivered") {
      if (deliveredAt || undeliverable) return;
      deliveredAt = at;
      if (!returned) await setStatus("delivered", { deliveredAt: at });
    } else if (says === "undeliverable") {
      if (deliveredAt || undeliverable) return;
      undeliverable = true;
      if (!refunded) {
        refunded = true;
        await moneyBack(paid);
        await setStatus("over");
      }
    }
  };

  const cameBack = async (at) => {
    if (phase !== "ordered") return;
    returned = true;
    if (refunded) return;
    if (deliveredAt !== null && at > deliveredAt + RETURN_WITHIN) return mail("return-refused", `return-refused:${id}`);
    refunded = true;
    await moneyBack(paid);
    await setStatus("over");
  };

  const firstAsked = await step.do("first-asked", () => env.now());
  const deadline = firstAsked + PAY_WITHIN;
  await request();

  // The run stays: money can come at any time.
  for (;;) {
    event = await step.waitForEvent("order", {
      type: ["payment.notice", "courier.notice", "warehouse.returned", "customer.cancelled",
        "basket.changed", "basket.order", "basket.ready"],
      until: phase === "paying" ? deadline : bookBy,
    });
    const says = event?.payload.says;
    if (phase === "paying") {
      const money = event?.type === "payment.notice" && says === "confirmed";
      if (!event || (event.at >= deadline && !money)) await drop();
    }
    if (bookBy !== undefined && (!event || event.type === "basket.ready" || event.at >= bookBy)) await lookAtAddress();
    if (!event) continue;

    if (event.type === "payment.notice") {
      const r = requests.find((r) => r.payment === event.payload.payment);
      if (r && says === "confirmed") await confirmed(r, event.payload.heard ?? event.at);
      if (r && says === "rejected") await rejected(r);
    } else if (event.type === "courier.notice") {
      if (event.payload.parcel === parcel) await courier(says, event.at);
    } else if (event.type === "warehouse.returned") await cameBack(event.at);
    else if (event.type === "customer.cancelled") await cancel();
  }
}

export const scripts = {
  basket: (event, step, env) => basket(event, persistent(step), env),
  account: (event, step, env) => account(event, persistent(step), env),
};
