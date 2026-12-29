// The questions of the checkout, each asked in one place. The shared files:
//   said-*        what the outside told us. Written by Shop alone, as it is heard.
//   baskets       taken: an order has its goods in hand · thrown. Order and Basket decide against each other here.
//   orders        what became of a basket's order: wished, paying, paid, cancelled, dropped, reviving, returned.
//   payments      each request for money, by "<basket>-<nth>".
//   parcels, accounts
import { type Condition, facts, first, shared, type View } from "./facts.ts";

export const DAY = 864e5;
export const HOUR = 36e5;
const basket = (d: View) => d.get("var:basket");
export const saidOfBasket = (d: View) => facts(d, "said-baskets")[basket(d)] ?? {};
export const orderOf = (d: View) => facts(d, "orders")[basket(d)] ?? {};
const lastPress = (d: View) => saidOfBasket(d).pressed?.at(-1);
const OURS = ["var:basket"];

// ---- whose basket ----

/** The first who had it in hand: registered with it (while the address was not proven), signed in, or pressed signed in. */
export function ownerOf(d: View, id: string): string | undefined {
  const accounts = facts(d, "accounts");
  const wasProven = (email: string, at: number) =>
    accounts[email]?.proven?.some((p: { from: number; to?: number }) => p.from < at && at < (p.to ?? Infinity));
  const hands: { email: string; n: number }[] = [];
  for (const [email, p] of Object.entries(facts(d, "said-people"))) {
    for (const r of p.registered ?? []) if (r.basket === id && !wasProven(email, r.at)) hands.push({ email, n: r.n });
    for (const s of p.signedIn ?? []) if (s.basket === id) hands.push({ email, n: s.n });
  }
  for (const o of facts(d, "said-baskets")[id]?.pressed ?? []) if (o.email) hands.push({ email: o.email, n: o.n });
  return hands.sort((a, b) => a.n - b.n)[0]?.email;
}
const WHOSE = shared("said-people", "said-baskets", "accounts");

// ---- the basket ----

export const threeDaysOver: Condition = {
  watch: ["clock", ...shared("said-baskets", "baskets"), ...OURS],
  holds: (d) => {
    const { changed = 0 } = saidOfBasket(d);
    const last = Math.max(changed, lastPress(d)?.at ?? 0);
    return !facts(d, "baskets")[basket(d)]?.is && d.reached(last + 3 * DAY + 1);
  },
};
export const basketIs = (is: "taken" | "thrown"): Condition => ({
  watch: [...shared("baskets"), ...OURS],
  holds: (d) => facts(d, "baskets")[basket(d)]?.is === is,
});

// ---- the wish ----

/** "Order" was pressed, later than the last cancel and than what we have dealt with. */
export const newWish: Condition = {
  watch: [...shared("said-baskets"), ...OURS, "var:press"],
  holds: (d) => {
    const press = lastPress(d);
    return press && press.n > (d.get("var:press") ?? 0) && press.n > (saidOfBasket(d).cancelled ?? 0)
      ? { press: press.n, by: press.email }
      : false;
  },
};
/** The customer cancelled what they ordered. The same news for the order, before the money, and for the parcel, after it. */
export const cancelled: Condition = {
  watch: [...shared("said-baskets"), ...OURS],
  holds: (d) => (saidOfBasket(d).cancelled ?? 0) > (lastPress(d)?.n ?? 0),
};
export const mayGo: Condition = {
  watch: [...WHOSE, ...OURS, "var:holds"],
  holds: (d) => {
    const email = ownerOf(d, basket(d));
    const { items } = saidOfBasket(d);
    if (!email || !items?.length) return false;
    return { email, items, holds: (d.get("var:holds") ?? 0) + 1 };
  },
};

// ---- what became of the order: watched by order, payments, parcel, basket and account alike ----

