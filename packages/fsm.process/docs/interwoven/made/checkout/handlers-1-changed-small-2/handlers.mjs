// How we sell a lamp (source.md).
//
// Every event is handled in two parts:
//  1. decide: read rows, change them, and put the calls to be made in a queue. All of it is
//     written at once (through a journal), so a stop never leaves it half done.
//  2. pump: make the queued calls, one by one; each answer is decided on in the same way.
//     A call that throws stays at the head of its queue and is made again with the same key.
// There is one queue per person ("lane"), so their acts and mails happen in order, and a
// failing call for one person does not hold up the others. A job picks up what is left over.

const DAY = 864e5;
const BASKET_LIFE = 3 * DAY;
const LINK_LIFE = DAY;
const PAY_LIMIT = 4 * DAY;
const RETURN_TIME = 14 * DAY;
const ADDRESS_WAIT = 3 * DAY; // after the money, for the address to be confirmed before the courier
const REQUESTS = 3;

// ---------- all-or-nothing writes ----------

function apply(journal, { db, later }) {
  for (const [table, id, row] of journal.rows) db.put(table, id, row);
  for (const [table, id] of journal.gone) db.delete(table, id);
  for (const t of journal.timers) later(t.id, t.at, t.type, t.payload);
}

function recover(ctx) {
  const journal = ctx.db.get("journal", "open");
  if (!journal) return;
  apply(journal, ctx);
  ctx.db.delete("journal", "open");
}

function transaction(ctx, decide) {
  const rows = new Map();
  const timers = [];
  const t = {
    now: ctx.now(),
    lanes: new Set(),
    get(table, id) {
      const key = JSON.stringify([table, String(id)]);
      if (!rows.has(key)) {
        const row = ctx.db.get(table, id) ?? null;
        rows.set(key, { table, id: String(id), row, before: JSON.stringify(row) });
      }
      return rows.get(key).row;
    },
    set(table, id, row) {
      t.get(table, id);
      rows.get(JSON.stringify([table, String(id)])).row = row;
      return row;
    },
    timer: (id, at, type, payload) => timers.push({ id, at, type, payload }),
  };
  const result = decide(t);
  const journal = { rows: [], gone: [], timers };
  for (const { table, id, row, before } of rows.values()) {
    if (JSON.stringify(row) === before) continue;
    if (row === null) journal.gone.push([table, id]);
    else journal.rows.push([table, id, row]);
  }
  ctx.db.put("journal", "open", journal);
  recover(ctx);
  return result;
}

// ---------- rows ----------

function queue(t, email, task) {
  const lane = t.get("lane", email) ?? t.set("lane", email, { q: [] });
  lane.q.push(task);
  t.lanes.add(email);
}

/** The basket, thrown away if its three days are over. */
function basket(t, id) {
  const b =
    t.get("basket", id) ??
    t.set("basket", id, {
      id: String(id), stage: "open", items: null, touched: null, owner: null, gen: 0,
      wish: false, presses: 0, holds: 0, requests: [],
    });
  if (b.stage === "open" && b.touched !== null && t.now - b.touched >= BASKET_LIFE) {
    b.stage = "gone";
    b.wish = false;
  }
  return b;
}

const account = (t, email) => t.get("account", email);
const newAccount = (t, email, old, status) =>
  t.set("account", email, {
    status, gen: (old?.gen ?? 0) + 1, erasedBefore: !!old, baskets: [], closing: false,
  });

/** Somebody is signed in: their address is confirmed. Null if this is stale news of a closed account. */
function signedIn(t, email) {
  const a = account(t, email);
  if (!a) return newAccount(t, email, null, "confirmed");
  if (a.status === "erased") return null;
  // after a closed account, a new one is confirmed by its link only
  if (a.status === "unconfirmed" && !a.erasedBefore) {
    a.status = "confirmed";
    addressConfirmed(t, a);
  }
  return a;
}

