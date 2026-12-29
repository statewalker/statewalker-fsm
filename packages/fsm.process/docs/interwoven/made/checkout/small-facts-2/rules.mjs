// rules.mjs: how we sell a lamp. Everything is derived from the facts and `now`.
// Every due item has a stable id; that id is also the key of the call.

const DAY = 864e5;
const BASKET_TTL = 3 * DAY; // a basket is kept 3 days after its last change or "Order"
const LINK_TTL = DAY; // a confirm-address link is good for 24 hours
const GIVE_UP_AFTER = 4 * DAY; // no money 4 days after the first request
const RETURN_WINDOW = 14 * DAY; // goods may come back 14 days after delivery

const mail = (id, to, kind, basket, data = {}) => ({
  id: `mail:${id}`,
  call: "mail.send",
  input: { to, kind, basket, data },
});
const priceOf = (items) => items.reduce((s, i) => s + i.price * i.qty, 0);
const holdItems = (items) => items.map((i) => ({ sku: i.sku, qty: i.qty }));

// One pass over the facts for everything about people: links, confirmation, claims, closing.
function people(facts) {
  const emails = new Map();
  const of = (e) => {
    if (!emails.has(e)) emails.set(e, { confirmed: false, latest: null, issuedAt: 0, last: null, closeN: null });
    return emails.get(e);
  };
  const tokenOwner = new Map();
  const links = []; // { token, email }: every confirm-address mail we must send
  const already = []; // { n, email }: registrations with a confirmed address
  const claims = []; // { basket, email, n, at }: who had the basket in hand
  for (const f of facts) {
    const p = f.payload ?? {};
    switch (f.type) {
      case "customer.registered": {
        const s = of(p.email);
        const dup = s.last && s.last.type === f.type && JSON.stringify(s.last.payload) === JSON.stringify(p);
        s.last = f;
        if (dup) break; // the same report twice
        if (s.confirmed) {
          already.push({ n: f.n, email: p.email });
          break;
        }
        s.latest = `r${f.n}`;
        s.issuedAt = f.at;
        tokenOwner.set(s.latest, p.email);
        links.push({ token: s.latest, email: p.email });
        if (p.basket) claims.push({ basket: p.basket, email: p.email, n: f.n, at: f.at });
        break;
      }
      case "customer.linkClicked": {
        const e = tokenOwner.get(p.token);
        if (e === undefined) break;
        const s = of(e);
        s.last = f;
        if (s.confirmed || s.latest !== p.token) break; // second click, or a dead link
        if (f.at - s.issuedAt <= LINK_TTL) s.confirmed = true;
        else {
          s.latest = `c${f.n}`; // too late: a new link, good for another 24 hours
          s.issuedAt = f.at;
          tokenOwner.set(s.latest, e);
          links.push({ token: s.latest, email: e });
        }
        break;
      }
      case "customer.signedIn": {
        const s = of(p.email);
        s.last = f;
        s.confirmed = true; // the website lets nobody sign in unconfirmed
        if (p.basket) claims.push({ basket: p.basket, email: p.email, n: f.n, at: f.at });
        break;
      }
      case "customer.closeAccount":
        of(p.email).last = f;
        of(p.email).closeN = f.n;
        break;
      case "basket.order":
        if (p.email) {
          const s = of(p.email);
          s.last = f;
          s.closeN = null; // pressing Order while signed in: they changed their mind
          claims.push({ basket: p.basket, email: p.email, n: f.n, at: f.at });
        }
        break;
      case "did:accounts.erase":
        if (f.payload.answer?.ok)
          Object.assign(of(f.payload.input.email), { confirmed: false, latest: null, last: null, closeN: null });
        break;
    }
  }
  return { emails, links, already, claims };
}

