// The lamp shop's checkout process (see source.md), as event handlers over a database.
//
// How it stays right when things repeat, arrive late, or stop half way:
// - A handler first records what its event says (idempotently), then calls `after`,
//   which "drives" the basket: it looks at the stored state and does the next step it
//   needs, again and again, until nothing is left. Driving is always safe to repeat.
// - Every outside call has a key, and the key is built from the thing it is about
//   (basket, payment, parcel, mail kind), so a repeated call gives the first answer.
//   Where a call may legitimately happen again (a new hold attempt, a new payment
//   request), the key carries a counter that is stored only after the call succeeds.
// - Every step calls first and writes the result after, so a stop in between leaves
//   the state as it was before the step, and the step is simply done again.

const DAY = 864e5;
const BASKET_KEEP = 3 * DAY; // an open basket lives 3 days after its last change or "Order"
const LINK_LIFE = DAY; // a confirm-address link is good for 24 hours
const PAY_GIVE_UP = 4 * DAY; // no money 4 days after the first payment request: give up
const MAX_REQUESTS = 3; // payment requests in all, per order
const RETURN_WINDOW = 14 * DAY; // goods may come back for 14 days after delivery

// ---------- small helpers ----------

const fresh = (id) => ({ id, stage: "open", owner: null, wish: false, attempts: 0, cancelWanted: false });
const lines = (items) => items.map(({ sku, qty }) => ({ sku, qty }));
const amountOf = (items) => items.reduce((sum, i) => sum + i.price * i.qty, 0);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const mail = (ctx, to, kind, basket, data, key) =>
  ctx.call("mail.send", { to, kind, basket: basket ?? null, data }, key);

// (Re)start the 3-day clock of an open basket. Called on a change or an "Order" press.
function touch(ctx, b) {
  b.lastAt = ctx.now();
  ctx.later(`expire:${b.id}`, b.lastAt + BASKET_KEEP, "basket.expire", { basket: b.id });
}

// A basket in hand, given at registration or sign-in: it is theirs unless somebody had it first.
function claim(ctx, email, id) {
  let b = ctx.db.get("basket", id);
  if (!b) {
    b = fresh(id);
    touch(ctx, b);
  }
  if (b.stage !== "open" || (b.owner && b.owner !== email)) return;
  ctx.db.put("basket", id, { ...b, owner: email });
}

// Drive a basket, then close the account of its owner if that was the last open thing.
async function after(ctx, id) {
  await drive(ctx, id);
  const b = ctx.db.get("basket", id);
  if (b?.owner) await settle(ctx, b.owner);
}

// Drive every basket of this customer that is waiting for an order to start.
async function driveOwned(ctx, email) {
  for (const b of ctx.db.find("basket", (x) => x.owner === email && x.wish)) await drive(ctx, b.id);
  await settle(ctx, email);
}

// ---------- the event handlers ----------

