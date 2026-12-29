// The inside of each scene of play.json.
const HOUR = 36e5;
const DAY = 24 * HOUR;

// ---- shared ----

const mail = (call, to, kind, basket, key, data = {}) => call("mail.send", { to, kind, basket, data }, key);
const free = (call, hold) => call("warehouse.free", { hold }, `free:${hold}`);

async function refund(call, payment, amount) {
  const r = await call("payments.refund", { payment, amount }, `refund:${payment}`);
  // Only ever asked for money we were told is ours; a refusal is tried again and then reported by the host.
  if (!r.ok) throw new Error(`refund of ${payment} refused: ${r.code}`);
}

async function moneyBack(call, email, basket, payment, amount) {
  await refund(call, payment, amount);
  await mail(call, email, "money-back", basket, `mail:money-back:${payment}`);
}

const stop = (call, payment) => call("payments.stop", { payment }, `stop:${payment}`);

// The money is in: the order is written and order-confirmed goes out, as always, whether the address is confirmed or not.
// Returns the order's id and what the scene keeps.
async function writeOrder(call, basket, order, payment, hold) {
  const { email, amount } = order;
  const written = await call("orders.write", { basket, email, amount, payment }, `write:${basket}`);
  await mail(call, email, "order-confirmed", basket, `mail:order-confirmed:${basket}`);
  return { id: written.order, keeps: { order: { order: written.order, payment, hold } } };
}

// The courier is booked. Only ever for a confirmed address. Returns what the scene keeps.
async function bookCourier(call, basket, orderId) {
  const booked = await call("courier.book", { basket, order: orderId }, `book:${basket}`);
  return { parcel: { courier: booked.parcel } };
}

const newLink = (now) => ({ token: globalThis.crypto.randomUUID(), linkUntil: now() + DAY });

// The basket in hand becomes theirs, if nobody had it first.
function claim(get, basket, email, now) {
  if (!basket) return [];
  const b = get("basket", basket);
  if (b.state === "-") return [{ move: "basket.meet", id: basket, keeps: { owner: email, items: [], touchedAt: now() } }];
  if (b.state === "open" && !b.owner) return [{ storyline: "basket", id: basket, keeps: { owner: email } }];
  return [];
}

// order.go for every wish of theirs, and for the basket in hand if it is becoming theirs.
function goCues(get, find, email, inHand) {
  const ids = new Set(find("basket", (b) => b.state === "open" && b.owner === email).map((b) => b.id));
  if (inHand && !get("basket", inHand).owner) ids.add(inHand);
  return [...ids].filter((id) => get("order", id).state === "wished").map((basket) => ({ cue: "order.go", payload: { basket } }));
}

// Paid orders of a person, whose address is now confirmed: their courier is booked.
const bookCues = (find, email) =>
  find("order", (o) => o.email === email && o.state === "paid").map((o) => ({ cue: "order.book", payload: { basket: o.id } }));

const review = (email) => ({ cue: "account.review", payload: { email } });
const byBasket = (event) => ({ order: event.payload.basket, parcel: event.payload.basket });

// ---- the basket and the wish ----

export const BasketChanged = {
  cast: ({ event }) => ({ basket: event.payload.basket, order: event.payload.basket }),
  async play({ event, on, may, now }) {
    if (!may.includes("noted")) return {};
    const { basket, items } = event.payload;
    const same = on.basket.state === "open" && JSON.stringify(on.basket.items) === JSON.stringify(items);
    return {
      keeps: same ? {} : { basket: { items, touchedAt: now() } },
      cues: [{ cue: "order.go", payload: { basket } }],
    };
  },
};

export const OrderPressed = {
  cast: ({ event }) => ({ basket: event.payload.basket, order: event.payload.basket }),
  async play({ event, on, may, now, get, find }) {
    if (!may.includes("wished")) return {};
    const { basket, email } = event.payload;
    const account = email ? get("account", email) : null;
    const crowd = [];
    const keeps = { touchedAt: now() };
    if (on.basket.state === "-") keeps.items = [];
    // A signed-in report about a closed account is from before the closing.
    if (account && account.state !== "closed") {
      if (account.state === "-" || account.state === "unconfirmed") crowd.push({ move: "account.prove", id: email });
      if (account.state === "confirmed/leaving") crowd.push({ move: "account.stay", id: email });
      if (!on.basket.owner) keeps.owner = email;
    }
    // Signing in may have confirmed them just now: their other wishes go on too.
    const signedIn = account && account.state !== "closed";
    const others = signedIn ? goCues(get, find, email).filter((c) => c.payload.basket !== basket) : [];
    const books = signedIn ? bookCues(find, email) : [];
    return { keeps: { basket: keeps }, crowd, cues: [{ cue: "order.go", payload: { basket } }, ...others, ...books] };
  },
};

