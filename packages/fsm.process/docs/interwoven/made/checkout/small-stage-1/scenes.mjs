// scenes.mjs: the inside of each scene. Each scene reads its own storylines
// (`on`, `get`, `find`) and calls outside systems (`call`); it returns the
// outcome it chose, the data it keeps, and the cues it gives. Moves are
// made by play.json, not here.

const DAY = 864e5;
const OPEN = ["asking", "paid", "collected", "delivered"];

const sum = (items) => (items ?? []).reduce((s, l) => s + l.price * l.qty, 0);
const plain = (items) => (items ?? []).map((l) => ({ sku: l.sku, qty: l.qty }));
const mail = (call, to, kind, basket, data = {}) => call("mail.send", { to, kind, basket, data });
const pursue = (id) => ({ cue: "basket.pursue", payload: { id } });
const closingCheck = (email) => ({ cue: "person.closingCheck", payload: { id: email } });
const isOpenOrder = (find, email) =>
  find("order", (x) => x.email === email && OPEN.includes(x.state)).length > 0;

// A basket is begun by its first change, by an Order press, or by a claim.
export const BasketChanged = {
  cast: ({ event }) => ({ basket: event.payload.basket }),
  play({ event, on, now }) {
    const keep = { items: event.payload.items, keepUntil: now() + 3 * DAY };
    if (on.basket.state === "-") return { outcome: "began", keeps: { basket: keep } };
    if (on.basket.state === "filling" || on.basket.state === "wished")
      return { outcome: "changed", keeps: { basket: { ...keep, shortFor: null } }, cues: [pursue(on.basket.id)] };
    return { outcome: "ignored" };
  },
};

// Order was pressed. Pressing twice is the same as once. Owner: the first one kept.
export const Press = {
  cast: ({ event }) => ({ basket: event.payload.basket }),
  play({ event, on, now }) {
    const st = on.basket.state;
    if (st === "closed" || st === "thrown") return { outcome: "ignored" };
    const owner = on.basket.owner ?? event.payload.email ?? null;
    const outcome = st === "-" ? "begunWished" : st === "filling" ? "wished" : "wishedAgain";
    const keep = { owner, keepUntil: now() + 3 * DAY };
    if (st === "-") keep.items = null;
    return { outcome, keeps: { basket: keep }, cues: [pursue(on.basket.id)] };
  },
};

// A customer with a closing account who presses Order keeps the account.
// The reopened account's pressed basket goes on now; Press ran before the reopen may have.
export const ReopenOnOrder = {
  cast: ({ event }) => (event.payload.email ? { person: event.payload.email } : null),
  play({ event, on }) {
    if (on.person.state !== "closing") return { outcome: "stays" };
    return { outcome: "reopen", cues: [pursue(event.payload.basket)] };
  },
};

// Three days without a change or Order: the basket is thrown away silently.
export const BasketForget = {
  cast: ({ event }) => ({ basket: event.payload.id }),
};

// A wished basket goes on as soon as its owner is confirmed: hold the goods,
// or tell the customer what is short, or wait for items / the address.
export const Pursue = {
  cast({ event, get }) {
    const basket = event.payload.id;
    const owner = get("basket", basket).owner;
    if (!owner) return null;
    return { basket, person: owner, order: basket };
  },
  async play({ on, call }) {
    const b = on.basket;
    const items = b.items ?? [];
    if (b.state !== "wished") return { outcome: "nothing" };
    if (on.person.state === "closing") return { outcome: "waitReopen" };
    if (on.person.state !== "confirmed") return { outcome: "addressOpen" };
    if (items.length === 0) return { outcome: "itemsUnknown" };
    // The same lines already reported short: no new hold, no new mail.
    const key = JSON.stringify(plain(items));
    if (b.shortFor === key) return { outcome: "shortAgain" };
    const r = await call("warehouse.hold", { basket: b.id, items: plain(items) });
    if (!r.ok) {
      await mail(call, on.person.id, "goods-short", b.id, { missing: r.missing });
      return { outcome: "short", keeps: { basket: { shortFor: key } } };
    }
    return {
      outcome: "held",
      keeps: {
        order: { email: on.person.id, hold: r.hold, items: plain(items), amount: sum(items), attempts: 0 },
      },
      cues: [{ cue: "order.pay", payload: { id: b.id } }],
    };
  },
};