const orderIs = (...is: string[]): Condition => ({
  watch: [...shared("orders"), ...OURS],
  holds: (d) => is.includes(orderOf(d).is),
});
export const orderPaid = orderIs("paid");
export const orderCancelled = orderIs("cancelled");
export const orderDropped = orderIs("dropped");
export const orderReturned = orderIs("returned");
export const orderReviving = orderIs("reviving");
export const orderSold = orderIs("paying", "paid", "cancelled", "dropped", "reviving", "returned");
export const orderWritten: Condition = {
  watch: [...shared("orders"), ...OURS],
  holds: (d) => orderOf(d).is === "paid" && !!orderOf(d).order && { order: orderOf(d).order, email: orderOf(d).email },
};

// ---- the money ----

export const keyOf = (d: View) => `${basket(d)}-${d.get("var:nth")}`;
const PAY = [...shared("said-payments"), "var:payment"];
const ORDER = [...shared("orders"), ...OURS, "var:nth"];
export const requestWanted: Condition = {
  watch: ORDER,
  holds: (d) => orderOf(d).is === "paying" && orderOf(d).asked >= d.get("var:nth") && { amount: orderOf(d).amount, email: orderOf(d).email },
};
/** No (more) money is wanted by this request: the order is decided, or it is the last call. */
export const requestUnwanted: Condition = {
  watch: ORDER,
  holds: (d) => {
    const o = orderOf(d);
    return !!o.is && (o.is !== "paying" || (o.lastCall && o.asked === d.get("var:nth")));
  },
};
export const moneyConfirmed: Condition = {
  watch: PAY,
  holds: (d) => !!facts(d, "said-payments")[d.get("var:payment")]?.confirmed,
};
export const moneyRejected = (last: boolean): Condition => ({
  watch: [...PAY, "var:nth"],
  holds: (d) => !!facts(d, "said-payments")[d.get("var:payment")]?.rejected && d.get("var:nth") >= 3 === last,
});
const paidWithMe = (d: View) => orderOf(d).paidWith === keyOf(d);
export const moneyIsOurs: Condition = { watch: ORDER, holds: (d) => orderOf(d).is === "paid" && paidWithMe(d) };
export const moneyMayRevive: Condition = {
  watch: ORDER,
  holds: (d) => orderOf(d).is === "paying" || (orderOf(d).is === "dropped" && !orderOf(d).noGoods?.includes(keyOf(d))),
};
/** This money is not (or no longer) for an order: it goes back. `silent`: the mail "cancelled" says so already. */
export const moneyGoesBack: Condition = {
  watch: [...ORDER, "var:stopRefused"],
  holds: (d) => {
    const { is } = orderOf(d);
    if (is === "reviving" || is === "paying" || (is === "paid" && paidWithMe(d))) return false;
    return { silent: is === "cancelled" && (paidWithMe(d) || !!d.get("var:stopRefused")) };
  },
};
export const newestRequestIs = (is: string, last?: boolean): Condition => ({
  watch: [...shared("payments", "orders"), ...OURS],
  holds: (d) => {
    const { asked } = orderOf(d);
    if (facts(d, "payments")[`${basket(d)}-${asked}`]?.is !== is) return false;
    return last === undefined || asked >= 3 === last ? { asked: asked + 1 } : false;
  },
});
export const fourDaysOver: Condition = {
  watch: ["clock", ...shared("payments"), ...OURS],
  holds: (d) => {
    const first = facts(d, "payments")[`${basket(d)}-1`];
    return !!first && d.reached(first.at + 4 * DAY);
  },
};

// ---- no parcel for an address that is not confirmed ----

const ADDRESS = [...shared("orders", "payments", "accounts"), ...OURS, "var:email"];
/** Three days after we heard of the money that pays this order. */
function confirmBy(d: View): number {
  const heard = facts(d, "payments")[orderOf(d).paidWith]?.heardAt;
  return heard == null ? Infinity : heard + 3 * DAY;
}
/** Confirmed in time. An account that was closed after this order was made still counts for it (late money can revive
 *  such an order); one that was closed before does not: that person is new. */