/** The address is confirmed now: the courier is booked for the orders that waited for it. */
function addressConfirmed(t, a) {
  for (const id of a.baskets) {
    const b = basket(t, id);
    if (b.bookWait && b.stage === "paid" && !b.refunded) {
      b.bookWait = false;
      bookCourier(t, b);
    }
  }
}

/** The first who has a basket in hand owns it. */
function claim(t, b, email) {
  const a = account(t, email);
  if (!a || a.status === "erased" || b.stage !== "open" || b.owner) return;
  b.owner = email;
  b.gen = a.gen;
  a.baskets.push(b.id);
}

/** May we still write to the person about this basket? Not after their account is closed. */
function reachable(t, b) {
  const a = account(t, b.owner);
  return !!a && a.status !== "erased" && a.gen === b.gen;
}

// ---------- queued acts ----------

function mail(t, b, kind, key, data = {}) {
  if (!reachable(t, b)) return;
  queue(t, b.owner, { do: "mail", key, input: { to: b.owner, kind, basket: b.id, data } });
}

function free(t, b) {
  if (!b.hold || b.freed) return;
  b.freed = true;
  queue(t, b.owner, { do: "free", hold: b.hold });
}

function refund(t, b, request) {
  if (request.refunded) return false;
  request.refunded = true;
  queue(t, b.owner, { do: "refund", payment: request.payment, amount: request.amount });
  return true;
}

function moneyBack(t, b, request) {
  if (refund(t, b, request)) mail(t, b, "money-back", `mail:money-back:${request.payment}`);
}

const paidRequest = (b) => b.requests.find((r) => r.payment === b.paidBy);

/** The order is cancelled after we got the money: it goes back. */
function cancelPaid(t, b) {
  b.stage = "cancelled";
  b.cancelAsked = false;
  b.bookWait = false;
  refund(t, b, paidRequest(b));
  free(t, b);
  mail(t, b, "cancelled", `mail:cancelled:${b.id}`);
}

// ---------- the order ----------

const signature = (items) =>
  JSON.stringify((items ?? []).map((i) => [i.sku, i.qty, i.price]).sort());

const sum = (items) => Math.round(items.reduce((s, i) => s + i.qty * i.price, 0) * 100) / 100;

function hold(t, b) {
  b.holds += 1;
  b.hold = null;
  b.freed = false;
  queue(t, b.owner, {
    do: "hold", basket: b.id, n: b.holds,
    items: b.items.map(({ sku, qty }) => ({ sku, qty })),
  });
}

/** Lets a pressed "Order" go on as soon as it can. */
function goOn(t, b) {
  if (b.stage !== "open" || !b.wish || !b.items?.length || !b.owner) return;
  if (!reachable(t, b)) return; // pay first: the address need not be confirmed
  b.stage = "holding";
  b.cancelAsked = false;
  b.ordered = b.items;
  b.pressesAtHold = b.presses;
  hold(t, b);
}

function requestMoney(t, b) {
  const n = b.requests.length + 1;
  b.requests.push({ n, payment: null, amount: sum(b.ordered), status: "asking" });
  queue(t, b.owner, { do: "request", basket: b.id, n });
  if (n === 1) {
    b.deadline = t.now + PAY_LIMIT;
    t.timer(`deadline:${b.id}`, b.deadline, "own.deadline", { basket: b.id });
  }
}

const addressIsConfirmed = (t, b) => account(t, b.owner)?.status === "confirmed";

function bookCourier(t, b) {
  b.booking = true;
  queue(t, b.owner, { do: "book", basket: b.id });
}

function sell(t, b) {
  if (!addressIsConfirmed(t, b) && t.now >= b.moneyAt + ADDRESS_WAIT) {
    // the address is still not confirmed three days after the money: no order is written
    return cancelPaid(t, b);
  }
  b.stage = "paid";
  queue(t, b.owner, { do: "write", basket: b.id });
  mail(t, b, "order-confirmed", `mail:order-confirmed:${b.id}`);
  if (addressIsConfirmed(t, b)) bookCourier(t, b);
  else {
    // no parcel leaves for an unconfirmed address: the courier is booked once it is confirmed
    b.bookWait = true;
    t.timer(`address:${b.id}`, b.moneyAt + ADDRESS_WAIT, "own.addressTimeOver", { basket: b.id });
  }
}

