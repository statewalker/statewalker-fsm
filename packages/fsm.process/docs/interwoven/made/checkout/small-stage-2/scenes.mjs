// scenes.mjs: the inside of each scene of play.json.
// Each scene says who is on stage (cast) and does its calls and its keeps (play).
// The moves, the cues' names and the outcomes' contracts are in play.json.

const DAY = 864e5;
const OPEN = ["paying", "paid", "onWay", "delivered"];

// ---- helpers ----------------------------------------------------------------

// the first customer to have claimed a basket owns it
function ownerOf(basket, find) {
  let best;
  for (const c of find("customer", (x) => (x.claims ?? []).some((k) => k.basket === basket))) {
    const at = c.claims.find((k) => k.basket === basket).at;
    if (!best || at < best.at) best = { c, at };
  }
  return best?.c;
}

const owns = (basket, email, find) => ownerOf(basket, find)?.id === email;

// the claims a customer gets with a basket in hand: nothing if it is no basket,
// it is already theirs, or somebody else had it first
function withClaim(customer, basket, at, find) {
  if (!basket) return undefined;
  const claims = customer.claims ?? [];
  if (claims.some((k) => k.basket === basket)) return undefined;
  if (ownerOf(basket, find)) return undefined;
  return [...claims, { basket, at }];
}

// the order starts for every asking basket of this person (and the one in hand, if it is theirs now)
function startCues(email, find, extra) {
  return find("basket", (x) => x.state === "asking")
    .filter((x) => (extra !== undefined && x.id === extra) || owns(x.id, email, find))
    .map((x) => ({ cue: "order.start", payload: { id: x.id } }));
}

const amountOf = (items) => items.reduce((sum, l) => sum + l.price * l.qty, 0);
const lines = (items) => (items ?? []).map(({ sku, qty }) => ({ sku, qty }));
const leave = (email) => ({ cue: "customer.leaveCheck", payload: { id: email } });

const openOrders = (email, find) => find("order", (o) => o.email === email && OPEN.includes(o.state)).length > 0;

const mail = (call, to, kind, basket, data = {}) => call("mail.send", { to, kind, basket, data });

// the courier books the parcel of a paid order; returns its id
async function book(call, b, email, amount, provider) {
  await call("orders.write", { basket: b, email, amount, payment: provider });
  const parcel = await call("courier.book", { basket: b, order: `o-${b}` });
  await mail(call, email, "order-confirmed", b);
  return parcel.parcel;
}

// the account is erased: the last mail says so
async function closeNow(email, call, outcome) {
  await call("accounts.erase", { email });
  await mail(call, email, "account-closed", null);
  return {
    outcome,
    keeps: { customer: { name: null, token: null, linkAt: null, claims: [] } },
  };
}

// ---- basket ------------------------------------------------------------------

export const BasketChanged = {
  cast: ({ event }) => ({ basket: event.payload.basket }),
  play({ event, may, now }) {
    const outcome = may[0];
    if (outcome === "ignored") return { outcome };
    const items = event.payload.items ?? [];
    // new lines may be what an order was waiting for
    const cues = outcome === "updates" ? [{ cue: "order.start", payload: { id: event.payload.basket } }] : [];
    return {
      outcome,
      keeps: { basket: { items, amount: amountOf(items), expiresAt: now() + 3 * DAY } },
      cues,
    };
  },
};

export const LapseBasket = {
  cast: ({ event }) => ({ basket: event.payload.id }),
  play: ({ may }) => ({ outcome: may[0] }),
};