function world(facts, now) {
  const did = (op) =>
    facts
      .filter((f) => f.type === `did:${op}`)
      .map((f) => ({
        n: f.n,
        at: f.at,
        id: f.payload.id,
        input: f.payload.input,
        answer: f.payload.answer,
        ok: f.payload.answer?.ok === true,
        code: f.payload.answer?.code,
      }));
  const ofType = (t) => facts.filter((f) => f.type === t);
  const P = people(facts);
  const holdsAll = did("warehouse.hold");
  const reqsAll = did("payments.request");
  const stopsAll = did("payments.stop");
  const refundsAll = did("payments.refund");
  const notices = ofType("payment.notice");
  const cancelsAll = ofType("customer.cancelled");
  const cn = ofType("courier.notice");
  const retAll = ofType("warehouse.returned");
  const ordersAll = did("orders.write");
  const booksAll = did("courier.book");
  const recallsAll = did("courier.recall");

  const ids = new Set();
  for (const f of facts)
    if (["basket.changed", "basket.order", "customer.cancelled"].includes(f.type) && f.payload.basket)
      ids.add(f.payload.basket);
  for (const c of P.claims) ids.add(c.basket);

  const baskets = [...ids].map((b) => one(b));

  function one(b) {
    const acts = facts.filter(
      (f) => (f.type === "basket.changed" || f.type === "basket.order") && f.payload.basket === b,
    );
    // the basket is thrown away 3 days after its last change or press, unless it is held already
    let deadAt = Infinity;
    for (let i = 1; i < acts.length; i++)
      if (acts[i].at >= acts[i - 1].at + BASKET_TTL) {
        deadAt = acts[i - 1].at + BASKET_TTL;
        break;
      }
    const lastAct = acts.at(-1);
    if (lastAct) deadAt = Math.min(deadAt, lastAct.at + BASKET_TTL);

    const hold = holdsAll.find((h) => h.input.basket === b && h.ok && h.id.startsWith("hold:"));
    const held = hold ? { ...hold, snap: null } : null;
    const cutN = held ? held.n : Infinity;
    const live = (f) => f.n < cutN && f.at < deadAt;
    const changes = acts.filter((f) => f.type === "basket.changed" && live(f));
    // the basket as it was when the goods were held (or as it is now)
    const snapFacts = held
      ? acts.filter((f) => f.type === "basket.changed" && f.n < held.n && f.at < deadAt)
      : changes;
    const items = snapFacts.length ? snapFacts.at(-1).payload.items : [];
    const amount = priceOf(items);

    const cancels = cancelsAll.filter((f) => f.payload.basket === b);
    const cancelled = cancels.length > 0;
    const cancelN = cancelled ? cancels[0].n : null;
    const shorts = holdsAll.filter((h) => h.input.basket === b && !h.ok && h.code === "short");
    const consumed = Math.max(
      0,
      ...cancels.map((c) => c.n),
      ...shorts.map((h) => Number(h.id.split(":").pop())),
    );
    const presses = acts.filter((f) => f.type === "basket.order" && f.n > consumed && live(f));
    const pending = !held && presses.length ? presses[0] : null;

    const cl = P.claims.filter((c) => c.basket === b && c.at < deadAt).sort((x, y) => x.n - y.n)[0];
    const owner = cl ? cl.email : null;

    const reqs = reqsAll
      .filter((r) => r.input.basket === b && r.ok)
      .map((r, i) => ({ k: i + 1, payment: r.answer.payment, amount: r.input.amount, at: r.at, n: r.n }));
    const pays = new Set(reqs.map((r) => r.payment));
    const confs = [];
    for (const f of notices)
      if (f.payload.says === "confirmed" && pays.has(f.payload.payment) && !confs.some((c) => c.payment === f.payload.payment))
        confs.push({ payment: f.payload.payment, n: f.n, at: f.at });
    for (const s of stopsAll)
      if (!s.ok && s.code === "already-confirmed" && pays.has(s.input.payment) && !confs.some((c) => c.payment === s.input.payment))
        confs.push({ payment: s.input.payment, n: s.n, at: s.at });
    confs.sort((x, y) => x.n - y.n);
    const isConf = (p) => confs.some((c) => c.payment === p);
    const rejected = new Set(
      notices.filter((f) => f.payload.says === "rejected" && pays.has(f.payload.payment)).map((f) => f.payload.payment),
    );
    const stopped = new Set(stopsAll.filter((s) => s.ok && pays.has(s.input.payment)).map((s) => s.input.payment));
    const paid = confs[0] ?? null;
    const P_ = paid ? paid.payment : null;
    const rejCount = reqs.filter((r) => rejected.has(r.payment)).length;
    const timedOut = !!reqs[0] && now >= reqs[0].at + GIVE_UP_AFTER;
    const giveUp = !!held && (rejCount >= 3 || timedOut);
    const open = reqs.filter((r) => !rejected.has(r.payment) && !stopped.has(r.payment) && !isConf(r.payment));
    const cancelBeforePaid = cancelled && (!paid || cancelN < paid.n);
    const cancelWithMoney = !!paid && cancelled && cancelN > paid.n;

    const rehold = holdsAll.find((h) => h.id === `rehold:${b}`);
    const orderDid = ordersAll.find((o) => o.input.basket === b && o.ok);
    const bookDid = booksAll.find((c) => c.input.basket === b && c.ok);
    const parcel = bookDid ? bookDid.answer.parcel : undefined;
    const recall = parcel ? recallsAll.find((r) => r.input.parcel === parcel) : undefined;
    const recallOk = !!recall && recall.ok;
    const notes = parcel && !recallOk ? cn.filter((f) => f.payload.parcel === parcel) : [];
    const collected = notes.some((f) => f.payload.says === "collected");
    const deliveredF = notes.find((f) => f.payload.says === "delivered");
    const undelivered = notes.some((f) => f.payload.says === "undeliverable");
    const retF = recallOk ? undefined : retAll.find((f) => f.payload.basket === b);
    const returnedWithin = !!retF && (!deliveredF || retF.at <= deliveredF.at + RETURN_WINDOW);
    const refundOf = (p) => refundsAll.some((r) => r.ok && r.input.payment === p);
    const paidAmount = paid ? reqs.find((r) => r.payment === P_).amount : 0;
    const paidRefunded = !!paid && refundOf(P_);

    const orderReady = !!paid && !cancelBeforePaid && ((!!held && !giveUp) || (!!rehold && rehold.ok));
    const finished =
      !paid ||
      paidRefunded ||
      recallOk ||
      undelivered ||
      (!!retF && !returnedWithin) ||
      (!!deliveredF && now >= deliveredF.at + RETURN_WINDOW);
    const activePaid = !!paid && !finished;
    const windowOnly = activePaid && !!deliveredF && now < deliveredF.at + RETURN_WINDOW;
    const activeHeld = !!held && !giveUp && !paid && !cancelled;
    const activeWish = !!pending && now < deadAt;

    // money to give back: [payment, amount, with a money-back mail?]
    const refunds = [];
    const addRefund = (p, amount, mailToo) => {
      const x = refunds.find((r) => r.payment === p);
      if (x) x.mail ||= mailToo;
      else refunds.push({ payment: p, amount, mail: mailToo });
    };
    const amountOf = (p) => reqs.find((r) => r.payment === p)?.amount ?? 0;
    if (paid && rehold && !rehold.ok) addRefund(P_, paidAmount, true);
    if (paid && cancelBeforePaid) addRefund(P_, paidAmount, true);
    if (paid && recallOk) addRefund(P_, paidAmount, false);
    if (paid && undelivered && !recallOk) addRefund(P_, paidAmount, true);
    if (paid && retF && !undelivered && !recallOk && returnedWithin) addRefund(P_, paidAmount, true);
    for (const c of confs.slice(1)) addRefund(c.payment, amountOf(c.payment), true);

    return {
      id: b,
      owner,
      held,
      snap: items,
      amount,
      pending,
      deadAt,
      reqs,
      pays,
      confs,
      paid,
      P: P_,
      paidAmount,
      rejected,
      rejCount,
      open,
      giveUp,
      cancelled,
      cancelBeforePaid,
      cancelWithMoney,
      shorts,
      rehold,
      orderDid,
      bookDid,
      parcel,
      recall,
      recallOk,
      collected,
      deliveredF,
      undelivered,
      retF,
      returnedWithin,
      orderReady,
      finished,
      activePaid,
      windowOnly,
      activeHeld,
      activeWish,
      refunds,
      refundOf,
      stopped,
      isConf,
      windowEnd: windowOnly ? deliveredF.at + RETURN_WINDOW : undefined,
    };
  }

  return { P, baskets, now, facts, did };
}

