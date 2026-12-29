// The web shop of Halm & Weir: two scripts.
//   basket  one run per basket: the wish to order it, its payments and its parcel
//   account one run per mail address: registering, signing in, leaving
// State is in env.db. What is to be done outside is first written down as a task of the row,
// then carried out with a key that is the same on every attempt, and ticked off in one write
// together with what the answer means.

const DAY = 864e5;
const KEEP_BASKET = 3 * DAY;
const PAY_WITHIN = 4 * DAY;
const LINK_GOOD = DAY;
const RETURN_WITHIN = 14 * DAY;
const MAX_REQUESTS = 3;

// ---------------------------------------------------------------- rows

function upd(db, table, id, change) {
  const row = db.get(table, id) ?? (table === "baskets" ? newBasket(id) : newAccount(id));
  const out = change(row);
  db.put(table, id, row);
  return out;
}

const newBasket = (id) => ({ id, state: "none", items: null, pays: [], tasks: [], holds: 0 });
const newAccount = (id) => ({ id, gen: 0, known: false, confirmed: false, leaving: false, closed: false, tasks: [], regs: {} });

/** Was the account this belongs to (email, gen) closed, or is it closing just now? */
function gone(db, { email, gen }) {
  const a = db.get("accounts", email);
  return !!a && (a.gen !== gen || a.closing === gen);
}

function claim(db, basket, email) {
  const b = db.get("baskets", basket);
  if (b && (b.closed || b.thrown)) return;
  const owner = db.get("owners", basket);
  if (owner && !gone(db, owner)) return;
  db.put("owners", basket, { email, gen: db.get("accounts", email)?.gen ?? 0 });
}

/** Is something of this order still going on? (An account is not closed meanwhile.) */
function isOpen(b, now) {
  if (b.tasks.length || b.state === "paying" || b.state === "reviving") return true;
  if (b.state !== "bought") return false;
  const p = b.parcel;
  if (!p) return true;
  if (p.status === "delivered") return now <= p.returnUntil;
  return p.status === "booked" || p.status === "collected";
}

// ---------------------------------------------------------------- the order

const mail = (b, kind, thing = "", data = {}) => b.tasks.push({ t: "mail", kind, thing, data });

function tryGo(db, b) {
  if (!b.wish || b.closed || b.thrown || b.state !== "none" || !b.items?.length || b.ordering) return;
  const owner = db.get("owners", b.id);
  if (!owner || gone(db, owner) || !db.get("accounts", owner.email)?.confirmed) return;
  Object.assign(b, { email: owner.email, gen: owner.gen, ordering: true });
  b.tasks.push({ t: "hold", n: ++b.holds, items: b.items });
}

function newRequest(b) {
  b.tasks.push({ t: "request", n: b.pays.length + 1 });
}

function refund(b, pay, tell) {
  if (pay.refunding) return;
  pay.refunding = true;
  b.tasks.push({ t: "refund", payment: pay.id, amount: pay.amount });
  if (tell) mail(b, "money-back", pay.id);
}

/** The money of this payment pays the order. */
function accept(b, pay) {
  b.state = "bought";
  b.paidBy = pay.id;
  for (const other of b.pays)
    if (other.status === "open") b.tasks.push({ t: "stop", payment: other.id, why: "extra" });
  b.tasks.push({ t: "write", payment: pay.id, amount: pay.amount });
  mail(b, "order-confirmed");
  b.tasks.push({ t: "book" });
}

/** The payment company has the money of this payment. */
function confirmed(db, b, pay) {
  if (pay.status === "confirmed") return;
  pay.status = "confirmed";
  if (b.state === "paying") accept(b, pay);
  else if (b.state === "dropped" && !gone(db, b)) {
    b.state = "reviving";
    b.tasks.push({ t: "hold", n: ++b.holds, items: b.paidItems, revive: pay.id });
  } else refund(b, pay, true);
}

function rejected(b, pay) {
  if (pay.status !== "open") return;
  pay.status = "rejected";
  if (b.state !== "paying" || pay !== b.pays.at(-1)) return;
  if (b.pays.length < MAX_REQUESTS) {
    mail(b, "payment-rejected", pay.id);
    newRequest(b);
  } else drop(b);
}