export const on = {
  "basket.changed": async (event, ctx) => {
    const id = String(event.payload.basket);
    let b = ctx.db.get("basket", id) ?? fresh(id);
    if (b.stage === "open") {
      b = { ...b, items: event.payload.items };
      touch(ctx, b);
      ctx.db.put("basket", id, b);
    }
    await after(ctx, id);
  },

  "basket.order": async (event, ctx) => {
    const id = String(event.payload.basket);
    const email = event.payload.email ?? null;
    let b = ctx.db.get("basket", id) ?? fresh(id);
    if (email) {
      // Pressing "Order" while signed in: the website has checked the password and the address.
      const c = ctx.db.get("customer", email) ?? { id: email, name: null, closing: false };
      ctx.db.put("customer", email, { ...c, confirmed: true });
    }
    const mine = !email || !b.owner || b.owner === email;
    if (b.stage === "open" && mine) {
      if (email) b = { ...b, owner: email };
      b = { ...b, wish: true };
      touch(ctx, b);
      ctx.db.put("basket", id, b);
      if (email) {
        // Ordering on a basket is changing one's mind about closing the account.
        const c = ctx.db.get("customer", email);
        if (c?.closing) ctx.db.put("customer", email, { ...c, closing: false });
      }
    }
    await after(ctx, id);
  },

  "customer.registered": async (event, ctx) => {
    const { email, name } = event.payload;
    const basket = event.payload.basket == null ? null : String(event.payload.basket);
    const c = ctx.db.get("customer", email);
    if (c?.confirmed) {
      await mail(ctx, email, "already-registered", null, {}, `already:${event.id}`);
    } else {
      // Registering again before confirmation gives a new link; the old token is dead.
      const token = `t:${event.id}`;
      await mail(ctx, email, "confirm-address", null, { token }, `confirm:${event.id}`);
      ctx.db.put("customer", email, { ...(c ?? {}), id: email, name, confirmed: false, token, tokenAt: ctx.now(), closing: false });
      if (basket) claim(ctx, email, basket);
    }
    if (basket) await after(ctx, basket);
  },

  "customer.linkClicked": async (event, ctx) => {
    const token = event.payload.token;
    const c = token ? ctx.db.find("customer", (x) => x.token === token)[0] : undefined;
    if (c && !c.confirmed) {
      if (ctx.now() <= c.tokenAt + LINK_LIFE) {
        // The token stays on the row, so a repeated click finds the same customer and does nothing new.
        ctx.db.put("customer", c.id, { ...c, confirmed: true });
      } else {
        // Too late: send a fresh link, good for another 24 hours.
        const next = `t:${event.id}`;
        await mail(ctx, c.id, "confirm-address", null, { token: next }, `confirm:${event.id}`);
        ctx.db.put("customer", c.id, { ...c, token: next, tokenAt: ctx.now() });
      }
    }
    if (c) await driveOwned(ctx, c.id);
  },

  "customer.signedIn": async (event, ctx) => {
    const { email } = event.payload;
    const basket = event.payload.basket == null ? null : String(event.payload.basket);
    const c = ctx.db.get("customer", email) ?? { id: email, name: null, closing: false };
    // The website lets nobody sign in whose address is not confirmed.
    ctx.db.put("customer", email, { ...c, confirmed: true });
    if (basket) claim(ctx, email, basket);
    await driveOwned(ctx, email);
    if (basket) await after(ctx, basket);
  },

  "customer.cancelled": async (event, ctx) => {
    const id = String(event.payload.basket);
    const b = ctx.db.get("basket", id);
    if (b) ctx.db.put("basket", id, { ...b, cancelWanted: true });
    await after(ctx, id);
  },

  "customer.closeAccount": async (event, ctx) => {
    const { email } = event.payload;
    const c = ctx.db.get("customer", email) ?? { id: email, name: null };
    ctx.db.put("customer", email, { ...c, confirmed: true, closing: true });
    await settle(ctx, email);
  },

  "payment.notice": async (event, ctx) => {
    const p = ctx.db.get("payment", event.payload.payment);
    if (!p) return; // not one of ours
    const says = event.payload.says;
    // "Confirmed" is final, whatever came before or after. A "rejected" only counts for the open request.
    if (says === "confirmed" && p.status !== "confirmed") ctx.db.put("payment", p.id, { ...p, status: "confirmed" });
    if (says === "rejected" && p.status === "requested") ctx.db.put("payment", p.id, { ...p, status: "rejected" });
    await after(ctx, p.basket);
  },

  "courier.notice": async (event, ctx) => {
    const pr = ctx.db.get("parcel", event.payload.parcel);
    if (!pr) return;
    const flag = { collected: "collected", delivered: "delivered", undeliverable: "undeliverable" }[event.payload.says];
    if (flag) ctx.db.put("parcel", pr.id, { ...pr, [flag]: true });
    await after(ctx, pr.basket);
  },

  "warehouse.returned": async (event, ctx) => {
    const id = String(event.payload.basket);
    const b = ctx.db.get("basket", id);
    if (b) ctx.db.put("basket", id, { ...b, returned: true });
    await after(ctx, id);
  },

  // Timers. Each one only asks for the basket to be driven again; the state decides.
  "basket.expire": async (event, ctx) => {
    await after(ctx, String(event.payload.basket));
  },
  "basket.giveUp": async (event, ctx) => {
    await after(ctx, String(event.payload.basket));
  },
  "basket.check": async (event, ctx) => {
    await after(ctx, String(event.payload.basket));
  },
};