export const addressConfirmed: Condition = {
  watch: ADDRESS,
  holds: (d) => {
    const ordered = facts(d, "payments")[`${basket(d)}-1`]?.at ?? 0;
    const proven: { from: number; to?: number }[] = facts(d, "accounts")[d.get("var:email")]?.proven ?? [];
    return proven.some((p) => p.from <= confirmBy(d) && (p.to ?? Infinity) > ordered);
  },
};
export const addressOverdue: Condition = {
  watch: ["clock", ...ADDRESS],
  holds: (d) => confirmBy(d) < Infinity && d.reached(confirmBy(d) + 1),
};

// ---- the parcel ----

export const courierSays = (what: "collected" | "delivered" | "undeliverable"): Condition => ({
  watch: [...shared("said-parcels"), "var:parcel", "clock"],
  holds: (d) => !!facts(d, "said-parcels")[d.get("var:parcel")]?.[what] && (what !== "delivered" || { deliveredAt: d.now() }),
});
export const goodsBack: Condition = { watch: [...shared("said-baskets"), ...OURS], holds: (d) => !!saidOfBasket(d).returned };
export const fortnightOver: Condition = {
  watch: ["clock", "var:deliveredAt"],
  holds: (d) => d.reached(d.get("var:deliveredAt") + 14 * DAY),
};
/** Cancelled, and the customer was not told yet that it is too late. */
export const cancelledAnew: Condition = {
  watch: [...cancelled.watch, "var:toldTooLate"],
  holds: (d) => !d.get("var:toldTooLate") && cancelled.holds(d),
};

// ---- the account ----

const ME = ["var:email", "var:seen", "var:seenClose"];
const saidOfMe = (d: View) => facts(d, "said-people")[d.get("var:email")] ?? {};
export const registers: Condition = {
  watch: [...shared("said-people"), ...ME],
  holds: (d) => {
    const next = saidOfMe(d).registered?.find((r: { n: number }) => r.n > (d.get("var:seen") ?? 0));
    return next ? { seen: next.n, link: next.n } : false;
  },
};
const click = (d: View) => facts(d, "said-links")[d.get("var:token")];
const LINK = [...shared("said-links"), "var:token", "var:tokenAt"];
export const clickedInTime: Condition = {
  watch: LINK,
  holds: (d) => !!click(d) && click(d).at <= d.get("var:tokenAt") + DAY && { provenAt: click(d).at },
};
export const clickedLate: Condition = {
  watch: LINK,
  holds: (d) => !!click(d) && click(d).at > d.get("var:tokenAt") + DAY && { link: click(d).n },
};
export const wantsToLeave: Condition = {
  watch: [...shared("said-people"), ...ME, "var:provenAt"],
  holds: (d) => {
    const { close } = saidOfMe(d);
    return !!close && close.n > (d.get("var:seenClose") ?? 0) && close.at >= d.get("var:provenAt");
  },
};
/** Pressed "Order" since, signed in, on a basket that could still be ordered. */
export const staysAfterAll: Condition = {
  watch: [...shared("said-people", "orders"), ...ME],
  holds: (d) => {
    const { close } = saidOfMe(d);
    const again = Object.values(facts(d, "orders")).some((o) => o.pressedBy === d.get("var:email") && o.press > close.n);
    return again ? { seenClose: close.n } : false;
  },
};
/** Is something of this basket's order still going on: money to come, a parcel under way, a mail or a refund we owe? */
function isOpen(d: View, id: string) {
  const o = facts(d, "orders")[id];
  switch (o?.is) {
    case "paying":
    case "reviving":
      return true;
    case "paid":
      return facts(d, "parcels")[id]?.is !== "kept";
    case "returned":
      return facts(d, "payments")[o.paidWith]?.is !== "returned";
    case "cancelled":
    case "dropped":
      return !o.told;
    default:
      return false;
  }
}
export const nothingOpen: Condition = {
  watch: [...WHOSE, ...shared("orders", "parcels", "payments"), "var:email", "clock"],
  holds: (d) => {
    const close = saidOfMe(d).close;
    const open = Object.keys(facts(d, "said-baskets")).some((b) => ownerOf(d, b) === d.get("var:email") && isOpen(d, b));
    return !open && { seenClose: close.n };
  },
};
export { first };
