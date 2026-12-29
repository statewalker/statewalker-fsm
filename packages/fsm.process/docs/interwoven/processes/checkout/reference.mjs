// The author's own solution, for the key: what must have happened at the end of a case. No maker sees it.
const DAY = 864e5;
const RULES = { payFirst: false };
export const reference = (rules = RULES) => {
  const on = {};
  const person = (x, e) => x.db.get("person", e);
  const put = (x, t, r) => x.db.put(t, r.id, r);
  const mail = (x, key, to, kind, basket, data = {}) =>
    x.call("mail.send", { to, kind, basket, data }, `${kind}:${key}`);
  const gone = (x, b) => b.state === "open" && x.now() > b.touched + 3 * DAY;
  async function link(x, p, event) {
    p.last = event;
    p.n = (p.n ?? 0) + 1;
    p.token = `${p.id}#${p.life}#${p.n}`;
    p.tokenAt = x.now();
    await mail(x, p.token, p.id, "confirm-address", null, { token: p.token });
    put(x, "person", p);
  }
  async function start(x, id) {
    const b = x.db.get("basket", id);
    const p = b?.owner && person(x, b.owner);
    if (b?.state !== "open" || !b.pressed || !p || gone(x, b)) return;
    if (!p.confirmed && !rules.payFirst) return;
    b.holds = (b.holds ?? 0) + 1;
    const a = await x.call(
      "warehouse.hold",
      { basket: id, items: b.items.map(({ sku, qty }) => ({ sku, qty })) },
      `hold:${id}:${b.holds}`,
    );
    if (!a.ok) {
      await mail(x, `${id}:${b.holds}`, b.owner, "goods-short", id, { missing: a.missing });
      b.pressed = false;
      return put(x, "basket", b);
    }
    Object.assign(b, {
      state: "paying",
      hold: a.hold,
      tries: 0,
      email: b.owner,
      total: b.items.reduce((s, i) => s + i.qty * i.price, 0),
    });
    await request(x, b);
    b.giveUp = x.now() + 4 * DAY;
    x.later(`giveup:${id}`, b.giveUp, "giveUp", { basket: id });
    put(x, "basket", b);
  }
  async function request(x, b) {
    b.tries++;
    const { payment } = await x.call(
      "payments.request",
      { basket: b.id, amount: b.total },
      `pay:${b.id}:${b.tries}`,
    );
    b.open = payment;
    x.db.put("payment", payment, { basket: b.id });
  }
  const refund = (x, b, payment) =>
    x.call("payments.refund", { payment, amount: b.total }, `refund:${payment}`);
  const free = (x, b) => x.call("warehouse.free", { hold: b.hold }, `free:${b.hold}`);
  async function back(x, b, payment) {
    await refund(x, b, payment);
    await mail(x, payment, b.email, "money-back", b.id);
  }
  async function over(x, b) {
    put(x, "basket", b);
    await close(x, b.owner);
  }
  async function send(x, b) {
    const { parcel } = await x.call(
      "courier.book",
      { basket: b.id, order: `o-${b.id}` },
      `parcel:${b.id}`,
    );
    b.parcel = parcel;
    x.db.put("parcel", parcel, { basket: b.id });
  }
  async function paid(x, payment) {
    const pay = x.db.get("payment", payment);
    if (pay.confirmed) return;
    const b = x.db.get("basket", pay.basket);
    const done = () => x.db.put("payment", payment, { ...pay, confirmed: true });
    if (b.paidWith || b.state === "cancelled") {
      await back(x, b, payment);
      return done();
    }
    if (b.state === "dropped") {
      b.holds++;
      const a = await x.call(
        "warehouse.hold",
        { basket: b.id, items: b.items.map(({ sku, qty }) => ({ sku, qty })) },
        `hold:${b.id}:${b.holds}`,
      );
      if (!a.ok) {
        await back(x, b, payment);
        put(x, "basket", b);
        return done();
      }
      b.hold = a.hold;
    }
    const open = b.open !== payment && b.state === "paying" ? b.open : undefined;
    b.paidWith = payment;
    b.state = "ordered";
    b.open = null;
    await x.call(
      "orders.write",
      { basket: b.id, email: b.email, amount: b.total, payment },
      `order:${b.id}`,
    );
    await mail(x, b.id, b.email, "order-confirmed", b.id);
    const p = person(x, b.owner);
    if (rules.payFirst && !p?.confirmed)
      x.later(`proof:${b.id}`, x.now() + 3 * DAY, "noProof", { basket: b.id });
    else await send(x, b);
    if (open) {
      const a = await x.call("payments.stop", { payment: open }, `stop:${open}`);
      if (!a.ok) {
        await back(x, b, open);
        x.db.put("payment", open, { basket: b.id, confirmed: true });
      }
    }
    put(x, "basket", b);
    done();
  }
  const isOpen = (x, b) =>
    b.state === "paying" ||
    (b.state === "ordered" && !(b.deliveredAt && x.now() >= b.deliveredAt + 14 * DAY));
  async function close(x, email) {
    const p = email && person(x, email);
    if (!p?.closing || x.db.find("basket", (b) => b.owner === email && isOpen(x, b)).length) return;
    await x.call("accounts.erase", { email }, `erase:${email}:${p.life}`);
    await mail(x, `${email}:${p.life}`, email, "account-closed", null);
    x.db.put("person", email, { life: p.life + 1, none: true });
  }
  on["basket.changed"] = async ({ payload: { basket, items } }, x) => {
    const b = x.db.get("basket", basket) ?? { id: basket, state: "open", touched: x.now() };
    if (b.state !== "open" || gone(x, b)) return;
    put(x, "basket", { ...b, items, touched: x.now() });
  };
  on["basket.order"] = async ({ payload: { basket, email } }, x) => {
    const b = x.db.get("basket", basket);
    if (b?.state !== "open" || gone(x, b)) return;
    const p = email && person(x, email);
    if (p && !p.none) {
      b.owner ??= email;
      if (p.closing) put(x, "person", { ...p, closing: false });
    }
    put(x, "basket", { ...b, pressed: true, touched: x.now() });
    await start(x, basket);
  };
  const theirs = (x, basket, email) => {
    const b = basket && x.db.get("basket", basket);
    if (b && !b.owner && !gone(x, b)) put(x, "basket", { ...b, owner: email });
  };
  on["customer.registered"] = async ({ id, payload: { email, basket } }, x) => {
    const p = person(x, email);
    if (p && !p.none) {
      if (p.confirmed) return mail(x, id, email, "already-registered", null);
    }
    theirs(x, basket, email);
    if (p?.last !== id)
      await link(x, p?.none ? { id: email, life: p.life } : (p ?? { id: email, life: 1 }), id);
    if (rules.payFirst && basket) await start(x, basket);
  };
  on["customer.linkClicked"] = async ({ payload: { token } }, x) => {
    const p = x.db.find("person", (y) => y.token === token)[0];
    if (!p) return;
    // clicked before, or a stop came in the middle: what is begun is gone on with
    if (!p.confirmed && x.now() > p.tokenAt + DAY) return link(x, p);
    put(x, "person", { ...p, confirmed: true });
    for (const b of x.db.find("basket", (y) => y.owner === p.id)) {
      if (b.state === "ordered" && !b.parcel) {
        x.cancelLater(`proof:${b.id}`);
        await send(x, b);
        put(x, "basket", b);
      } else await start(x, b.id);
    }
  };
  on["customer.signedIn"] = async ({ payload: { email, basket } }, x) => {
    if (!basket) return;
    theirs(x, basket, email);
    if (x.db.get("basket", basket)?.owner === email) await start(x, basket);
  };
  on["payment.notice"] = async ({ payload: { payment, says } }, x) => {
    const pay = x.db.get("payment", payment);
    if (says === "confirmed") return paid(x, payment);
    if (says !== "rejected" || pay.confirmed) return;
    const b = x.db.get("basket", pay.basket);
    if (b.state !== "paying" || b.open !== payment) return;
    if (b.tries < 3) {
      await mail(x, payment, b.email, "payment-rejected", b.id);
      await request(x, b);
      return put(x, "basket", b);
    }
    await free(x, b);
    await mail(x, b.id, b.email, "order-dropped", b.id);
    b.state = "dropped";
    await over(x, b);
  };
  on.giveUp = async ({ payload: { basket } }, x) => {
    const b = x.db.get("basket", basket);
    if (b.state !== "paying") return;
    const a = await x.call("payments.stop", { payment: b.open }, `stop:${b.open}`);
    if (!a.ok) return paid(x, b.open);
    await free(x, b);
    await mail(x, b.id, b.email, "order-dropped", b.id);
    b.state = "dropped";
    await over(x, b);
  };
  async function undo(x, b, kind) {
    await refund(x, b, b.paidWith);
    await free(x, b);
    await mail(x, b.id, b.email, kind, b.id);
    b.state = "cancelled";
    await over(x, b);
  }
  on.noProof = async ({ payload: { basket } }, x) => {
    const b = x.db.get("basket", basket);
    if (b.state === "ordered" && !b.parcel) await undo(x, b, "cancelled");
  };
  on["customer.cancelled"] = async ({ payload: { basket } }, x) => {
    const b = x.db.get("basket", basket);
    if (!b) return;
    if (b.state === "open") return put(x, "basket", { ...b, pressed: false });
    if (b.state === "paying") {
      const a = await x.call("payments.stop", { payment: b.open }, `stop:${b.open}`);
      if (!a.ok) {
        b.paidWith = b.open;
        x.db.put("payment", b.open, { basket, confirmed: true });
        return undo(x, b, "cancelled");
      }
      await free(x, b);
      await mail(x, b.id, b.email, "cancelled", b.id);
      b.state = "cancelled";
      return over(x, b);
    }
    if (b.state !== "ordered" || b.tooLate) return;
    if (!b.parcel) return undo(x, b, "cancelled");
    const a = b.parcelState
      ? { ok: false }
      : await x.call("courier.recall", { parcel: b.parcel }, `recall:${b.parcel}`);
    if (a.ok) return undo(x, b, "cancelled");
    await mail(x, b.id, b.email, "too-late", b.id);
    put(x, "basket", { ...b, tooLate: true });
  };
  on["courier.notice"] = async ({ payload: { parcel, says } }, x) => {
    const b = x.db.get("basket", x.db.get("parcel", parcel).basket);
    if (b.state !== "ordered") return;
    if (says === "collected") {
      if (b.parcelState) return;
      await mail(x, b.id, b.email, "on-its-way", b.id);
      return put(x, "basket", { ...b, parcelState: says });
    }
    if (b.parcelState === "delivered") return;
    if (says === "delivered") {
      const at = x.now() + 14 * DAY;
      x.later(`fortnight:${b.id}`, at, "fortnight", { email: b.owner });
      return put(x, "basket", { ...b, parcelState: says, deliveredAt: x.now() });
    }
    await back(x, b, b.paidWith);
    b.state = "over";
    await over(x, b);
  };
  on.fortnight = ({ payload: { email } }, x) => close(x, email);
  on["warehouse.returned"] = async ({ payload: { basket } }, x) => {
    const b = x.db.get("basket", basket);
    if (b.state !== "ordered") return;
    if (b.deliveredAt && x.now() > b.deliveredAt + 14 * DAY)
      return mail(x, b.id, b.email, "return-refused", b.id);
    await back(x, b, b.paidWith);
    b.state = "over";
    await over(x, b);
  };
  on["customer.closeAccount"] = async ({ payload: { email } }, x) => {
    const p = person(x, email);
    if (!p?.confirmed) return;
    put(x, "person", { ...p, closing: true });
    await close(x, email);
  };
  return { on };
};
export const CHANGED = { payFirst: true };