// ---------- the basket's process, one step at a time ----------

async function drive(ctx, id) {
  for (let i = 0; i < 40; i++) {
    const b = ctx.db.get("basket", id);
    if (!b) return;
    if (!(await step(ctx, b))) return;
  }
  throw new Error(`basket ${id} does not settle`);
}

// Does the next thing that is due. Returns true if it did something, false if nothing is due.
async function step(ctx, b) {
  const now = ctx.now();
  const pays = ctx.db.find("payment", (p) => p.basket === b.id).sort((x, y) => x.n - y.n);
  const pay = (pid) => pays.find((p) => p.id === pid);
  const put = (fields) => ctx.db.put("basket", b.id, { ...b, ...fields });

  // 0. An open basket that was not touched for 3 days is thrown away. Later news about it is ignored.
  if (b.stage === "open" && now >= b.lastAt + BASKET_KEEP) {
    ctx.db.put("basket", b.id, { id: b.id, stage: "gone", owner: b.owner });
    return true;
  }

  // 1. Money. The first confirmed payment is the sale; any other one goes back.
  const money = pays.filter((p) => p.status === "confirmed" && !p.refunded);
  if (money.length) {
    if (!b.paidBy) {
      const p = money[0];
      if (b.stage === "held") {
        put({ paidBy: p.id });
        return true;
      }
      if (b.stage === "dropped") {
        // Money after we gave up: ask the warehouse again. If it can hold the goods, the order goes on.
        const r = await ctx.call("warehouse.hold", { basket: b.id, items: lines(b.heldItems) }, `rehold:${p.id}`);
        if (r.ok) {
          put({ stage: "held", hold: r.hold });
          return true;
        }
      }
      await giveBack(ctx, p, true);
      return true;
    }
    const extra = money.find((p) => p.id !== b.paidBy);
    if (extra) {
      await giveBack(ctx, extra, true);
      return true;
    }
  }

  // 2. Money is in hand for a held basket: stop the other open requests, write the order, send the mail, book the courier.
  if (b.stage === "held" && b.paidBy) {
    const other = pays.find((p) => p.status === "requested" && p.id !== b.paidBy);
    if (other) {
      await stopPayment(ctx, other);
      return true;
    }
    const p = pay(b.paidBy);
    const o = await ctx.call("orders.write", { basket: b.id, email: b.owner, amount: p.amount, payment: p.id }, `order:${b.id}`);
    await mail(ctx, b.owner, "order-confirmed", b.id, {}, `order-confirmed:${b.id}`);
    const c = await ctx.call("courier.book", { basket: b.id, order: o.order }, `courier:${b.id}`);
    ctx.db.put("parcel", c.parcel, {
      id: c.parcel,
      basket: b.id,
      recalled: false,
      collected: false,
      delivered: false,
      undeliverable: false,
    });
    put({ stage: "paid", order: o.order, parcel: c.parcel });
    return true;
  }

  // 3. The customer cancels.
  if (b.cancelWanted) {
    if (b.stage === "open") {
      // Only the wish is forgotten; nothing is sent.
      put({ cancelWanted: false, wish: false });
      return true;
    }
    if (b.stage === "held") {
      const req = pays.find((p) => p.status === "requested");
      if (req) {
        await stopPayment(ctx, req);
        return true;
      }
      await ctx.call("warehouse.free", { hold: b.hold }, `free:${b.hold}`);
      await mail(ctx, b.owner, "cancelled", b.id, {}, `cancelled:${b.id}`);
      put({ cancelWanted: false, stage: "cancelled" });
      return true;
    }
    if (b.stage === "paid") {
      const pr = ctx.db.get("parcel", b.parcel);
      if (!pr.recalled) {
        const r = await ctx.call("courier.recall", { parcel: b.parcel }, `recall:${b.parcel}`);
        if (!r.ok) {
          // Collected already.
          await mail(ctx, b.owner, "too-late", b.id, {}, `too-late:${b.id}`);
          put({ cancelWanted: false });
          return true;
        }
        ctx.db.put("parcel", pr.id, { ...pr, recalled: true });
      }
      await giveBack(ctx, pay(b.paidBy), false);
      await ctx.call("warehouse.free", { hold: b.hold }, `free:${b.hold}`);
      await mail(ctx, b.owner, "cancelled", b.id, {}, `cancelled:${b.id}`);
      put({ cancelWanted: false, stage: "cancelled" });
      return true;
    }
    if (b.stage === "shipped" || b.stage === "delivered") {
      await mail(ctx, b.owner, "too-late", b.id, {}, `too-late:${b.id}`);
    }
    // Dropped, cancelled, returned or gone: nothing to do.
    put({ cancelWanted: false });
    return true;
  }

  // 4. An open basket with a wish, whose owner is confirmed: hold the goods and ask for money.
  if (b.stage === "open" && b.wish && b.owner && b.items?.length) {
    const c = ctx.db.get("customer", b.owner);
    if (c?.confirmed) {
      const want = lines(b.items);
      if (b.shortLines && same(b.shortLines, want)) {
        // Nothing changed since the goods were short: asking again would only repeat the answer.
        put({ wish: false });
        return true;
      }
      const n = b.attempts + 1;
      const r = await ctx.call("warehouse.hold", { basket: b.id, items: want }, `hold:${b.id}:${n}`);
      if (!r.ok) {
        await mail(ctx, b.owner, "goods-short", b.id, { missing: r.missing ?? [] }, `short:${b.id}:${n}`);
        put({ attempts: n, wish: false, shortLines: want });
        return true;
      }
      put({ attempts: n, wish: false, stage: "held", hold: r.hold, heldItems: b.items, requests: 0, shortLines: undefined });
      return true;
    }
  }

  // 5. A held basket waiting for money: give up after 4 days, follow up rejections, make the first request.
  if (b.stage === "held") {
    const timedOut = now >= b.firstRequestAt + PAY_GIVE_UP;
    const req = pays.find((p) => p.status === "requested");
    if (timedOut && req) {
      await stopPayment(ctx, req);
      return true;
    }
    if (timedOut) {
      await drop(ctx, b);
      return true;
    }
    const op = pay(b.openPay);
    if (op?.status === "rejected") {
      if (b.requests >= MAX_REQUESTS) {
        await drop(ctx, b);
        return true;
      }
      await mail(ctx, b.owner, "payment-rejected", b.id, {}, `rejected:${op.id}`);
      await requestPayment(ctx, b);
      return true;
    }
    if (!b.requests) {
      await requestPayment(ctx, b);
      return true;
    }
    return false;
  }

  // 6. On its way: the courier's news.
  if (b.stage === "paid" || b.stage === "shipped") {
    const pr = ctx.db.get("parcel", b.parcel);
    if (pr.undeliverable) {
      await giveBack(ctx, pay(b.paidBy), true);
      put({ stage: "returned" });
      return true;
    }
    if (pr.delivered) {
      // Delivered is news even if "collected" never came, or came late: no "on its way" mail then.
      ctx.later(`window:${b.id}`, now + RETURN_WINDOW, "basket.check", { basket: b.id });
      put({ stage: "delivered", deliveredAt: now });
      return true;
    }
    if (b.stage === "paid" && pr.collected) {
      await mail(ctx, b.owner, "on-its-way", b.id, {}, `on-its-way:${b.id}`);
      put({ stage: "shipped" });
      return true;
    }
  }

  // 7. Goods came back.
  if (b.returned) {
    const inWindow = b.stage === "delivered" && now < b.deliveredAt + RETURN_WINDOW;
    if (b.stage === "paid" || b.stage === "shipped" || inWindow) {
      await giveBack(ctx, pay(b.paidBy), true);
      put({ stage: "returned" });
      return true;
    }
    if (b.stage === "delivered" && !b.returnRefused) {
      await mail(ctx, b.owner, "return-refused", b.id, {}, `return-refused:${b.id}`);
      put({ returnRefused: true });
      return true;
    }
  }

  return false;
}