function drop(b) {
  b.state = "dropped";
  b.tasks.push({ t: "free", hold: b.hold });
  mail(b, "order-dropped");
}

function paymentNotice(db, b, id, says) {
  const pay = b.pays.find((p) => p.id === id);
  if (!pay) return;
  if (says === "confirmed") confirmed(db, b, pay);
  else if (says === "rejected") rejected(b, pay);
}

function cancel(b) {
  if (b.state === "none") {
    b.wish = false;
  } else if (b.state === "paying") {
    const open = b.pays.find((p) => p.status === "open");
    b.state = "cancelled";
    if (open) b.tasks.push({ t: "stop", payment: open.id, why: "cancel" });
    b.tasks.push({ t: "free", hold: b.hold });
    mail(b, "cancelled");
  } else if (b.state === "bought") {
    const status = b.parcel.status;
    if (status === "booked") b.tasks.push({ t: "recall" });
    else if (status === "collected" || status === "delivered" || status === "final") mail(b, "too-late");
  }
}

function courierNotice(b, says, at) {
  const p = b.parcel;
  if (b.state !== "bought" || !p) return;
  const notYetThere = p.status === "booked" || p.status === "collected";
  if (says === "collected" && p.status === "booked") {
    p.status = "collected";
    mail(b, "on-its-way");
  } else if (says === "delivered" && notYetThere) {
    p.status = "delivered";
    p.returnUntil = at + RETURN_WITHIN;
  } else if (says === "undeliverable" && notYetThere) {
    p.status = "undeliverable";
    refund(b, b.pays.find((x) => x.id === b.paidBy), true);
    b.tasks.push({ t: "free", hold: b.hold });
  }
}

function goodsBack(b, at) {
  const p = b.parcel;
  if (b.state !== "bought" || !p || p.status === "returned" || p.status === "undeliverable") return;
  if (p.status === "final" || (p.status === "delivered" && at > p.returnUntil)) {
    mail(b, "return-refused");
  } else {
    p.status = "returned";
    refund(b, b.pays.find((x) => x.id === b.paidBy), true);
    b.tasks.push({ t: "free", hold: b.hold });
  }
}

/** What time alone does. */
function timePasses(b, now) {
  if (!b.closed && !b.thrown && b.expiresAt !== undefined && now >= b.expiresAt) {
    b.thrown = true;
    b.wish = false;
  }
  if (b.state === "paying" && now >= b.giveUpAt) {
    const open = b.pays.find((p) => p.status === "open");
    if (!open) drop(b);
    else if (!b.tasks.some((t) => t.why === "giveup")) b.tasks.push({ t: "stop", payment: open.id, why: "giveup" });
  }
  if (b.parcel?.status === "delivered" && now > b.parcel.returnUntil) b.parcel.status = "final";
}

function nextClock(b) {
  const times = [];
  if (!b.closed && !b.thrown && b.expiresAt !== undefined) times.push(b.expiresAt);
  if (b.state === "paying") times.push(b.giveUpAt);
  if (b.parcel?.status === "delivered") times.push(b.parcel.returnUntil + 1);
  return times.length ? Math.min(...times) : null;
}

function hear(db, b, event) {
  const { type, payload, at } = event;
  if (type === "basket.changed") {
    if (b.closed || b.thrown) return;
    const items = payload.items.map(({ sku, qty, price }) => ({ sku, qty, price }));
    if (JSON.stringify(items) === JSON.stringify(b.items)) return;
    b.items = items;
    b.expiresAt = at + KEEP_BASKET;
    tryGo(db, b);
  } else if (type === "basket.order") {
    if (b.closed || b.thrown) return;
    const { email } = payload;
    if (email) {
      const a = db.get("accounts", email);
      // a report from before the account was closed
      if (a?.closed || (a && a.closing === a.gen)) return;
      upd(db, "accounts", email, (acc) => Object.assign(acc, { known: true, confirmed: true, leaving: false }));
      claim(db, b.id, email);
    }
    b.wish = true;
    b.expiresAt = at + KEEP_BASKET;
    tryGo(db, b);
  } else if (type === "account.ready") tryGo(db, b);
  else if (type === "customer.cancelled") cancel(b);
  else if (type === "payment.notice") paymentNotice(db, b, payload.payment, payload.says);
  else if (type === "courier.notice") courierNotice(b, payload.says, at);
  else if (type === "warehouse.returned") goodsBack(b, at);
}