// One payment request. Its key is the basket and the attempt number.
export const Pay = {
  cast({ event, get }) {
    const b = event.payload.id;
    const n = (get("order", b).attempts ?? 0) + 1;
    return { order: b, basket: b, payment: `${b}/${n}` };
  },
  async play({ event, on, call, now }) {
    const id = event.payload.id;
    const o = on.order;
    if (o.state !== "asking") return { outcome: "notNow" };
    // Our own key per attempt: a retry is a new act, never the old answer.
    const r = await call("payments.request", { basket: id, amount: o.amount }, `request ${id}/${(o.attempts ?? 0) + 1}`);
    return {
      outcome: "request",
      keeps: {
        payment: { basket: id, company: r.payment, amount: o.amount },
        order: { attempts: (o.attempts ?? 0) + 1, giveUpAt: o.giveUpAt ?? now() + 4 * DAY },
      },
    };
  },
};

// We give up: goods free, order-dropped, open request stopped.
export const Drop = {
  cast: ({ event }) => ({ order: event.payload.id }),
  async play({ event, on, call }) {
    const id = event.payload.id;
    if (on.order.state !== "asking") return { outcome: "tooLate" };
    await call("warehouse.free", { hold: on.order.hold });
    await mail(call, on.order.email, "order-dropped", id);
    return {
      outcome: "dropped",
      cues: [{ cue: "payment.stopOpen", payload: { id } }, closingCheck(on.order.email)],
    };
  },
};

// Money confirmed: book the order once, or deal with late and second money.
export const Paid = {
  cast({ event, get }) {
    const order = event.payload.id;
    return { order, payment: event.payload.payment, person: get("order", order).email };
  },
  async play({ event, on, call }) {
    const id = event.payload.id;
    const o = on.order;
    const p = on.payment;
    // Once the account is closed, nothing more is mailed to it (account-closed was the last mail).
    const erased = on.person.state === "erased";
    const tell = (kind) => (erased ? null : mail(call, o.email, kind, id));
    const book = async () => {
      const w = await call("orders.write", { basket: id, email: o.email, amount: o.amount, payment: p.company });
      const c = await call("courier.book", { basket: id, order: w.order });
      await tell("order-confirmed");
      return { paidWith: p.id, orderId: w.order, parcel: c.parcel };
    };
    const refund = async () => {
      await call("payments.refund", { payment: p.company, amount: p.amount });
      await tell("money-back");
    };
    switch (o.state) {
      case "asking":
        return {
          outcome: "orderPaid",
          keeps: { order: await book() },
          cues: [{ cue: "payment.stopOpen", payload: { id } }],
        };
      case "dropped": {
        // An erased account gets no new order: the money goes back quietly.
        const r = erased ? { ok: false } : await call("warehouse.hold", { basket: id, items: o.items });
        if (r.ok) {
          const b = await book();
          return { outcome: "lateRevive", keeps: { order: { ...b, hold: r.hold } } };
        }
        await refund();
        return { outcome: "lateRefund", cues: [closingCheck(o.email)] };
      }
      case "cancelled":
        await refund();
        return { outcome: "cancelledRefund" };
      default:
        if (p.id === o.paidWith) return { outcome: "samePayment" };
        await refund();
        return { outcome: "secondPayment" };
    }
  },
};

// A notice from the payment company. The says decides, the state decides
// which outcome that means; confirmed is final.
export const Notice = {
  cast({ event, find }) {
    const [p] = find("payment", (x) => x.company === event.payload.payment);
    return p ? { payment: p.id } : null;
  },
  play({ event, on }) {
    const says = event.payload.says;
    const s = on.payment.state;
    const b = on.payment.basket;
    const pid = on.payment.id;
    if (says === "authorised")
      return { outcome: s === "asked" ? "authorisedNow" : "authorisedAgain" };
    if (says === "rejected") {
      if (s === "asked" || s === "authorised")
        return { outcome: "rejectedNow", cues: [{ cue: "payment.rejected", payload: { id: b, payment: pid } }] };
      return { outcome: "rejectedAgain" };
    }
    if (["asked", "authorised", "rejected", "stopped"].includes(s))
      return { outcome: "confirmedNow", cues: [{ cue: "payment.paid", payload: { id: b, payment: pid } }] };
    return { outcome: "confirmedAgain" };
  },
};

// A rejected request: ask again, or after the third give up.
export const Reject = {
  cast: ({ event }) => ({ order: event.payload.id, payment: event.payload.payment }),
  async play({ event, on, call }) {
    const id = event.payload.id;
    const o = on.order;
    const current = on.payment.id === `${id}/${o.attempts}`;
    if (o.state !== "asking" || !current) return { outcome: "ignored" };
    if ((o.attempts ?? 0) < 3) {
      await mail(call, o.email, "payment-rejected", id);
      return { outcome: "retry", cues: [{ cue: "order.pay", payload: { id } }] };
    }
    return { outcome: "giveUp", cues: [{ cue: "order.drop", payload: { id } }] };
  },
};

