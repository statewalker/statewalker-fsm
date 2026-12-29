// scripts.mjs: the lamp shop's process.
// Two kinds of run:
//   "basket"  (id = basket id): one basket from its first change to its end.
//   "account" (id = `${email}#${gen}`): one life of a customer account.
// Rule used throughout: a step reads the db, makes its keyed calls, and only
// then writes the db. A step that is retried therefore makes the same decisions
// and the same calls, and the keys make those calls harmless.

const DAY = 864e5;
const BASKET_KEEP = 3 * DAY; // kept after the last change or Order press
const GIVE_UP_AFTER = 4 * DAY; // no money this long after the first request
const RETURN_WINDOW = 14 * DAY; // time to send goods back
const LINK_LIFE = 1 * DAY; // a confirm-address link
const WAIT = "3650 days";

const BASKET_TYPES = [
  "basket.changed",
  "basket.order",
  "customer.registered",
  "customer.signedIn",
  "customer.confirmed",
  "customer.cancelled",
  "payment.notice",
  "courier.notice",
  "warehouse.returned",
];
const ACCOUNT_TYPES = [
  "customer.registered",
  "customer.linkClicked",
  "customer.signedIn",
  "customer.closeAccount",
];
const sumOf = (items) => (items ?? []).reduce((s, i) => s + i.price * i.qty, 0);
const lines = (items) => (items ?? []).map(({ sku, qty }) => ({ sku, qty }));

/** Which runs hear an event. */
export function route(event, { db }) {
  const p = event.payload ?? {};
  const account = (email, start) => {
    const gen = db.get("gens", email)?.n ?? 0;
    return { script: "account", id: `${email}#${gen}`, start };
  };
  const basket = (id, start) => ({ script: "basket", id, start });
  const signedInOrRegistered = () => [
    account(p.email, true),
    ...(p.basket ? [basket(p.basket, true)] : []),
  ];
  switch (event.type) {
    case "basket.changed":
      return [basket(p.basket, true)];
    case "basket.order":
      return [basket(p.basket, true), ...(p.email ? [account(p.email, false)] : [])];
    case "customer.registered":
    case "customer.signedIn":
      return signedInOrRegistered();
    case "customer.linkClicked": {
      const l = db.get("links", p.token);
      return l ? [{ script: "account", id: `${l.email}#${l.gen}` }] : [];
    }
    case "customer.closeAccount":
      return [account(p.email, false)];
    case "customer.cancelled":
      return [basket(p.basket, false)];
    case "customer.confirmed":
      return db.find("baskets", (b) => b.owner === p.email).map((b) => basket(b.id, false));
    case "payment.notice": {
      const x = db.get("payments", p.payment);
      return x ? [basket(x.basket, false)] : [];
    }
    case "courier.notice": {
      const x = db.get("parcels", p.parcel);
      return x ? [basket(x.basket, false)] : [];
    }
    case "warehouse.returned":
      return [basket(p.basket, false)];
    case "order.closed":
      return [account(p.email, false)];
    default:
      return [];
  }
}