// Each rule: (facts, now) => what is due. Basket rules are built from one record per basket.
const per = (fn) => (facts, now) => {
  const w = world(facts, now);
  return w.baskets.flatMap((k) => fn(k, w) ?? []);
};

export const rules = [
  // confirm-address mails, one per live link
  function linkMails(facts, now) {
    return world(facts, now).P.links.map((l) => mail(`link:${l.token}`, l.email, "confirm-address", null, { token: l.token }));
  },
  // registrations for a confirmed address
  function alreadyRegistered(facts, now) {
    return world(facts, now).P.already.map((a) => mail(`already:${a.n}`, a.email, "already-registered", null));
  },

  // the order goes on by itself: hold the goods, once we know whose basket it is and the address is confirmed
  per((k, w) => {
    const owned = k.owner && w.P.emails.get(k.owner)?.confirmed;
    if (!owned || !k.pending || !k.activeWish || !k.snap.length) return [];
    return [{ id: `hold:${k.id}:${k.pending.n}`, call: "warehouse.hold", input: { basket: k.id, items: holdItems(k.snap) } }];
  }),

  // goods short: say what is missing, ask for no money
  per((k) =>
    k.shorts.map((h) => mail(`short:${h.id}`, k.owner, "goods-short", k.id, { missing: h.answer.missing })),
  ),

  // ask for the money: first request, then again after each rejection (three in all)
  per((k) => {
    if (!k.held || k.cancelled || k.giveUp || k.paid || k.reqs.length >= 3 || k.rejCount !== k.reqs.length) return [];
    if (!k.owner) return [];
    return [{ id: `pay:${k.id}:${k.reqs.length + 1}`, call: "payments.request", input: { basket: k.id, amount: k.amount } }];
  }),

  // a rejection that is not the third: tell them, and the next request follows above
  per((k) =>
    k.reqs
      .filter((r) => k.rejected.has(r.payment) && r.k < 3 && !k.paid)
      .map((r) => mail(`rej:${k.id}:${r.k}`, k.owner, "payment-rejected", k.id)),
  ),

  // give up: goods go free, they are told, open requests are stopped
  per((k) => (k.held && k.giveUp ? [{ id: `free:${k.id}`, call: "warehouse.free", input: { hold: k.held.answer.hold } }] : [])),
  per((k) => (k.giveUp && !k.paid ? [mail(`dropped:${k.id}`, k.owner, "order-dropped", k.id)] : [])),
  per((k) => {
    if (!(k.giveUp || k.cancelled || k.paid) || !k.open.length) return [];
    return k.open.map((r) => ({ id: `stop:${r.payment}`, call: "payments.stop", input: { payment: r.payment } }));
  }),

  // cancelled before any money: goods go free, they are told (only if we had held goods)
  per((k) => (k.held && k.cancelled && !k.paid && !k.giveUp && !k.open.length ? [{ id: `free:${k.id}`, call: "warehouse.free", input: { hold: k.held.answer.hold } }] : [])),
  per((k) => (k.held && k.cancelled && !k.paid && !k.giveUp && !k.open.length ? [mail(`cancelled:${k.id}`, k.owner, "cancelled", k.id)] : [])),

  // money arrives after we gave up: ask the warehouse again
  per((k) => {
    if (!k.paid || !k.giveUp || k.cancelBeforePaid || k.rehold) return [];
    return [{ id: `rehold:${k.id}`, call: "warehouse.hold", input: { basket: k.id, items: holdItems(k.snap) } }];
  }),

  // money to give back, once per payment
  per((k, w) =>
    k.refunds
      .filter((r) => !k.refundOf(r.payment))
      .map((r) => ({ id: `refund:${r.payment}`, call: "payments.refund", input: { payment: r.payment, amount: r.amount } })),
  ),
  per((k, w) =>
    k.refunds
      .filter((r) => r.mail && k.refundOf(r.payment))
      .map((r) => mail(`money:${r.payment}`, k.owner, "money-back", k.id)),
  ),

  // the order: write it, tell them, book the courier. Once.
  per((k) => {
    if (!k.orderReady || k.orderDid || !k.owner) return [];
    return [{ id: `order:${k.id}`, call: "orders.write", input: { basket: k.id, email: k.owner, amount: k.paidAmount, payment: k.P } }];
  }),
  per((k) => (k.orderDid ? [mail(`confirmed:${k.id}`, k.owner, "order-confirmed", k.id)] : [])),
  per((k) =>
    k.orderDid && !k.bookDid
      ? [{ id: `courier:${k.id}`, call: "courier.book", input: { basket: k.id, order: k.orderDid.answer.order } }]
      : [],
  ),

  // cancel after money: call the courier back; if it has collected, too late
  per((k) => {
    if (!k.cancelWithMoney || !k.parcel || k.recall || k.undelivered || k.retF) return [];
    return [{ id: `recall:${k.id}`, call: "courier.recall", input: { parcel: k.parcel } }];
  }),
  per((k) => (k.recallOk ? [mail(`cancelled:${k.id}`, k.owner, "cancelled", k.id)] : [])),
  per((k) => (k.recall && !k.recall.ok ? [mail(`toolate:${k.id}`, k.owner, "too-late", k.id)] : [])),
  per((k) => (k.cancelWithMoney && k.recallOk && k.held ? [{ id: `free:${k.id}`, call: "warehouse.free", input: { hold: k.held.answer.hold } }] : [])),

  // on its way: collected, and not delivered already
  per((k) => (k.collected && !k.deliveredF && !k.recallOk && !k.undelivered ? [mail(`ontheway:${k.id}`, k.owner, "on-its-way", k.id)] : [])),

  // returns: within 14 days (or before we heard of delivery) money goes back; later, return-refused once
  per((k) =>
    k.retF && !k.undelivered && !k.recallOk && k.paid && !k.returnedWithin
      ? [mail(`refused:${k.id}`, k.owner, "return-refused", k.id)]
      : [],
  ),

  // close the account, once nothing of theirs is open
  function closeAccounts(facts, now) {
    const w = world(facts, now);
    const out = [];
    for (const [email, s] of w.P.emails) {
      if (s.closeN === null) continue;
      const mine = w.baskets.filter((k) => k.owner === email);
      if (mine.some((k) => (k.activeHeld || k.activeWish || (k.activePaid && !k.windowOnly)))) continue;
      const ends = mine.map((k) => k.windowEnd).filter((x) => x !== undefined);
      const end = ends.length ? Math.max(...ends) : undefined;
      out.push({
        id: `erase:${email}:${s.closeN}`,
        call: "accounts.erase",
        input: { email },
        ...(end !== undefined && end > now ? { at: end } : {}),
      });
    }
    return out;
  },
  function closedMail(facts, now) {
    return facts
      .filter((f) => f.type === "did:accounts.erase" && f.payload.answer?.ok)
      .map((f) => mail(`closed:${f.payload.id}`, f.payload.input.email, "account-closed", null));
  },
];