/** The end without money: given up, or cancelled. */
function end(t, b) {
  b.stage = b.end === "cancel" ? "cancelled" : "dropped";
  free(t, b);
  if (b.stage === "cancelled") mail(t, b, "cancelled", `mail:cancelled:${b.id}`);
  else mail(t, b, "order-dropped", `mail:order-dropped:${b.id}`);
}

/** We have the money of this request. True whatever was said about it before or after. */
function confirmed(t, b, request) {
  if (request.status === "confirmed") return;
  request.status = "confirmed";
  if (b.paidBy) return moneyBack(t, b, request); // paid twice
  b.paidBy = request.payment;
  b.moneyAt = t.now;

  if (b.stage === "paying" || b.stage === "stopping") {
    for (const r of b.requests)
      if (r !== request && (r.status === "open" || r.status === "asking"))
        queue(t, b.owner, { do: "stop", basket: b.id, n: r.n, spare: true });
    if (b.stage === "stopping" && b.end === "cancel") cancelPaid(t, b);
    else sell(t, b);
  } else if (b.stage === "cancelled") {
    moneyBack(t, b, request);
  } else if (b.stage === "dropped") {
    if (!reachable(t, b)) return void refund(t, b, request); // they have left us
    b.stage = "reviving";
    b.cancelAsked = false;
    hold(t, b);
  }
}

function rejected(t, b, request) {
  if (request.status !== "open") return;
  request.status = "rejected";
  if (b.stage !== "paying") return;
  if (b.requests.length >= REQUESTS) {
    b.end = "drop";
    return end(t, b);
  }
  mail(t, b, "payment-rejected", `mail:payment-rejected:${request.payment}`);
  requestMoney(t, b);
}

function paymentNotice(t, id, says) {
  const known = t.get("payment", id);
  if (!known) {
    // the notice is faster than the answer to our request
    const early = t.get("early", `pay ${id}`) ?? t.set("early", `pay ${id}`, { says: [] });
    early.says.push(says);
    return;
  }
  const b = basket(t, known.basket);
  const request = b.requests[known.n - 1];
  if (says === "confirmed") confirmed(t, b, request);
  else if (says === "rejected") rejected(t, b, request);
}

function deadline(t, b) {
  if (b.stage !== "paying" || t.now < b.deadline) return;
  b.stage = "stopping";
  b.end = "drop";
  queue(t, b.owner, { do: "stop", basket: b.id, n: b.requests.length });
}

function cancel(t, b) {
  if (b.stage === "open") {
    // a cancel before we ever heard of "Order": the press is still on its way
    if (b.presses === 0) b.pressCancelled = true;
    b.wish = false;
  } else if (b.stage === "holding" || b.stage === "reviving") {
    b.cancelAsked = true;
  } else if (b.stage === "paying") {
    b.stage = "stopping";
    b.end = "cancel";
    queue(t, b.owner, { do: "stop", basket: b.id, n: b.requests.length });
  } else if (b.stage === "stopping") {
    b.end = "cancel";
  } else if (b.stage === "paid" && !b.refunded && !b.cancelAsked) {
    if (b.collected) mail(t, b, "too-late", `mail:too-late:${b.id}`);
    else if (!b.parcel && !b.booking) cancelPaid(t, b); // no courier booked yet: nothing to call back
    else {
      b.cancelAsked = true;
      queue(t, b.owner, { do: "recall", basket: b.id });
    }
  }
}

// ---------- the parcel ----------

/** Money back for a parcel that did not stay with the customer. */
function cameBack(t, b) {
  b.refunded = true;
  free(t, b);
  moneyBack(t, b, paidRequest(b));
}