export const BasketOrdered = {
  cast: ({ event, find }) => {
    const owner = ownerOf(event.payload.basket, find);
    return {
      basket: event.payload.basket,
      customer: owner?.id ?? event.payload.email ?? undefined,
    };
  },
  play({ event, on, may, now, find }) {
    const b = event.payload.basket;
    let outcome = may[0];
    if (outcome === "ignored") return { outcome };
    // a closing account stays closing unless its owner, signed in, presses Order
    if (may.includes("stays")) {
      const signedInOwner = event.payload.email && event.payload.email === on.customer.id;
      outcome = signedInOwner ? "stays" : "goesLeaving";
    }
    const keeps = { basket: { expiresAt: now() + 3 * DAY } };
    if (on.customer.state !== "-") {
      const claims = withClaim(on.customer, b, now(), find);
      if (claims) keeps.customer = { claims };
    }
    return { outcome, keeps, cues: [{ cue: "order.start", payload: { id: b } }] };
  },
};

// the order goes on: goods held, then one money request; or goods short, back to filling
export const Start = {
  cast: ({ event, find, get }) => {
    const b = event.payload.id;
    const owner = ownerOf(b, find);
    const requests = get("order", b).requests ?? 0;
    return { basket: b, customer: owner?.id, order: b, payment: `${b}#${requests + 1}` };
  },
  async play({ on, may, call, now }) {
    if (!may.includes("goes") && !may.includes("short") && !may.includes("noLines")) return { outcome: may[0] };
    const b = on.basket.id;
    const email = on.customer.id;
    const items = lines(on.basket.items);
    // an order before the first change: nothing is held or asked; the change will cue it again
    if (items.length === 0) return { outcome: "noLines" };
    const hold = await call("warehouse.hold", { basket: b, items });
    if (!hold.ok) {
      // the same goods short, for the same lines, is not mailed twice
      const shortFor = JSON.stringify({ items, missing: hold.missing });
      if (on.basket.shortFor !== shortFor) await mail(call, email, "goods-short", b, { missing: hold.missing });
      return { outcome: "short", keeps: { basket: { shortFor } } };
    }
    const req = await call("payments.request", { basket: b, amount: on.basket.amount });
    return {
      outcome: "goes",
      keeps: {
        order: {
          email,
          amount: on.basket.amount,
          items,
          requests: 1,
          payment: on.payment.id,
          hold: hold.hold,
          giveUpAt: now() + 4 * DAY,
          refusedSent: false,
        },
        payment: { provider: req.payment, amount: on.basket.amount },
      },
    };
  },
};

// the customer cancels: whatever is open is stopped, given back, or too late
export const CancelOrder = {
  cast: ({ event, get }) => {
    const b = event.payload.basket;
    const o = get("order", b);
    return { basket: b, order: b, payment: o.payment, parcel: b };
  },
  async play({ on, may, call }) {
    const b = on.basket.id;
    const email = on.order.email;
    const amount = on.order.amount;
    if (may.includes("forget")) return { outcome: "forget" };
    if (may.includes("nothingToCancel")) return { outcome: "nothingToCancel" };
    if (may.includes("nothingLeft")) return { outcome: "nothingLeft" };
    if (may.includes("tooLate")) {
      // cancelling twice is cancelling once: too-late goes out only the first time
      if (on.order.tooLateSent) return { outcome: "tooLate" };
      await mail(call, email, "too-late", b);
      return { outcome: "tooLate", keeps: { order: { tooLateSent: true } } };
    }
    if (may.includes("cancelRejected")) {
      // the last request was rejected and none is open: nothing to stop or give back
      await call("warehouse.free", { hold: on.order.hold });
      await mail(call, email, "cancelled", b);
      return { outcome: "cancelRejected", cues: [leave(email)] };
    }
    if (may.includes("stopped") || may.includes("moneyFirst")) {
      const r = await call("payments.stop", { payment: on.payment.provider });
      await call("warehouse.free", { hold: on.order.hold });
      if (r.ok) {
        await mail(call, email, "cancelled", b);
        return { outcome: "stopped", cues: [leave(email)] };
      }
      // the money is confirmed already: it goes back, and cancelled says so
      await call("payments.refund", { payment: on.payment.provider, amount });
      await mail(call, email, "cancelled", b);
      return { outcome: "moneyFirst", cues: [leave(email)] };
    }
    if (may.includes("cancelPaid") || may.includes("tooLateCollected")) {
      const r = await call("courier.recall", { parcel: on.parcel.ref });
      if (r.ok) {
        await call("payments.refund", { payment: on.payment.provider, amount });
        await call("warehouse.free", { hold: on.order.hold });
        await mail(call, email, "cancelled", b);
        return { outcome: "cancelPaid", cues: [leave(email)] };
      }
      await mail(call, email, "too-late", b);
      return { outcome: "tooLateCollected", keeps: { order: { tooLateSent: true } } };
    }
    throw new Error(`cancel: no branch for ${may.join(", ")}`);
  },
};