// ---------- the parts the steps share ----------

// Ask the payment company for the sum. The request count is stored only after the call.
async function requestPayment(ctx, b) {
  const n = (b.requests ?? 0) + 1;
  const amount = amountOf(b.heldItems);
  const r = await ctx.call("payments.request", { basket: b.id, amount }, `pay:${b.id}:${n}`);
  const first = b.firstRequestAt ?? ctx.now();
  ctx.later(`giveup:${b.id}`, first + PAY_GIVE_UP, "basket.giveUp", { basket: b.id });
  ctx.db.put("payment", r.payment, { id: r.payment, basket: b.id, amount, n, status: "requested", refunded: false });
  ctx.db.put("basket", b.id, { ...b, requests: n, openPay: r.payment, firstRequestAt: first });
}

// Stop an open request. "Already confirmed" means the money is in, whatever the notices say.
async function stopPayment(ctx, p) {
  const r = await ctx.call("payments.stop", { payment: p.id }, `stop:${p.id}`);
  const status = !r.ok && r.code === "already-confirmed" ? "confirmed" : "stopped";
  ctx.db.put("payment", p.id, { ...p, status });
}

// We give up on the order: the goods go free and the customer is told.
async function drop(ctx, b) {
  await ctx.call("warehouse.free", { hold: b.hold }, `free:${b.hold}`);
  await mail(ctx, b.owner, "order-dropped", b.id, {}, `dropped:${b.id}`);
  ctx.db.put("basket", b.id, { ...b, stage: "dropped" });
}