function courierNotice(t, parcel, says) {
  const known = t.get("parcel", parcel);
  if (!known) {
    const early = t.get("early", `parcel ${parcel}`) ?? t.set("early", `parcel ${parcel}`, { says: [] });
    early.says.push(says);
    return;
  }
  const b = basket(t, known.basket);
  if (b.stage !== "paid") return;
  if (says === "collected") {
    if (b.collected) return;
    b.collected = true;
    mail(t, b, "on-its-way", `mail:on-its-way:${b.id}`);
  } else if (says === "delivered") {
    if (b.deliveredAt !== undefined || b.undeliverable) return;
    b.collected = true;
    b.deliveredAt = t.now;
    t.timer(`return:${b.id}`, t.now + RETURN_TIME, "own.returnTimeOver", { basket: b.id });
  } else if (says === "undeliverable") {
    if (b.deliveredAt !== undefined || b.undeliverable) return;
    b.collected = true;
    b.undeliverable = true;
    if (!b.refunded) cameBack(t, b);
  }
}

function returned(t, b) {
  if (b.stage !== "paid" || b.refunded || b.returnRefused) return;
  b.collected = true;
  if (b.deliveredAt === undefined || t.now - b.deliveredAt <= RETURN_TIME) return cameBack(t, b);
  b.returnRefused = true;
  free(t, b);
  mail(t, b, "return-refused", `mail:return-refused:${b.id}`);
}

// ---------- accounts ----------

function stillOpen(t, b) {
  if (["holding", "paying", "stopping", "reviving"].includes(b.stage)) return true;
  if (b.stage !== "paid") return false;
  if (b.cancelAsked) return true;
  if (b.refunded) return false;
  return b.deliveredAt === undefined || t.now < b.deliveredAt + RETURN_TIME;
}

/** Closes an account that waits to be closed, as soon as nothing is open. */
function closeIfDue(t, email) {
  const a = account(t, email);
  if (!a || !a.closing || a.status !== "confirmed") return;
  const baskets = a.baskets.map((id) => basket(t, id));
  if (baskets.some((b) => stillOpen(t, b))) return;
  for (const b of baskets)
    if (b.stage === "open") Object.assign(b, { stage: "gone", wish: false });
  if (a.token) t.set("token", a.token, null);
  t.set("account", email, { status: "erased", gen: a.gen, baskets: [], closing: false });
  queue(t, email, { do: "erase", gen: a.gen });
  queue(t, email, {
    do: "mail", key: `mail:account-closed:${email}:${a.gen}`,
    input: { to: email, kind: "account-closed", basket: null, data: {} },
  });
}

function newLink(t, email, a) {
  const token = globalThis.crypto.randomUUID();
  a.token = token;
  a.tokenAt = t.now;
  t.set("token", token, { email });
  queue(t, email, {
    do: "mail", key: `mail:confirm:${token}`,
    input: { to: email, kind: "confirm-address", basket: null, data: { token } },
  });
}

// ---------- making the calls ----------