// ---- customer ----------------------------------------------------------------

export const Registered = {
  cast: ({ event }) => ({ customer: event.payload.email }),
  async play({ event, on, now, call, find }) {
    const c = on.customer;
    const email = c.id;
    if (c.state === "confirmed" || c.state === "leaving") {
      await mail(call, email, "already-registered", null);
      return { outcome: "already" };
    }
    // tokens come from the count of links, not from the event, so they never repeat
    const links = (c.links ?? 0) + 1;
    const token = `${email}/${links}`;
    await mail(call, email, "confirm-address", null, { token });
    const claims = withClaim(c, event.payload.basket, now(), find) ?? c.claims ?? [];
    return {
      outcome: c.state === "unconfirmed" ? "again" : "fresh",
      keeps: { customer: { name: event.payload.name, token, linkAt: now(), links, claims } },
    };
  },
};

export const LinkClicked = {
  cast: ({ event, find }) => {
    if (!event.payload.token) return null;
    const [c] = find("customer", (x) => x.token === event.payload.token && x.state !== "erased");
    return c ? { customer: c.id } : null;
  },
  async play({ event, on, now, call, find }) {
    const c = on.customer;
    if (c.state !== "unconfirmed") return { outcome: "again" };
    if (now() - c.linkAt <= DAY) return { outcome: "confirmed", cues: startCues(c.id, find) };
    const links = (c.links ?? 0) + 1;
    const token = `${c.id}/${links}`;
    await mail(call, c.id, "confirm-address", null, { token });
    return { outcome: "relinked", keeps: { customer: { token, linkAt: now(), links } } };
  },
};

export const SignedIn = {
  cast: ({ event }) => ({ customer: event.payload.email }),
  play({ event, on, now, find }) {
    const c = on.customer;
    const b = event.payload.basket ?? undefined;
    if (c.state === "-" || c.state === "erased") return { outcome: "unknown" };
    const claims = withClaim(c, b, now(), find);
    const keeps = claims ? { customer: { claims } } : {};
    const mine = b !== undefined && (claims !== undefined || owns(b, c.id, find));
    return {
      outcome: c.state === "leaving" ? "inLeaving" : c.state === "unconfirmed" ? "inUnconfirmed" : "in",
      keeps,
      cues: startCues(c.id, find, mine ? b : undefined),
    };
  },
};

export const AccountClose = {
  cast: ({ event }) => ({ customer: event.payload.email }),
  async play({ on, find, call }) {
    const c = on.customer;
    const open = openOrders(c.id, find);
    if (c.state === "confirmed") return open ? { outcome: "leave" } : closeNow(c.id, call, "erase");
    if (c.state === "leaving") return open ? { outcome: "stillLeaving" } : closeNow(c.id, call, "eraseLeaving");
    return { outcome: "idle" };
  },
};

export const LeaveCheck = {
  cast: ({ event }) => ({ customer: event.payload.id }),
  async play({ on, find, call }) {
    const c = on.customer;
    if (c.state !== "leaving") return { outcome: "notLeaving" };
    if (openOrders(c.id, find)) return { outcome: "wait" };
    return closeNow(c.id, call, "erase");
  },
};

// ---- payment -----------------------------------------------------------------