export const OrderGoes = {
  cast({ event, get }) {
    const { basket } = event.payload;
    return { basket, order: basket, account: get("basket", basket).owner ?? undefined };
  },
  async play({ on, may, call, now }) {
    if (!may.includes("asked")) return {};
    const basket = on.basket.id;
    const email = on.account.id;
    const items = (on.basket.items ?? []).filter((i) => i.qty > 0);
    if (!items.length) return { outcome: "empty" };
    const tries = on.order.tries ?? 0;
    const wanted = items.map(({ sku, qty }) => ({ sku, qty }));
    const held = await call("warehouse.hold", { basket, items: wanted }, `hold:${basket}:${tries}`);
    if (!held.ok) {
      const about = JSON.stringify([wanted, held.missing]);
      await mail(call, email, "goods-short", basket, `mail:goods-short:${basket}:${about}`, { missing: held.missing });
      return { outcome: "short", keeps: { order: { tries: tries + 1 } } };
    }
    const amount = Math.round(items.reduce((sum, i) => sum + i.qty * i.price, 0) * 100) / 100;
    const asked = await call("payments.request", { basket, amount }, `pay:${basket}:1`);
    return {
      outcome: "asked",
      keeps: {
        order: { email, items, amount, hold: held.hold, payment: asked.payment, requests: 1, giveUpAt: now() + 4 * DAY, tries: tries + 1 },
      },
      crowd: [{ move: "payment.ask", id: asked.payment, keeps: { basket, amount } }],
    };
  },
};

export const BasketExpired = {
  cast({ event, get, now }) {
    const b = get("basket", event.payload.id);
    // It may have been touched while this cue waited.
    return b.state === "open" && now() >= b.touchedAt + 3 * DAY ? { basket: b.id, order: b.id } : null;
  },
};

// ---- the account ----

// A report carries no time and no number: its fingerprint tells a repeat, and holds no name after erasure.
async function fingerprint(...facts) {
  const bytes = new TextEncoder().encode(JSON.stringify(facts));
  return Buffer.from(await globalThis.crypto.subtle.digest("SHA-256", bytes)).toString("base64");
}

export const Registered = {
  cast: ({ event }) => ({ account: event.payload.email }),
  async play({ event, on, may, call, now, get, find }) {
    const { email, name, basket } = event.payload;
    const heard = (on.account.heard ?? []).filter((h) => now() - h.at < DAY);
    const mark = await fingerprint(email, name, basket);
    // Unconfirmed, a person who got no mail may register again soon: only a copy within a minute is a repeat.
    // Confirmed or closed, a late copy must not mail or bring back anybody: a day.
    const window = on.account.state === "unconfirmed" ? 60e3 : DAY;
    if (may.includes("heardBefore") && heard.some((h) => h.mark === mark && now() - h.at < window))
      return { outcome: "heardBefore" };
    if (may.includes("already")) {
      if (on.account.toldAt && now() - on.account.toldAt < DAY) return { outcome: "already" };
      await mail(call, email, "already-registered", null);
      return { outcome: "already", keeps: { account: { toldAt: now() } } };
    }
    return {
      outcome: "linkSent",
      keeps: { account: { name, ...newLink(now), heard: [...heard, { mark, at: now() }] } },
      crowd: claim(get, basket, email, now),
      // A basket in hand that is now theirs may have a wish waiting: it goes on, the address not yet confirmed.
      cues: [{ cue: "account.linkMade", payload: { email } }, ...goCues(get, find, email, basket)],
    };
  },
};