// Stop the open request. If the company says it is already confirmed, it is ours.
export const StopOpen = {
  cast({ event, find }) {
    const [p] = find("payment", (x) => x.basket === event.payload.id && (x.state === "asked" || x.state === "authorised"));
    return p ? { payment: p.id } : null;
  },
  async play({ event, on, call }) {
    const r = await call("payments.stop", { payment: on.payment.company });
    if (r.ok) return { outcome: "stopped" };
    return {
      outcome: "confirmedAnyway",
      cues: [{ cue: "payment.paid", payload: { id: event.payload.id, payment: on.payment.id } }],
    };
  },
};

// The courier's notices. Late, doubled or out of order are all handled.
export const Courier = {
  cast({ event, find }) {
    const [o] = find("order", (x) => x.parcel === event.payload.parcel);
    if (!o) return null;
    return { order: o.id, payment: o.paidWith ?? undefined };
  },
  async play({ event, on, call, now }) {
    const says = event.payload.says;
    const s = on.order.state;
    const o = on.order;
    if (says === "collected" && s === "paid") {
      await mail(call, o.email, "on-its-way", o.id);
      return { outcome: "onItsWay" };
    }
    if (says === "delivered" && (s === "paid" || s === "collected"))
      return { outcome: "deliveredNow", keeps: { order: { returnUntil: now() + 14 * DAY } } };
    if (says === "undeliverable" && (s === "paid" || s === "collected") && on.payment.state === "confirmed") {
      await call("payments.refund", { payment: on.payment.company, amount: on.payment.amount });
      await mail(call, o.email, "money-back", o.id);
      return { outcome: "refundUndeliverable", cues: [closingCheck(o.email)] };
    }
    return { outcome: "notNews" };
  },
};

// Goods came back: money back inside the window, return-refused once after it.
export const Return = {
  cast({ event, get }) {
    const o = get("order", event.payload.basket);
    return { order: event.payload.basket, payment: o.paidWith ?? undefined, person: o.email };
  },
  async play({ event, on, call }) {
    const s = on.order.state;
    const o = on.order;
    if (s === "paid") {
      // Goods back while still paid: the parcel must not also go out. A refused recall just means it went.
      await call("courier.recall", { parcel: o.parcel });
    }
    if (s === "paid" || s === "collected" || s === "delivered") {
      await call("payments.refund", { payment: on.payment.company, amount: on.payment.amount });
      await mail(call, o.email, "money-back", event.payload.basket);
      return { outcome: "moneyBack", cues: [closingCheck(o.email)] };
    }
    if (s === "kept") {
      // account-closed may already have been the last mail: then nothing more goes out.
      if (on.person.state !== "erased")
        await mail(call, o.email, "return-refused", event.payload.basket);
      return { outcome: "refuse" };
    }
    return { outcome: "nothing" };
  },
};

// The 14 days pass without a return.
export const WindowOver = {
  cast: ({ event }) => ({ order: event.payload.id }),
  play({ on }) {
    if (on.order.state !== "delivered") return { outcome: "stale" };
    return { outcome: "kept", cues: [closingCheck(on.order.email)] };
  },
};

// The customer cancels what they ordered with this basket.
export const Cancel = {
  cast({ event, get }) {
    const b = event.payload.basket;
    const o = get("order", b);
    const out = { basket: b };
    if (o.state !== "-") {
      out.order = b;
      if (o.paidWith) out.payment = o.paidWith;
    }
    return out;
  },
  async play({ event, on, call }) {
    const b = event.payload.basket;
    const o = on.order;
    const st = o.state;
    if (st === "-")
      return on.basket.state === "wished" ? { outcome: "unwish" } : { outcome: "nothingOrdered" };
    if (st === "asking") {
      await call("warehouse.free", { hold: o.hold });
      await mail(call, o.email, "cancelled", b);
      return {
        outcome: "cancelAsking",
        cues: [{ cue: "payment.stopOpen", payload: { id: b } }, closingCheck(o.email)],
      };
    }
    if (st === "paid") {
      const r = await call("courier.recall", { parcel: o.parcel });
      if (!r.ok) {
        // The refusal tells us the parcel is collected: the order says so, and too-late goes once.
        await mail(call, o.email, "too-late", b);
        return { outcome: "cancelPaidTooLate", keeps: { order: { tooLateSent: true } } };
      }
      await call("payments.refund", { payment: on.payment.company, amount: on.payment.amount });
      await call("warehouse.free", { hold: o.hold });
      await mail(call, o.email, "cancelled", b);
      return { outcome: "cancelPaidOk", cues: [closingCheck(o.email)] };
    }
    if (st === "collected" || st === "delivered" || st === "kept" || st === "refused") {
      if (o.tooLateSent) return { outcome: "tooLateAgain" };
      await mail(call, o.email, "too-late", b);
      return { outcome: "tooLate", keeps: { order: { tooLateSent: true } } };
    }
    return { outcome: "alreadyOver" };
  },
};