export const PaymentNotice = {
  cast: ({ event, find }) => {
    const [p] = find("payment", (x) => x.provider === event.payload.payment);
    if (!p) return null;
    const b = p.id.slice(0, p.id.lastIndexOf("#"));
    return { payment: p.id, order: b, parcel: b };
  },
  async play({ event, on, may, call, find }) {
    const says = event.payload.says;
    const pay = on.payment;
    const ord = on.order;
    const b = ord.id;
    const email = ord.email;
    const refund = () => call("payments.refund", { payment: pay.provider, amount: ord.amount });
    const moneyBack = () => mail(call, email, "money-back", b);

    if (says === "confirmed") {
      if (pay.state === "confirmed" || pay.state === "returned") return { outcome: "noted" };
      if (ord.state === "paying") {
        // a newer request still open is stopped; what the company will not stop is left to its notice
        const crowd = [];
        const refused = [];
        const others = find("payment", (x) => x.id.startsWith(`${b}#`) && x.state === "open" && x.id !== pay.id);
        for (const x of others) {
          const r = await call("payments.stop", { payment: x.provider });
          if (r.ok) crowd.push({ move: "payment.stop", id: x.id });
          else refused.push(x);
        }
        const parcel = await book(call, b, email, ord.amount, pay.provider);
        // a request the company will not stop is confirmed already: its notice is taken as come
        const cues = refused.map((x) => ({ cue: "payment.notice", payload: { payment: x.provider, says: "confirmed" } }));
        return { outcome: "paid", keeps: { order: { payment: pay.id }, parcel: { ref: parcel } }, crowd, cues };
      }
      if (ord.state === "dropped") {
        const h = await call("warehouse.hold", { basket: b, items: ord.items });
        if (h.ok) {
          const parcel = await book(call, b, email, ord.amount, pay.provider);
          return {
            outcome: "paidLate",
            keeps: { order: { payment: pay.id, hold: h.hold }, parcel: { ref: parcel } },
          };
        }
        await refund();
        await moneyBack();
        return { outcome: "paidLateShort", cues: [leave(email)] };
      }
      if (ord.state === "cancelled") {
        await refund();
        await moneyBack();
        return { outcome: "paidCancelled", cues: [leave(email)] };
      }
      // paid, on its way, delivered, kept or refunded already: a second payment goes back
      await refund();
      await moneyBack();
      return { outcome: "paidTwice" };
    }

    if (says === "rejected") {
      if (pay.state !== "open") return { outcome: "noted" };
      if (ord.state === "paying") {
        if ((ord.requests ?? 0) < 3) {
          await mail(call, email, "payment-rejected", b);
          return { outcome: "rejectTry", cues: [{ cue: "payment.again", payload: { id: b } }] };
        }
        await call("warehouse.free", { hold: ord.hold });
        await mail(call, email, "order-dropped", b);
        return { outcome: "rejectGiveUp", cues: [leave(email)] };
      }
      return { outcome: "rejectOff" };
    }

    if (says === "authorised" && pay.state === "open") return { outcome: "authorised" };
    return { outcome: "noted" };
  },
};

// a rejected request is followed by a new one, while the order is still paying
export const ReRequest = {
  cast: ({ event, get }) => {
    const b = event.payload.id;
    const o = get("order", b);
    if (o.state === "-") return null;
    return { order: b, payment: `${b}#${(o.requests ?? 0) + 1}` };
  },
  async play({ on, call }) {
    if (on.order.state !== "paying") return { outcome: "gone" };
    if (on.payment.state !== "-") return { outcome: "already" };
    const r = await call("payments.request", { basket: on.order.id, amount: on.order.amount });
    return {
      outcome: "again",
      keeps: {
        order: { requests: (on.order.requests ?? 0) + 1, payment: on.payment.id },
        payment: { provider: r.payment, amount: on.order.amount },
      },
    };
  },
};