/** Makes the call of a task; gives back what to decide once it is answered. */
async function perform(ctx, email, task) {
  const { call, db } = ctx;
  const row = () => db.get("basket", task.basket);
  switch (task.do) {
    case "mail":
      await call("mail.send", task.input, task.key);
      return () => {};

    case "erase":
      await call("accounts.erase", { email }, `erase:${email}:${task.gen}`);
      return () => {};

    case "free":
      await call("warehouse.free", { hold: task.hold }, `free:${task.hold}`);
      return () => {};

    case "hold": {
      const answer = await call(
        "warehouse.hold", { basket: task.basket, items: task.items }, `hold:${task.basket}:${task.n}`);
      return (t) => held(t, basket(t, task.basket), answer);
    }

    case "request": {
      const amount = row().requests[task.n - 1].amount;
      const answer = await call(
        "payments.request", { basket: task.basket, amount }, `request:${task.basket}:${task.n}`);
      if (!answer.ok) throw new Error(`payments.request refused: ${answer.code}`);
      return (t) => {
        const b = basket(t, task.basket);
        const request = b.requests[task.n - 1];
        request.payment = answer.payment;
        if (request.status === "asking") request.status = "open";
        t.set("payment", answer.payment, { basket: b.id, n: task.n });
        const early = t.get("early", `pay ${answer.payment}`);
        if (!early) return;
        t.set("early", `pay ${answer.payment}`, null);
        // confirmed is final, so it goes first
        for (const says of early.says.sort((x, y) => (y === "confirmed") - (x === "confirmed")))
          paymentNotice(t, answer.payment, says);
      };
    }

    case "stop": {
      const b = row();
      const request = b.requests[task.n - 1];
      // no longer wanted, unless it is the spare one next to the money we have
      if (!task.spare && b.stage !== "stopping") return () => {};
      let answer = null;
      if (request.status === "open")
        answer = await call("payments.stop", { payment: request.payment }, `stop:${request.payment}`);
      return (t) => {
        const b = basket(t, task.basket);
        const request = b.requests[task.n - 1];
        if (answer && !answer.ok && answer.code === "already-confirmed")
          return confirmed(t, b, request);
        if (request.status === "open") request.status = "stopped";
        if (b.stage === "stopping" && !task.spare) end(t, b);
      };
    }

    case "refund": {
      const key = `refund:${task.payment}${task.again ? `:${task.again}` : ""}`;
      const answer = await call("payments.refund", { payment: task.payment, amount: task.amount }, key);
      // money we know we have must go back: ask anew later, under a new key
      if (!answer.ok)
        return (t) => t.timer(`refund:${task.payment}`, t.now + DAY / 24, "own.refundAgain",
          { email, task: { ...task, again: (task.again ?? 0) + 1 } });
      return () => {};
    }

    case "write": {
      const b = row();
      const request = paidRequest(b);
      const answer = await call(
        "orders.write",
        { basket: b.id, email, amount: request.amount, payment: request.payment },
        `write:${b.id}`);
      if (!answer.ok) throw new Error(`orders.write refused: ${answer.code}`);
      return (t) => void (basket(t, task.basket).order = answer.order);
    }

    case "book": {
      const b = row();
      // the order has ended meanwhile: no parcel for it
      if (b.stage !== "paid" || b.refunded) return (t) => void (basket(t, task.basket).booking = false);
      const answer = await call("courier.book", { basket: b.id, order: b.order }, `book:${b.id}`);
      if (!answer.ok) throw new Error(`courier.book refused: ${answer.code}`);
      return (t) => {
        basket(t, task.basket).booking = false;
        basket(t, task.basket).parcel = answer.parcel;
        t.set("parcel", answer.parcel, { basket: task.basket });
        const early = t.get("early", `parcel ${answer.parcel}`);
        if (!early) return;
        t.set("early", `parcel ${answer.parcel}`, null);
        for (const says of early.says) courierNotice(t, answer.parcel, says);
      };
    }

    case "recall": {
      const b = row();
      if (!b.parcel) // no courier was booked: nothing to call back
        return (t) => {
          const b = basket(t, task.basket);
          b.cancelAsked = false;
          if (b.stage === "paid" && !b.refunded) cancelPaid(t, b);
        };
      const answer = await call("courier.recall", { parcel: b.parcel }, `recall:${b.id}`);
      return (t) => {
        const b = basket(t, task.basket);
        if (b.stage !== "paid") return;
        b.cancelAsked = false;
        if (b.refunded) return;
        if (answer.ok) cancelPaid(t, b);
        else mail(t, b, "too-late", `mail:too-late:${b.id}`);
      };
    }

    default:
      throw new Error(`unknown task ${task.do}`);
  }
}