/** Carry out the first task of the basket. Says whether there was one. */
async function work(env, id) {
  const { db } = env;
  const b = db.get("baskets", id);
  const task = b?.tasks[0];
  if (!task) return false;
  const tick = (change) =>
    upd(db, "baskets", id, (row) => {
      row.tasks.shift();
      change?.(row);
    });

  if (task.t === "mail") {
    if (!gone(db, b))
      await env.call("mail.send", { to: b.email, kind: task.kind, basket: id, data: task.data }, `mail:${task.kind}:${id}:${task.thing}`);
    tick();
  } else if (task.t === "hold") {
    const items = task.items.map(({ sku, qty }) => ({ sku, qty }));
    const answer = await env.call("warehouse.hold", { basket: id, items }, `hold:${id}:${task.n}`);
    tick((row) => {
      if (task.revive) {
        const pay = row.pays.find((p) => p.id === task.revive);
        if (answer.ok) {
          row.hold = answer.hold;
          accept(row, pay);
        } else {
          row.state = "dropped";
          refund(row, pay, true);
        }
        return;
      }
      row.ordering = false;
      if (answer.ok) {
        Object.assign(row, {
          closed: true,
          wish: false,
          state: "paying",
          hold: answer.hold,
          paidItems: task.items,
          amount: task.items.reduce((sum, i) => sum + i.qty * i.price, 0),
          giveUpAt: env.now() + PAY_WITHIN,
        });
        newRequest(row);
      } else {
        row.wish = false;
        const missing = answer.missing ?? [];
        mail(row, "goods-short", JSON.stringify([task.items, missing]), { missing });
      }
    });
  } else if (task.t === "request") {
    const answer = await env.call("payments.request", { basket: id, amount: b.amount }, `pay:${id}:${task.n}`);
    db.put("payments", answer.payment, { basket: id });
    tick((row) => {
      // the four days count from the moment the first request was made
      if (task.n === 1) row.giveUpAt = env.now() + PAY_WITHIN;
      row.pays.push({ id: answer.payment, amount: row.amount, status: "open" });
      // notices that came before we had the answer
      for (const says of db.get("early", answer.payment)?.says ?? []) paymentNotice(db, row, answer.payment, says);
    });
  } else if (task.t === "stop") {
    const answer = await env.call("payments.stop", { payment: task.payment }, `stop:${task.payment}`);
    tick((row) => {
      const pay = row.pays.find((p) => p.id === task.payment);
      if (answer.ok) {
        if (pay.status === "open") pay.status = "stopped";
        if (task.why === "giveup") drop(row);
      } else if (answer.code === "already-confirmed") {
        if (task.why === "cancel") {
          // the money is in: it goes back, and the mail "cancelled" says so
          pay.status = "confirmed";
          row.paidBy = pay.id;
          refund(row, pay, false);
        } else confirmed(db, row, pay);
      }
    });
  } else if (task.t === "refund") {
    await env.call("payments.refund", { payment: task.payment, amount: task.amount }, `refund:${task.payment}`);
    tick();
  } else if (task.t === "write") {
    const answer = await env.call(
      "orders.write",
      { basket: id, email: b.email, amount: task.amount, payment: task.payment },
      `write:${id}`,
    );
    tick((row) => (row.order = answer.order));
  } else if (task.t === "book") {
    const answer = await env.call("courier.book", { basket: id, order: b.order }, `book:${id}`);
    db.put("parcels", answer.parcel, { basket: id });
    tick((row) => {
      row.parcel = { id: answer.parcel, status: "booked" };
      for (const says of db.get("early", answer.parcel)?.says ?? []) courierNotice(row, says, env.now());
    });
  } else if (task.t === "recall") {
    const answer = await env.call("courier.recall", { parcel: b.parcel.id }, `recall:${b.parcel.id}`);
    tick((row) => {
      if (!answer.ok) return mail(row, "too-late");
      row.state = "cancelled";
      refund(row, row.pays.find((p) => p.id === row.paidBy), false);
      row.tasks.push({ t: "free", hold: row.hold });
      mail(row, "cancelled");
    });
  } else if (task.t === "free") {
    await env.call("warehouse.free", { hold: task.hold }, `free:${task.hold}`);
    tick();
  }
  return true;
}

