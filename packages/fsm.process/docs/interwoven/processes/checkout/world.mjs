// The people and systems around the shop. A scenario's `plan` says how each of them behaves:
//   links:  { email: [[after, …] for the 1st confirm-address mail, …] }   when each link is clicked
//   stock:  { basket: [null | [sku, …], …] }                              what is short at the 1st, 2nd … hold
//   pays:   { basket: [{ notices: [{ after, says }], real?, slow? }, …] } the 1st, 2nd, 3rd request
//           real: when the bank has the money (else when `confirmed` is said); slow: a stop does not hold it up
//   parcel: { basket: { notices: [{ after, says }], real? } }             real: when it is collected
import { ms } from "../../harness/time.mjs";

export function play({ scenario, state, send, now }) {
  const plan = scenario.plan ?? {};
  Object.assign(state, { holds: {}, payments: {}, orders: [], parcels: {}, erased: [], links: {} });
  const nth = {};
  const count = (k) => {
    nth[k] = (nth[k] ?? 0) + 1;
    return nth[k];
  };
  const ok = (more = {}) => ({ ok: true, ...more });
  const no = (code, more = {}) => ({ ok: false, code, ...more });
  return {
    "mail.send"(i) {
      if (i.kind === "confirm-address")
        for (const after of plan.links?.[i.to]?.[count(`link ${i.to}`) - 1] ?? [])
          send(after, "customer.linkClicked", { token: i.data?.token });
      return ok();
    },
    "warehouse.hold"(i) {
      const n = count(`hold ${i.basket}`);
      const missing = plan.stock?.[i.basket]?.[n - 1];
      if (missing) return no("short", { missing });
      const hold = `h-${i.basket}-${n}`;
      state.holds[hold] = { basket: i.basket, held: true, at: now() };
      return ok({ hold });
    },
    "warehouse.free"(i) {
      const h = state.holds[i.hold];
      if (h?.held) Object.assign(h, { held: false, freedAt: now() });
      return ok();
    },
    "payments.request"(i) {
      const n = count(`pay ${i.basket}`);
      const payment = `p-${i.basket}-${n}`;
      const p = plan.pays?.[i.basket]?.[n - 1] ?? { notices: [] };
      const sure = p.notices.find((x) => x.says === "confirmed");
      state.payments[payment] = {
        basket: i.basket,
        amount: i.amount,
        realAt: sure ? now() + ms(p.real ?? sure.after) : Infinity,
        slow: p.slow,
        refunds: [],
      };
      for (const x of p.notices) send(x.after, "payment.notice", { payment, says: x.says });
      return ok({ payment });
    },
    "payments.stop"(i) {
      const p = state.payments[i.payment];
      if (!p) return no("unknown");
      if (now() >= p.realAt) return no("already-confirmed");
      p.stopped = true;
      return ok();
    },
    "payments.refund"(i) {
      const p = state.payments[i.payment];
      if (!p || now() < p.realAt) return no("not-confirmed");
      p.refunds.push(i.amount);
      return ok();
    },
    "orders.write"(i) {
      state.orders.push(i);
      return ok({ order: `o-${i.basket}` });
    },
    "courier.book"(i) {
      const n = count(`parcel ${i.basket}`);
      const parcel = n === 1 ? `c-${i.basket}` : `c-${i.basket}-${n}`;
      const p = plan.parcel?.[i.basket] ?? { notices: [] };
      const first = p.notices[0];
      state.parcels[parcel] = {
        basket: i.basket,
        realAt: first ? now() + ms(p.real ?? first.after) : Infinity,
      };
      if (n === 1)
        for (const x of p.notices)
          if (x.says === "returned") send(x.after, "warehouse.returned", { basket: i.basket });
          else send(x.after, "courier.notice", { parcel, says: x.says });
      return ok({ parcel });
    },
    "courier.recall"(i) {
      const p = state.parcels[i.parcel];
      if (!p) return no("unknown");
      if (now() >= p.realAt) return no("collected");
      p.recalled = true;
      return ok();
    },
    "accounts.erase"(i) {
      state.erased.push(i.email);
      return ok();
    },
  };
}
/** Notices that a stop or a recall made untrue never come. */
export function silent(state, e) {
  if (e.type === "payment.notice") {
    const p = state.payments[e.payload.payment];
    return !!p?.stopped && !p.slow;
  }
  if (e.type === "courier.notice") return !!state.parcels[e.payload.parcel]?.recalled;
  if (e.type === "warehouse.returned")
    return Object.values(state.parcels).some((p) => p.basket === e.payload.basket && p.recalled);
  return false;
}