/** The warehouse has answered. */
function held(t, b, answer) {
  const reviving = b.stage === "reviving";
  if (answer.ok) {
    b.hold = answer.hold;
    b.freed = false;
    if (reviving) return b.cancelAsked ? cancelPaid(t, b) : sell(t, b);
    if (b.cancelAsked) {
      b.end = "cancel";
      return end(t, b);
    }
    if (signature(b.items) !== signature(b.ordered)) {
      // changed while we were still asking: hold what is in the basket now
      free(t, b);
      b.stage = "open";
      return goOn(t, b);
    }
    b.stage = "paying";
    return requestMoney(t, b);
  }
  if (reviving) {
    if (b.cancelAsked) return cancelPaid(t, b);
    b.stage = "dropped";
    return moneyBack(t, b, paidRequest(b));
  }
  b.stage = "open";
  if (b.cancelAsked) {
    b.cancelAsked = false;
    b.wish = false;
    return;
  }
  // changed and pressed again while we were asking: try what is there now
  if (b.presses > b.pressesAtHold && signature(b.items) !== signature(b.ordered)) return goOn(t, b);
  b.wish = false;
  const missing = answer.missing ?? [];
  mail(t, b, "goods-short",
    `mail:goods-short:${b.id}:${signature(b.ordered)}:${JSON.stringify([...missing].sort())}`,
    { missing });
}

async function pump(ctx, email) {
  for (;;) {
    const task = ctx.db.get("lane", email)?.q[0];
    if (!task) return;
    const answered = await perform(ctx, email, task);
    transaction(ctx, (t) => {
      const lane = t.get("lane", email);
      lane.q.shift();
      answered(t);
      closeIfDue(t, email);
      if (lane.q.length === 0) t.set("lane", email, null);
    });
  }
}

// ---------- events ----------

/** An event from outside: decided once, however often it is delivered. */
const heard = (decide) => async (event, ctx) => {
  recover(ctx);
  let seen = ctx.db.get("seen", event.id);
  if (!seen) {
    transaction(ctx, (t) => {
      decide(t, event.payload);
      // whoever was touched may now be free to leave
      for (const email of [...t.lanes]) closeIfDue(t, email);
      seen = t.set("seen", event.id, { lanes: [...t.lanes] });
    });
  }
  for (const email of seen.lanes) await pump(ctx, email);
};

/** An event of our own: deciding it again changes nothing. */
const own = (decide) => async (event, ctx) => {
  recover(ctx);
  const lanes = transaction(ctx, (t) => {
    decide(t, event.payload);
    for (const email of [...t.lanes]) closeIfDue(t, email);
    return [...t.lanes];
  });
  for (const email of lanes) await pump(ctx, email);
};

/** Also wake the lane of this person, though the event itself may queue nothing. */
const touch = (t, email) => {
  if (email) t.lanes.add(email);
};