// ---------------------------------------------------------------- the account

/** Waiting orders of this person may go on now. */
async function wake(env, email, cause) {
  for (const o of env.db.find("owners", (o) => o.email === email && !gone(env.db, o)))
    if (env.db.get("baskets", o.id)?.wish) await env.emit("account.ready", { basket: o.id }, `ready:${o.id}:${cause}`);
}

function newLink(env, a, at, cause) {
  if (a.linkFor === cause) return; // made already, when this was tried before
  const token = `${a.gen}-${crypto.randomUUID()}`; // not to be guessed
  env.db.put("tokens", token, { email: a.id });
  Object.assign(a, { token, tokenAt: at, linkFor: cause });
  a.tasks.push({ kind: "confirm-address", key: `link:${token}`, data: { token } });
}

async function hearAccount(env, email, event) {
  const { db } = env;
  const { id, type, payload, at } = event;
  const a = db.get("accounts", email) ?? newAccount(email);
  if (a.seen === id) return;

  if (type === "customer.registered") {
    const sig = JSON.stringify([payload.name, payload.basket]);
    const before = a.regs[sig];
    // (the same event again is this step being done again, not a repeat)
    const repeat = before && before.id !== id && at - before.at <(a.confirmed || a.closed || before.gen !== a.gen ? DAY : 6e4);
    if (!repeat) {
      a.regs[sig] = { at, gen: a.gen, id };
      a.known = true;
      a.closed = false;
      if (a.confirmed) {
        if (a.toldAt === undefined || at - a.toldAt >= DAY) {
          a.toldAt = at;
          a.tasks.push({ kind: "already-registered", key: `already:${email}:${id}`, data: {} });
        }
      } else {
        if (payload.basket) claim(db, payload.basket, email);
        newLink(env, a, at, id);
      }
    }
  } else if (type === "customer.linkClicked") {
    if (!a.confirmed && !a.closed && a.token === payload.token) {
      if (at - a.tokenAt <= LINK_GOOD) {
        a.confirmed = true;
        a.token = null;
        await wake(env, email, id);
      } else newLink(env, a, at, id);
    }
  } else if (type === "customer.signedIn") {
    if (!a.closed) {
      Object.assign(a, { known: true, confirmed: true, token: null });
      db.put("accounts", email, a);
      if (payload.basket) claim(db, payload.basket, email);
      await wake(env, email, id);
    }
  } else if (type === "customer.closeAccount") {
    // only a signed-in customer can ask, so the address is proven
    if (!a.closed) Object.assign(a, { known: true, confirmed: true, leaving: true });
  }
  a.seen = id;
  db.put("accounts", email, a);
}

async function workAccount(env, email) {
  const { db } = env;
  const task = db.get("accounts", email)?.tasks[0];
  if (!task) return false;
  await env.call("mail.send", { to: email, kind: task.kind, basket: null, data: task.data }, task.key);
  upd(db, "accounts", email, (a) => a.tasks.shift());
  return true;
}

/** Close the account, if the person asked for it and nothing of theirs is open. */
async function review(env, email) {
  const { db } = env;
  const a = db.get("accounts", email);
  if (!a) return;
  if (a.closing !== a.gen) {
    if (!a.leaving || a.closed) return;
    const open = db.find("baskets", (b) => b.email === email && b.gen === a.gen && isOpen(b, env.now()));
    if (open.length) return;
    upd(db, "accounts", email, (row) => (row.closing = row.gen));
  }
  await env.call("accounts.erase", { email }, `erase:${email}:${a.gen}`);
  await env.call("mail.send", { to: email, kind: "account-closed", basket: null, data: {} }, `closed:${email}:${a.gen}`);
  // forget the wishes that still waited, and unlink the baskets that were never paid for
  for (const o of db.find("owners", (o) => o.email === email && o.gen === a.gen)) {
    const b = db.get("baskets", o.id);
    if (b) upd(db, "baskets", o.id, (row) => (row.wish = false));
    if (!b?.pays.length) db.delete("owners", o.id);
  }
  for (const t of db.find("tokens", (t) => t.email === email)) db.delete("tokens", t.id);
  const regs = db.get("accounts", email).regs;
  db.put("accounts", email, { ...newAccount(email), gen: a.gen + 1, closed: true, regs });
}