export const scripts = {
  // ---------------------------------------------------------------- account
  async account(event, step, env) {
    const { db } = env;
    const email = event.payload.email;
    const gen = db.get("gens", email)?.n ?? 0;
    const me = () => db.get("customers", email) ?? { email, confirmed: false, seq: 0 };
    const live = () => db.find("links", (l) => l.email === email && l.gen === gen && !l.dead);
    const openBaskets = () =>
      db
        .find("baskets", (x) => x.owner === email && (["held", "shipping", "out"].includes(x.phase) || (x.phase === "delivered" && !x.closedSent)))
        .map((x) => x.id);

    // Inside a step only. Sends a new confirm-address link and kills the older ones.
    const sendLink = async (c) => {
      const token = `${email}~${gen}~${(c.seq ?? 0) + 1}`;
      await env.call("mail.send", { to: email, kind: "confirm-address", basket: null, data: { token } }, `link:${token}`);
      for (const l of live()) if (l.id !== token) db.put("links", l.id, { ...l, dead: true });
      db.put("links", token, { id: token, email, gen, dead: false, used: false, issued: env.now() });
      db.put("customers", email, { ...c, email, seq: (c.seq ?? 0) + 1, token });
    };
    // Inside a step only.
    const confirmNow = async (c) => {
      for (const l of live()) db.put("links", l.id, { ...l, dead: true });
      db.put("customers", email, { ...c, email, confirmed: true, confirmedAt: env.now() });
      await env.emit("customer.confirmed", { email }, `confirmed:${email}:${gen}`);
    };

    async function onEvent(ev) {
      const p = ev.payload;
      if (ev.type === "customer.registered") {
        await step.do("register", async () => {
          const c = { ...me(), name: p.name };
          if (c.confirmed) {
            await env.call("mail.send", { to: email, kind: "already-registered", basket: null, data: {} }, `already:${email}:${gen}`);
            return;
          }
          await sendLink(c);
        });
      } else if (ev.type === "customer.linkClicked") {
        await step.do("click", async () => {
          const l = db.get("links", p.token);
          if (!l || l.gen !== gen || l.dead || l.used) return; // dead, used, or unknown: nothing
          const c = me();
          if (env.now() - l.issued > LINK_LIFE) {
            await sendLink(c); // too late: a new link
            return;
          }
          db.put("links", l.id, { ...l, used: true });
          await confirmNow(c);
        });
      } else if (ev.type === "customer.signedIn") {
        await step.do("signed in", async () => {
          const c = me();
          if (!c.confirmed) await confirmNow(c);
        });
      }
    }

    // Closing: wait until nothing of theirs is open; a new order on another basket cancels it.
    async function closing() {
      const since = await step.do("closing since", () => env.now());
      for (;;) {
        const open = await step.do("open baskets", () => openBaskets());
        if (open.length === 0) {
          await step.do("erase", () => env.call("accounts.erase", { email }, `erase:${email}:${gen}`));
          await step.do("account-closed mail", () =>
            env.call("mail.send", { to: email, kind: "account-closed", basket: null, data: {} }, `account-closed:${email}:${gen}`),
          );
          await step.do("forget", () => {
            for (const l of live()) db.put("links", l.id, { ...l, dead: true });
            db.delete("customers", email);
            db.put("gens", email, { n: gen + 1 });
          });
          return "end";
        }
        const ev = await step.waitForEvent("closing", {
          type: ["order.closed", "basket.order"],
          match: (pl, e) => e.type === "order.closed" || (e.at >= since && pl.email === email && !open.includes(pl.basket)),
          timeout: WAIT,
        });
        if (ev && ev.type === "basket.order") return "stay";
      }
    }

    let ev = event;
    for (;;) {
      if (ev) {
        if (ev.type === "customer.closeAccount") {
          if ((await closing()) === "end") return;
        } else await onEvent(ev);
      }
      ev = await step.waitForEvent("next", { type: ACCOUNT_TYPES, timeout: WAIT });
    }
  },

  // ----------------------------------------------------------------- basket
  async basket(event, step, env) {
    const { db } = env;
    const b = event.payload.basket;
    const fresh = () => ({
      id: b, phase: "open", items: [], lastTouch: event.at, owner: null, wish: false,
      attempt: 1, reqs: [], firstReq: null, paid: null, total: 0, hold: null,
      parcel: null, order: null, deliveredAt: null, closedSent: false,
    });
    const read = () => db.get("baskets", b) ?? fresh();
    const put = (r) => db.put("baskets", b, r);
    const pay = (p) => db.get("payments", p);
    const confirmedCustomer = (email) => !!db.get("customers", email)?.confirmed;
    const onWay = (x) => x.phase === "shipping" || x.phase === "out";
    const act = (name, fn) => step.do(name, fn);
    // Inside a step only: the order is closed for them; tell the account run.
    const emitClosed = (x) =>
      x.owner && env.emit("order.closed", { email: x.owner, basket: b }, `closed:${b}:${x.phase}:${env.now()}`);
    // Inside a step only: give the money of payment p back, with a mail.
    const giveBack = async (x, p) => {
      const row = pay(p);
      await env.call("payments.refund", { payment: p, amount: row.amount }, `refund:${p}`);
      await env.call("mail.send", { to: x.owner, kind: "money-back", basket: b, data: {} }, `money-back:${b}:${p}`);
    };

    // Inside a step only: ask the warehouse; sends goods-short when it is short.
    const hold = async (x) => {
      const h = await env.call("warehouse.hold", { basket: b, items: lines(x.items) }, `hold:${b}:${x.attempt}`);
      if (!h.ok) {
        await env.call("mail.send", { to: x.owner, kind: "goods-short", basket: b, data: { missing: h.missing } }, `goods-short:${b}:${x.attempt}`);
      }
      return h;
    };

    // Ask the payment company for the money of the basket (a new request).
    async function requestPayment() {
      await act(`request ${read().reqs.length + 1}`, async () => {
        const r = read();
        const n = r.reqs.length + 1;
        const total = sumOf(r.items);
        const q = await env.call("payments.request", { basket: b, amount: total }, `pay:${b}:${n}`);
        db.put("payments", q.payment, { id: q.payment, basket: b, amount: total, status: "requested" });
        put({ ...r, reqs: [...r.reqs, q.payment], firstReq: r.firstReq ?? env.now(), total });
      });
    }

    // Inside a step only: the order is written, the courier booked, the mails sent.
    const placeOrder = async (x, p) => {
      const o = await env.call("orders.write", { basket: b, email: x.owner, amount: pay(p).amount, payment: p }, `order:${b}`);
      const c = await env.call("courier.book", { basket: b, order: o.order }, `book:${b}`);
      await env.call("mail.send", { to: x.owner, kind: "order-confirmed", basket: b, data: {} }, `order-confirmed:${b}`);
      db.put("parcels", c.parcel, { id: c.parcel, basket: b });
      put({ ...x, phase: "shipping", paid: p, order: o.order, parcel: c.parcel, closedSent: false });
    };

    // Stop the requests that are still open. A stop that is refused "already confirmed" means the money is in.
    async function stopOpen() {
      for (const p of read().reqs) {
        if (pay(p)?.status !== "requested") continue;
        const s = await act(`stop ${p}`, async () => {
          if (pay(p)?.status !== "requested") return "skip";
          const q = await env.call("payments.stop", { payment: p }, `stop:${p}`);
          if (q.ok) {
            db.put("payments", p, { ...pay(p), status: "stopped" });
            return "stopped";
          }
          return q.code === "already-confirmed" ? "confirmed" : "kept";
        });
        if (s === "confirmed") await confirm(p);
      }
    }

    // Goods, payment and order when the basket is wanted and its owner is confirmed.
    async function tryOrder() {
      const r = read();
      if (r.phase !== "open" || !r.wish || !r.owner || !confirmedCustomer(r.owner)) return;
      const held = await act(`hold ${r.attempt}`, async () => {
        const x = read();
        if (x.phase !== "open" || !x.wish || !x.owner || !confirmedCustomer(x.owner)) return false;
        const h = await hold(x);
        if (!h.ok) {
          put({ ...x, wish: false, attempt: x.attempt + 1 });
          return false;
        }
        put({ ...x, phase: "held", hold: h.hold, wish: false, closedSent: false });
        return true;
      });
      if (held) await requestPayment();
    }

    // Money (confirmed) for payment p. Confirmed is final, whatever else was said.
    async function confirm(p) {
      const decision = await act(`confirm ${p}`, async () => {
        const row = pay(p);
        if (!row) return "none";
        db.put("payments", p, { ...row, status: "confirmed" });
        const r = read();
        if (r.paid === p) return "again";
        if (r.paid) return "second";
        if (r.phase === "held") return "order";
        if (r.phase === "dropped" || r.phase === "cancelled") return "late";
        return "second";
      });
      if (decision === "second") {
        await act(`refund second ${p}`, async () => giveBack(read(), p));
      } else if (decision === "order") {
        await act(`order ${p}`, async () => placeOrder(read(), p));
        await stopOpen();
      } else if (decision === "late") {
        // The money came after we gave up or they cancelled: ask the warehouse again.
        const ok = await act(`rehold ${p}`, async () => {
          const x = read();
          const h = await hold(x);
          if (h.ok) {
            put({ ...x, phase: "held", hold: h.hold, closedSent: false });
            return true;
          }
          put({ ...x, attempt: x.attempt + 1 });
          await giveBack(x, p);
          return false;
        });
        if (ok) await act(`order late ${p}`, async () => placeOrder(read(), p));
        if (ok) await stopOpen();
      }
    }

    // A request was rejected: a new request, or give up after the third rejection.
    async function rejected(p) {
      const changed = await act(`rejected ${p}`, async () => {
        const row = pay(p);
        if (!row || row.status !== "requested") return false;
        db.put("payments", p, { ...row, status: "rejected" });
        return true;
      });
      if (!changed) return;
      const r = read();
      if (r.phase !== "held") return;
      const count = r.reqs.filter((x) => pay(x)?.status === "rejected").length;
      if (count >= 3) return giveUp();
      await act(`payment-rejected ${p}`, () =>
        env.call("mail.send", { to: r.owner, kind: "payment-rejected", basket: b, data: {} }, `payment-rejected:${b}:${p}`),
      );
      await requestPayment();
    }

    // Give up on the money: stop what is open, free the goods, send order-dropped.
    async function giveUp() {
      await stopOpen();
      await act("drop", async () => {
        const x = read();
        if (x.phase !== "held" || x.paid) return;
        await env.call("warehouse.free", { hold: x.hold }, `free:${x.hold}`);
        await env.call("mail.send", { to: x.owner, kind: "order-dropped", basket: b, data: {} }, `order-dropped:${b}`);
        await emitClosed(x);
        put({ ...x, phase: "dropped", hold: null, attempt: x.attempt + 1, closedSent: true });
      });
    }

    async function paymentNotice(p, says) {
      if (says === "confirmed") return confirm(p);
      if (says === "rejected") return rejected(p);
    }

    async function courierNotice(parcel, says) {
      await act(`courier ${says}`, async () => {
        const x = read();
        if (says === "collected" && x.phase === "shipping") {
          await env.call("mail.send", { to: x.owner, kind: "on-its-way", basket: b, data: {} }, `on-its-way:${b}`);
          put({ ...x, phase: "out" });
        } else if (says === "delivered" && onWay(x)) {
          put({ ...x, phase: "delivered", deliveredAt: env.now(), closedSent: false });
        } else if (says === "undeliverable" && onWay(x)) {
          await giveBack(x, x.paid);
          await emitClosed(x);
          put({ ...x, phase: "returned", closedSent: true });
        }
      });
    }

    async function returned() {
      await act("returned", async () => {
        const x = read();
        if (onWay(x) || (x.phase === "delivered" && env.now() - x.deliveredAt <= RETURN_WINDOW)) {
          await giveBack(x, x.paid);
          await emitClosed(x);
          put({ ...x, phase: "returned", closedSent: true });
        } else if (x.phase === "delivered") {
          await env.call("mail.send", { to: x.owner, kind: "return-refused", basket: b, data: {} }, `return-refused:${b}`);
          put({ ...x, phase: "refused", closedSent: true });
        }
      });
    }

    async function cancel() {
      if (read().phase === "open") {
        await act("forget the wish", () => put({ ...read(), wish: false }));
        return;
      }
      if (read().phase === "held") await stopOpen();
      const r = read();
      if (r.phase === "held") {
        await act("cancel before money", async () => {
          const x = read();
          if (x.phase !== "held" || x.paid) return;
          await env.call("warehouse.free", { hold: x.hold }, `free:${x.hold}`);
          await env.call("mail.send", { to: x.owner, kind: "cancelled", basket: b, data: {} }, `cancelled:${b}`);
          await emitClosed(x);
          put({ ...x, phase: "cancelled", hold: null, attempt: x.attempt + 1, closedSent: true });
        });
      } else if (r.phase === "shipping") {
        await act("cancel after money", async () => {
          const x = read();
          if (x.phase !== "shipping") return;
          const q = await env.call("courier.recall", { parcel: x.parcel }, `recall:${x.parcel}`);
          if (!q.ok) {
            await env.call("mail.send", { to: x.owner, kind: "too-late", basket: b, data: {} }, `too-late:${b}`);
            return;
          }
          await giveBack(x, x.paid);
          await env.call("warehouse.free", { hold: x.hold }, `free:${x.hold}`);
          await env.call("mail.send", { to: x.owner, kind: "cancelled", basket: b, data: {} }, `cancelled:${b}`);
          await emitClosed(x);
          put({ ...x, phase: "cancelled", hold: null, closedSent: true });
        });
      } else if (r.phase === "out" || r.phase === "delivered") {
        await act("too late", async () => {
          const x = read();
          await env.call("mail.send", { to: x.owner, kind: "too-late", basket: b, data: {} }, `too-late:${b}`);
        });
      }
    }

    async function handle(ev) {
      const p = ev.payload;
      switch (ev.type) {
        case "basket.changed":
          return act("changed", async () => {
            const r = read();
            if (r.phase === "open") put({ ...r, items: p.items ?? [], lastTouch: env.now() });
          });
        case "basket.order":
          return act("order press", async () => {
            const r = read();
            if (r.phase !== "open") return;
            put({ ...r, wish: true, lastTouch: env.now(), owner: r.owner ?? p.email ?? null });
          });
        case "customer.registered":
        case "customer.signedIn":
          return act(`claim ${ev.type}`, async () => {
            const r = read();
            if (r.owner || !p.email) return;
            if (ev.type === "customer.registered" && confirmedCustomer(p.email)) return;
            put({ ...r, owner: p.email });
          });
        case "customer.cancelled":
          return cancel();
        case "payment.notice":
          return paymentNotice(p.payment, p.says);
        case "courier.notice":
          return courierNotice(p.parcel, p.says);
        case "warehouse.returned":
          return returned();
        default:
          return;
      }
    }

    // When a wait runs out: the basket expires, the give-up, or the return window closes.
    async function onDeadline() {
      const x = read();
      if (x.phase === "open") {
        await act("expire", () => put({ ...read(), phase: "gone" }));
      } else if (x.phase === "held") {
        await giveUp();
      } else if (x.phase === "delivered") {
        await act("window closed", async () => {
          const y = read();
          if (y.phase !== "delivered" || y.closedSent) return;
          await emitClosed(y);
          put({ ...y, closedSent: true });
        });
      }
    }

    const deadline = (x) => {
      if (x.phase === "open") return x.lastTouch + BASKET_KEEP;
      if (x.phase === "held") return (x.firstReq ?? x.lastTouch) + GIVE_UP_AFTER;
      if (x.phase === "delivered" && !x.closedSent) return x.deliveredAt + RETURN_WINDOW;
      return undefined;
    };

    let ev = event;
    for (;;) {
      if (ev) {
        await handle(ev);
        await tryOrder();
      }
      const r = read();
      if (r.phase === "gone") return;
      const until = deadline(r);
      ev = await step.waitForEvent("next", {
        type: BASKET_TYPES,
        ...(until === undefined ? { timeout: WAIT } : { until }),
      });
      if (!ev) await onDeadline();
    }
  },
};