export const SendLink = {
  cast: ({ event }) => ({ account: event.payload.email }),
  async play({ on, call }) {
    const { id, token } = on.account;
    await mail(call, id, "confirm-address", null, `mail:confirm:${token}`, { token });
    return {};
  },
};

export const LinkClicked = {
  cast({ event, find }) {
    const account = find("account", (a) => a.token === event.payload.token)[0];
    return account ? { account: account.id } : {};
  },
  async play({ on, may, now, get, find }) {
    const email = on.account.id;
    if (on.account.state !== "unconfirmed") return { outcome: "dead" };
    if (!may.includes("confirmed")) return {};
    if (now() > on.account.linkUntil)
      return { outcome: "renewed", keeps: { account: newLink(now) }, cues: [{ cue: "account.linkMade", payload: { email } }] };
    return { outcome: "confirmed", cues: [...goCues(get, find, email), ...bookCues(find, email)] };
  },
};

export const SignedIn = {
  cast: ({ event }) => ({ account: event.payload.email }),
  async play({ event, may, now, get, find }) {
    if (may.includes("stale")) return {};
    const { email, basket } = event.payload;
    return { crowd: claim(get, basket, email, now), cues: [...goCues(get, find, email, basket), ...bookCues(find, email)] };
  },
};

export const CloseAsked = {
  cast: ({ event }) => ({ account: event.payload.email }),
  async play({ event, may, find }) {
    return may.includes("leaving") ? { cues: [review(event.payload.email), ...bookCues(find, event.payload.email)] } : {};
  },
};

const PARCEL_OPEN = ["booked", "collected", "delivered"];

export const AccountReview = {
  cast({ event, get, find }) {
    const email = event.payload.email ?? event.payload.id;
    const theirs = find("order", (o) => o.email === email && !o.orphaned);
    const open = theirs.find(
      (o) => o.state === "paying" || o.state === "paid" || (o.state === "bought" && PARCEL_OPEN.includes(get("parcel", o.id).state)),
    );
    const one = open ?? theirs[0];
    return one ? { account: email, order: one.id, parcel: one.id } : { account: email };
  },
  async play({ on, may, call, find }) {
    if (!may.some((o) => o.startsWith("closed"))) return {};
    const email = on.account.id;
    const nth = on.account.closures ?? 0;
    const baskets = find("basket", (b) => b.owner === email);
    await call("accounts.erase", { email }, `erase:${email}:${nth}`);
    await mail(call, email, "account-closed", null, `mail:account-closed:${email}:${nth}`);
    const crowd = [];
    for (const b of baskets) {
      const { state } = find("order", (o) => o.id === b.id)[0] ?? {};
      if (state === "wished" || state === "short") crowd.push({ move: "order.forget", id: b.id });
      crowd.push({ storyline: "basket", id: b.id, keeps: { owner: null } });
    }
    for (const o of find("order", (o) => o.email === email)) crowd.push({ storyline: "order", id: o.id, keeps: { orphaned: true } });
    return { keeps: { account: { closures: nth + 1, token: null, name: null, toldAt: null } }, crowd };
  },
};

// ---- money ----