export const on = {
  "basket.changed": heard((t, p) => {
    const b = basket(t, p.basket);
    touch(t, b.owner);
    if (b.stage !== "open" && b.stage !== "holding") return; // closed or thrown away
    b.items = p.items;
    b.touched = t.now;
    goOn(t, b);
  }),

  "basket.order": heard((t, p) => {
    const b = basket(t, p.basket);
    const a = p.email ? signedIn(t, p.email) : null;
    touch(t, p.email);
    touch(t, b.owner);
    if (b.stage === "open" || b.stage === "holding") {
      b.presses += 1;
      b.touched = t.now;
    }
    if (b.stage === "holding") b.cancelAsked = false;
    if (b.stage === "open") {
      if (a) {
        a.closing = false; // an order on another basket: they stay
        claim(t, b, p.email);
      }
      if (b.pressCancelled) b.pressCancelled = false;
      else b.wish = true;
    }
    if (a) for (const id of a.baskets) goOn(t, basket(t, id));
    goOn(t, b);
  }),

  "customer.registered": heard((t, p) => {
    let a = account(t, p.email);
    if (a?.status === "confirmed") {
      queue(t, p.email, {
        do: "mail", key: `mail:already:${p.email}:${t.now}`,
        input: { to: p.email, kind: "already-registered", basket: null, data: {} },
      });
      return;
    }
    if (!a || a.status === "erased") a = newAccount(t, p.email, a, "unconfirmed");
    a.name = p.name;
    newLink(t, p.email, a);
    if (p.basket) {
      const b = basket(t, p.basket);
      claim(t, b, p.email);
      goOn(t, b); // a "Order" pressed before the registration goes on now
    }
  }),

  "customer.linkClicked": heard((t, p) => {
    const email = t.get("token", p.token)?.email;
    const a = email && account(t, email);
    if (!a || a.status !== "unconfirmed" || a.token !== p.token) return; // dead
    touch(t, email);
    if (t.now - a.tokenAt > LINK_LIFE) return newLink(t, email, a);
    a.status = "confirmed";
    addressConfirmed(t, a);
    for (const id of a.baskets) goOn(t, basket(t, id));
  }),

  "customer.signedIn": heard((t, p) => {
    const a = signedIn(t, p.email);
    if (!a) return;
    touch(t, p.email);
    if (p.basket) claim(t, basket(t, p.basket), p.email);
    for (const id of a.baskets) goOn(t, basket(t, id));
  }),

  "customer.cancelled": heard((t, p) => {
    const b = basket(t, p.basket);
    touch(t, b.owner);
    cancel(t, b);
  }),

  "customer.closeAccount": heard((t, p) => {
    const a = account(t, p.email) ?? newAccount(t, p.email, null, "confirmed");
    if (a.status !== "confirmed") return;
    touch(t, p.email);
    a.closing = true;
    closeIfDue(t, p.email);
  }),

  "payment.notice": heard((t, p) => {
    const known = t.get("payment", p.payment);
    if (known) touch(t, basket(t, known.basket).owner);
    paymentNotice(t, p.payment, p.says);
  }),

  "courier.notice": heard((t, p) => {
    const known = t.get("parcel", p.parcel);
    if (known) touch(t, basket(t, known.basket).owner);
    courierNotice(t, p.parcel, p.says);
  }),

  "warehouse.returned": heard((t, p) => {
    const b = basket(t, p.basket);
    touch(t, b.owner);
    returned(t, b);
  }),

  "own.deadline": own((t, p) => deadline(t, basket(t, p.basket))),

  "own.addressTimeOver": own((t, p) => {
    const b = basket(t, p.basket);
    // still no confirmed address three days after the money: the order is called off
    if (b.stage === "paid" && b.bookWait && !b.refunded) cancelPaid(t, b);
  }),

  "own.returnTimeOver": own((t, p) => {
    const b = basket(t, p.basket);
    if (b.owner) closeIfDue(t, b.owner);
  }),

  "own.refundAgain": async (event, ctx) => {
    recover(ctx);
    const { email, task } = event.payload;
    // once only, also when this is delivered again
    transaction(ctx, (t) => {
      const done = `refundAgain ${task.payment} ${task.again}`;
      if (t.get("seen", done)) return;
      t.set("seen", done, { lanes: [] });
      queue(t, email, task);
    });
    await pump(ctx, email);
  },
};

export const jobs = {
  // calls whose event the host has given up on, or has not yet brought again
  leftOvers: {
    every: "10 minutes",
    run: async (ctx) => {
      recover(ctx);
      const emails = ctx.db.find("lane").map((l) => l.id).sort();
      // start after the one tried last, so that a lane that keeps failing holds up nobody
      const last = ctx.db.get("cursor", "leftOvers")?.email ?? "";
      const at = emails.findIndex((e) => e > last);
      const order = at < 0 ? emails : [...emails.slice(at), ...emails.slice(0, at)];
      for (const email of order) {
        ctx.db.put("cursor", "leftOvers", { email });
        await pump(ctx, email);
      }
    },
  },
};