// A person registers. A confirmed address gets already-registered only.
export const Register = {
  cast: ({ event }) => ({ person: event.payload.email }),
  async play({ event, on, call, now }) {
    const email = event.payload.email;
    if (on.person.state === "confirmed" || on.person.state === "closing") {
      // Nobody gets the same mail twice: already-registered once per confirmed address.
      if (on.person.alreadyTold) return { outcome: "alreadyAgain" };
      await mail(call, email, "already-registered", null);
      return { outcome: "already", keeps: { person: { alreadyTold: true } } };
    }
    const token = `tk-${event.id}`;
    await mail(call, email, "confirm-address", null, { token });
    const cues = event.payload.basket
      ? [{ cue: "basket.claimed", payload: { id: event.payload.basket, email } }]
      : [];
    return {
      outcome: "fresh",
      keeps: { person: { name: event.payload.name, token, tokenUntil: now() + DAY, alreadyTold: false } },
      cues,
    };
  },
};

// A basket in the hand of a person who registered or signed in is theirs,
// unless somebody had it first.
export const ClaimBasket = {
  cast: ({ event }) => (event.payload.id ? { basket: event.payload.id } : null),
  play({ event, on, now }) {
    const st = on.basket.state;
    if (st === "-")
      return {
        outcome: "begun",
        keeps: { basket: { items: null, owner: event.payload.email, keepUntil: now() + 3 * DAY } },
        cues: [pursue(on.basket.id)],
      };
    if (st === "filling" || st === "wished")
      return {
        outcome: "claimed",
        keeps: { basket: { owner: on.basket.owner ?? event.payload.email } },
        cues: [pursue(on.basket.id)],
      };
    return { outcome: "theirs" };
  },
};

// A confirm-address link was clicked. A live link confirms; an old one gets a new link.
export const LinkClicked = {
  cast({ event, find }) {
    const [p] = find("person", (x) => x.token === event.payload.token);
    return p ? { person: p.id } : null;
  },
  async play({ event, on, call, now }) {
    if (on.person.state !== "unconfirmed") return { outcome: "nothing" };
    if (now() <= on.person.tokenUntil)
      return {
        outcome: "confirm",
        keeps: { person: { token: null, tokenUntil: null } },
        cues: [{ cue: "person.confirmed", payload: { email: on.person.id } }],
      };
    const token = `tk-${event.id}`;
    await mail(call, on.person.id, "confirm-address", null, { token });
    return { outcome: "renew", keeps: { person: { token, tokenUntil: now() + DAY } } };
  },
};

// The website says a person signed in. That proves the address.
export const SignedIn = {
  cast: ({ event }) => ({ person: event.payload.email }),
  play({ event, on }) {
    const st = on.person.state;
    const email = event.payload.email;
    const claim = event.payload.basket
      ? [{ cue: "basket.claimed", payload: { id: event.payload.basket, email } }]
      : [];
    if (st === "-" || st === "unconfirmed")
      return { outcome: "signedIn", cues: [...claim, { cue: "person.confirmed", payload: { email } }] };
    if (st === "erased") return { outcome: "signedInErased", cues: claim };
    return { outcome: "signedInAgain", cues: claim };
  },
};

// The address was just confirmed: every basket of theirs that waits for an order goes on.
export const ConfirmedPursue = {
  cast: ({ event }) => ({ person: event.payload.email }),
  play({ event, on, find }) {
    if (on.person.state !== "confirmed" && on.person.state !== "closing") return { outcome: "nothing" };
    const baskets = find("basket", (x) => x.owner === event.payload.email && x.state === "wished");
    return { outcome: "pursue", cues: baskets.map((x) => pursue(x.id)) };
  },
};

// The customer asks to close the account: now if nothing is open, else wait.
export const CloseAccount = {
  cast: ({ event }) => ({ person: event.payload.email }),
  async play({ on, call, find }) {
    const email = on.person.id;
    const st = on.person.state;
    if (st === "closing") return { outcome: "closingAgain" };
    if (st !== "confirmed") return { outcome: "notSignedIn" };
    if (isOpenOrder(find, email)) return { outcome: "closeLater" };
    await mail(call, email, "account-closed", null);
    await call("accounts.erase", { email });
    return { outcome: "closeNow" };
  },
};

// A closing account is erased as soon as nothing of theirs is open.
export const ClosingCheck = {
  cast: ({ event }) => ({ person: event.payload.id }),
  async play({ on, call, find }) {
    if (on.person.state !== "closing") return { outcome: "nothing" };
    if (isOpenOrder(find, on.person.id)) return { outcome: "waitOpen" };
    await mail(call, on.person.id, "account-closed", null);
    await call("accounts.erase", { email: on.person.id });
    return { outcome: "erase" };
  },
};