// four days without money: the open request is stopped, unless the money is already ours
export const GiveUp = {
  cast: ({ event, get }) => {
    const o = get("order", event.payload.id);
    if (o.state === "-") return null;
    return { order: o.id, payment: o.payment };
  },
  async play({ on, call }) {
    const b = on.order.id;
    const email = on.order.email;
    const pay = on.payment;
    if (on.order.state === "paying" && pay.state === "open") {
      const r = await call("payments.stop", { payment: pay.provider });
      if (!r.ok) {
        return {
          outcome: "stopRefused",
          cues: [{ cue: "payment.notice", payload: { payment: pay.provider, says: "confirmed" } }],
        };
      }
      await call("warehouse.free", { hold: on.order.hold });
      await mail(call, email, "order-dropped", b);
      return { outcome: "stopped", cues: [leave(email)] };
    }
    if (on.order.state === "paying" && pay.state === "rejected") {
      await call("warehouse.free", { hold: on.order.hold });
      await mail(call, email, "order-dropped", b);
      return { outcome: "droppedRejected", cues: [leave(email)] };
    }
    return { outcome: "settled" };
  },
};

// ---- order's end and the courier --------------------------------------------

export const WindowEnds = {
  cast: ({ event }) => ({ order: event.payload.id }),
  play({ on }) {
    if (on.order.state !== "delivered") return { outcome: "nothing" };
    return { outcome: "keep", cues: [leave(on.order.email)] };
  },
};

export const CourierNotice = {
  cast: ({ event, find, get }) => {
    const [p] = find("parcel", (x) => x.ref === event.payload.parcel);
    if (!p) return null;
    return { parcel: p.id, order: p.id, payment: get("order", p.id).payment };
  },
  async play({ event, on, now, call }) {
    const says = event.payload.says;
    const par = on.parcel.state;
    const ord = on.order.state;
    const email = on.order.email;
    const b = on.order.id;
    const repeat = { outcome: "collectedRepeat" };
    const parcelOpen = par === "booked" || par === "collected";
    const orderPaid = ord === "paid" || ord === "onWay";
    const orderGone = ord === "dropped" || ord === "cancelled" || ord === "refunded";

    if (says === "collected") {
      if (par === "booked" && ord === "paid") {
        await mail(call, email, "on-its-way", b);
        return { outcome: "collected" };
      }
      return repeat;
    }
    if (says === "delivered" && parcelOpen) {
      if (orderPaid) {
        return { outcome: "delivered", keeps: { order: { windowEnds: now() + 14 * DAY } } };
      }
      if (orderGone) return { outcome: "deliveredAfterMoney" };
    }
    if (says === "undeliverable" && parcelOpen) {
      if (orderPaid) {
        await call("payments.refund", { payment: on.payment.provider, amount: on.order.amount });
        await mail(call, email, "money-back", b);
        return { outcome: "lost", cues: [leave(email)] };
      }
      if (orderGone) return { outcome: "lostAfterMoney" };
    }
    return repeat;
  },
};

export const WarehouseReturned = {
  cast: ({ event, get }) => {
    const o = get("order", event.payload.basket);
    return o.state === "-" ? null : { order: o.id, payment: o.payment };
  },
  async play({ on, now, call }) {
    const o = on.order;
    const email = o.email;
    const b = o.id;
    const refund = async () => {
      await call("payments.refund", { payment: on.payment.provider, amount: o.amount });
      await mail(call, email, "money-back", b);
    };
    if (o.state === "paid" || o.state === "onWay") {
      await refund();
      return { outcome: "moneyBackEarly", cues: [leave(email)] };
    }
    if (o.state === "delivered" && now() < o.windowEnds) {
      await refund();
      return { outcome: "moneyBackInWindow", cues: [leave(email)] };
    }
    if (o.state === "delivered" || o.state === "kept") {
      if (o.refusedSent) return { outcome: "refuseAgain" };
      await mail(call, email, "return-refused", b);
      return { outcome: "refuseOnce", keeps: { order: { refusedSent: true } } };
    }
    return { outcome: "nothing" };
  },
};