export const PaymentNotice = {
  cast({ event, get }) {
    const payment = get("payment", event.payload.payment);
    if (payment.state === "-") return null;
    const { basket } = payment;
    return { payment: payment.id, order: basket, parcel: basket, account: get("order", basket).email };
  },
  async play({ event, on, call, now }) {
    const { says } = event.payload;
    const { payment, order, account } = on;
    const basket = order.id;
    const { email, amount, hold } = order;

    if (says === "authorised") return { outcome: "authorised" };
    if (payment.state === "paid" || payment.state === "returned") return { outcome: "oldNews" };

    if (says === "rejected") {
      if (payment.state !== "open") return { outcome: "lateRejection" };
      if (order.state !== "paying") return { outcome: "rejectedAfterEnd" };
      if (order.requests >= 3) {
        await free(call, hold);
        await mail(call, email, "order-dropped", basket, `mail:order-dropped:${basket}`);
        return { outcome: "gaveUp", cues: [review(email)] };
      }
      const n = order.requests + 1;
      await mail(call, email, "payment-rejected", basket, `mail:payment-rejected:${payment.id}`);
      const asked = await call("payments.request", { basket, amount }, `pay:${basket}:${n}`);
      return {
        outcome: "askedAgain",
        keeps: { order: { requests: n, payment: asked.payment } },
        crowd: [{ move: "payment.ask", id: asked.payment, keeps: { basket, amount } }],
      };
    }
    if (says !== "confirmed") return { outcome: "authorised" }; // a word we do not know means nothing

    if (order.state === "paying") {
      // The order is written at once; the courier is booked only for a confirmed address.
      const waits = account.state === "unconfirmed";
      const made = await writeOrder(call, basket, order, payment.id, hold);
      const parcel = waits ? {} : await bookCourier(call, basket, made.id);
      const crowd = [];
      const other = order.payment;
      if (other !== payment.id) {
        if ((await stop(call, other)).ok) crowd.push({ move: "payment.stop", id: other });
        else {
          await moneyBack(call, email, basket, other, amount);
          crowd.push({ move: "payment.giveBack", id: other });
        }
      }
      if (waits) return { outcome: "paidAwaitsAddress", keeps: { order: { ...made.keeps.order, paidAt: now() } }, crowd };
      return { outcome: "bought", keeps: { ...made.keeps, ...parcel }, crowd };
    }

    // An order of a closed account (or of one registered anew since): the money goes back without a word.
    if (order.orphaned || account.state === "closed") {
      await refund(call, payment.id, amount);
      return { outcome: account.state.startsWith("confirmed") ? "silentRefundNewAccount" : "silentRefund" };
    }

    if (order.state === "dropped") {
      const wanted = order.items.map(({ sku, qty }) => ({ sku, qty }));
      const held = await call("warehouse.hold", { basket, items: wanted }, `hold:${basket}:revive:${payment.id}`);
      if (!held.ok) {
        await moneyBack(call, email, basket, payment.id, amount);
        return { outcome: "cannotRevive" };
      }
      const made = await writeOrder(call, basket, order, payment.id, held.hold);
      if (account.state === "unconfirmed")
        return { outcome: "revivedAwaitsAddress", keeps: { order: { ...made.keeps.order, paidAt: now() } } };
      const parcel = await bookCourier(call, basket, made.id);
      return { outcome: "revived", keeps: { ...made.keeps, ...parcel } };
    }

    await moneyBack(call, email, basket, payment.id, amount);
    return { outcome: "moneyBack" };
  },
};

export const Unpaid = {
  cast({ event, get, now }) {
    const order = get("order", event.payload.id);
    return order.state === "paying" && now() >= order.giveUpAt ? { order: order.id, parcel: order.id, account: order.email } : null;
  },
  async play({ on, call, now }) {
    const { id: basket, payment, hold, email } = on.order;
    if ((await stop(call, payment)).ok) {
      await free(call, hold);
      await mail(call, email, "order-dropped", basket, `mail:order-dropped:${basket}`);
      return { outcome: "gaveUp", crowd: [{ move: "payment.stop", id: payment }], cues: [review(email)] };
    }
    const made = await writeOrder(call, basket, on.order, payment, hold);
    if (on.account.state === "unconfirmed")
      return {
        outcome: "paidAfterAllNoAddress",
        keeps: { order: { ...made.keeps.order, paidAt: now() } },
        crowd: [{ move: "payment.take", id: payment }],
      };
    const parcel = await bookCourier(call, basket, made.id);
    return { outcome: "paidAfterAll", keeps: { ...made.keeps, ...parcel }, crowd: [{ move: "payment.take", id: payment }] };
  },
};

// A paid order whose address is now confirmed: its courier is booked.
export const OrderBooked = {
  cast({ event, get }) {
    const { basket } = event.payload;
    const order = get("order", basket);
    return order.state === "paid" ? { order: basket, parcel: basket, account: order.email } : null;
  },
  async play({ on, may, call }) {
    if (!may.includes("booked")) return {};
    const parcel = await bookCourier(call, on.order.id, on.order.order);
    return { outcome: "booked", keeps: parcel };
  },
};