// ---------------------------------------------------------------- the scripts

/**
 * A step that is never given up: when the runner has tried often enough, we wait and begin again.
 * Every step here may be done again from its start.
 */
async function surely(step, name, fn) {
  for (;;) {
    try {
      return await step.do(name, fn);
    } catch {
      await step.sleep(`${name}-later`, "1 hour");
    }
  }
}

export const scripts = {
  async basket(first, step, env) {
    const { db } = env;
    const id = first.type === "basket.changed" || first.type === "basket.order" || first.type === "account.ready"
      ? first.payload.basket
      : null;
    if (id === null) return;

    const drain = async () => {
      while (await work(env, id));
    };
    let event = first;
    for (;;) {
      const heard = event;
      // first what was due before this was heard, then what was heard
      await surely(step, "time", async () => {
        const now = heard ? heard.at : env.now();
        upd(db, "baskets", id, (b) => timePasses(b, now));
        await drain();
      });
      const state = await surely(step, "hear", async () => {
        if (heard)
          upd(db, "baskets", id, (b) => {
            if (b.seen === heard.id) return;
            hear(db, b, heard);
            b.seen = heard.id;
          });
        await drain();
        const b = db.get("baskets", id);
        if (b.email && !gone(db, b) && !isOpen(b, env.now()))
          await env.emit("account.review", { email: b.email }, `review:${id}:${heard?.id ?? env.now()}`);
        // a basket thrown away is of no interest any more
        const over = !!b.thrown && !b.pays.length;
        if (over) db.put("thrown", id, {});
        return { over, until: nextClock(b) };
      });
      if (state.over) return;
      event = await step.waitForEvent("next", state.until === null ? {} : { until: state.until });
    }
  },

  async account(first, step, env) {
    const email = first.type === "customer.linkClicked" ? env.db.get("tokens", first.payload.token)?.email : first.payload.email;
    // the address is kept in a step: the token may be gone when the script runs again
    const who = await step.do("who", () => email);
    let event = first;
    for (;;) {
      const heard = event;
      if (heard) {
        await surely(step, "hear", async () => {
          if (heard.type !== "account.review") await hearAccount(env, who, heard);
          while (await workAccount(env, who));
          await review(env, who);
        });
      }
      event = await step.waitForEvent("next");
    }
  },
};

export function route(event, { db, running }) {
  const { type, payload } = event;
  const basket = (id, start) => (db.get("thrown", id) ? [] : [{ script: "basket", id, start }]);
  const account = (email) => [{ script: "account", id: email, start: true }];
  /** A notice about something whose number we have not heard yet is kept until we have. */
  const byNumber = (table, number) => {
    const known = db.get(table, number);
    if (known) return basket(known.basket, false);
    const says = db.get("early", number)?.says ?? [];
    if (!says.includes(payload.says)) db.put("early", number, { says: [...says, payload.says] });
    return [];
  };
  switch (type) {
    case "basket.changed":
    case "basket.order":
    case "account.ready":
      return basket(payload.basket, true);
    case "customer.cancelled":
    case "warehouse.returned":
      return basket(payload.basket, false);
    case "payment.notice":
      return byNumber("payments", payload.payment);
    case "courier.notice":
      return byNumber("parcels", payload.parcel);
    case "customer.linkClicked": {
      const token = db.get("tokens", payload.token);
      return token ? account(token.email) : [];
    }
    case "customer.registered":
    case "customer.signedIn":
    case "customer.closeAccount":
    case "account.review":
      return account(payload.email);
    default:
      return [];
  }
}