// Send money back once. With `withMail`, the customer gets money-back too.
async function giveBack(ctx, p, withMail) {
  const cur = ctx.db.get("payment", p.id);
  if (cur.refunded) return;
  const k = cur.refundTries ?? 0;
  const r = await ctx.call("payments.refund", { payment: cur.id, amount: cur.amount }, `refund:${cur.id}:${k}`);
  if (!r.ok) {
    ctx.db.put("payment", cur.id, { ...cur, refundTries: k + 1 });
    throw new Error(`payment ${cur.id} is not refundable yet`);
  }
  if (withMail) {
    const b = ctx.db.get("basket", cur.basket);
    await mail(ctx, b.owner, "money-back", b.id, {}, `money-back:${cur.id}`);
  }
  ctx.db.put("payment", cur.id, { ...cur, refunded: true });
}

// Close the account when nothing of theirs is open: erase, then the last mail.
async function settle(ctx, email) {
  const c = ctx.db.get("customer", email);
  if (!c?.closing) return;
  const now = ctx.now();
  const busy = ctx.db
    .find("basket", (b) => b.owner === email)
    .some(
      (b) =>
        b.stage === "held" ||
        b.stage === "paid" ||
        b.stage === "shipped" ||
        (b.stage === "delivered" && now < b.deliveredAt + RETURN_WINDOW)
    );
  if (busy) return;
  await ctx.call("accounts.erase", { email }, `erase:${email}`);
  await mail(ctx, email, "account-closed", null, {}, `account-closed:${email}`);
  ctx.db.delete("customer", email);
}