// Three days after the money was heard confirmed, and the address still not confirmed: the order is called off.
export const AddressLate = {
  cast({ event, get, now }) {
    const order = get("order", event.payload.id);
    if (order.state !== "paid" || now() < order.paidAt + 3 * DAY) return null;
    return get("account", order.email).state === "unconfirmed" ? { order: order.id, account: order.email } : null;
  },
  async play({ on, call }) {
    const { id: basket, payment, amount, hold, email } = on.order;
    await refund(call, payment, amount);
    await free(call, hold);
    await mail(call, email, "cancelled", basket, `mail:cancelled:${basket}`);
    return { outcome: "calledOff", crowd: [{ move: "payment.giveBack", id: payment }] };
  },
};

export const Cancelled = {
  cast: ({ event }) => byBasket(event),
  async play({ on, may, call }) {
    const { id: basket, payment, amount, hold, email, orphaned } = on.order;
    const tell = (kind) => (orphaned ? null : mail(call, email, kind, basket, `mail:${kind}:${basket}`));
    const cancelled = async () => {
      await free(call, hold);
      await tell("cancelled");
    };

    // Money in, but no courier booked yet: the money goes back, and nothing is to call back.
    if (may.includes("cancelledAwaitingAddress")) {
      await refund(call, payment, amount);
      await cancelled();
      return { outcome: "cancelledAwaitingAddress", crowd: [{ move: "payment.giveBack", id: payment }], cues: [review(email)] };
    }

    if (may.includes("stopped")) {
      const stopped = (await stop(call, payment)).ok;
      if (!stopped) await refund(call, payment, amount);
      await cancelled();
      return {
        outcome: stopped ? "stopped" : "stoppedButPaid",
        crowd: [{ move: stopped ? "payment.stop" : "payment.giveBack", id: payment }],
        cues: [review(email)],
      };
    }
    if (may.includes("calledBack")) {
      const recall = await call("courier.recall", { parcel: on.parcel.courier }, `recall:${basket}`);
      if (!recall.ok) {
        await tell("too-late");
        return { outcome: "courierHasIt" };
      }
      await refund(call, payment, amount);
      await cancelled();
      return { outcome: "calledBack", crowd: [{ move: "payment.giveBack", id: payment }], cues: [review(email)] };
    }
    if (may.includes("tooLate")) await tell("too-late");
    return {};
  },
};

// ---- the parcel ----

export const CourierNotice = {
  cast({ event, find }) {
    const parcel = find("parcel", (p) => p.courier === event.payload.parcel)[0];
    return parcel ? { parcel: parcel.id, order: parcel.id } : null;
  },
  async play({ event, on, may, call, now }) {
    const { says } = event.payload;
    const { id: basket, payment, amount, hold, email } = on.order;
    if (says === "collected" && may.includes("onItsWay")) {
      await mail(call, email, "on-its-way", basket, `mail:on-its-way:${basket}`);
      return { outcome: "onItsWay" };
    }
    if (says === "delivered" && may.includes("delivered")) return { outcome: "delivered", keeps: { parcel: { deliveredAt: now() } } };
    if (says === "undeliverable" && may.includes("couldNot")) {
      await moneyBack(call, email, basket, payment, amount);
      await free(call, hold);
      return { outcome: "couldNot", crowd: [{ move: "payment.giveBack", id: payment }], cues: [review(email)] };
    }
    return { outcome: may.includes("oldNews") ? "oldNews" : "afterTheEnd" };
  },
};

export const GoodsBack = {
  cast({ event, get }) {
    const { basket } = event.payload;
    return { ...byBasket(event), account: get("order", basket).email };
  },
  async play({ on, may, call }) {
    const { id: basket, payment, amount, hold, email, orphaned } = on.order;
    if (may.includes("refunded")) {
      await moneyBack(call, email, basket, payment, amount);
      await free(call, hold);
      return { crowd: [{ move: "payment.giveBack", id: payment }], cues: [review(email)] };
    }
    if (may.includes("refused")) {
      if (orphaned) return { outcome: "refusedOrphan" };
      await mail(call, email, "return-refused", basket, `mail:return-refused:${basket}`);
      return { outcome: "refused" };
    }
    return {};
  },
};

export const ReturnWindowOver = {
  cast({ event, get }) {
    return get("parcel", event.payload.id).state === "delivered" ? { parcel: event.payload.id } : null;
  },
  async play({ on, get }) {
    return { cues: [review(get("order", on.parcel.id).email)] };
  },
};
