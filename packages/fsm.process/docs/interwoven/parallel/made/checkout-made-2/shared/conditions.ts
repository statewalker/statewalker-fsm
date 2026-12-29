// The questions about shared facts.
//
// Written by Shop (what the outside said): said-baskets, said-owners (whose basket), said-customers, said-clicks,
// said-payments, said-parcels, said-returns.
// Written by the others (what became of things):
//   baskets   Basket: bought, or gone (thrown away)
//   deals     Basket and Order: is something of this basket open, over, or was it short?
//   asks      Order: up to which request it asks for money, and whether open requests shall stop
//   money     Payment and Order, against each other: paid (by which request), cancelled or dropped
//   payments  Payment: what became of each request
//   accounts  Customer: unconfirmed, confirmed or closed, and how often it was erased
//   links     Customer: the one living link of an address
import { answered, type Condition, facts, shared, type View } from "./facts.ts";
import { BASKET_KEPT, LINK_GOOD, MONEY_AWAITED, SEND_BACK } from "./words.ts";

const v = (d: View, name: string) => d.get(`var:${name}`);
const fact = (d: View, file: string, id: string) => facts(d, file)[id];
const when = (files: string[], holds: Condition["holds"], vars: string[] = [], clock = false): Condition => ({
  watch: [...shared(...files), ...vars.map((n) => `var:${n}`), ...(clock ? ["clock"] : [])],
  holds,
});

export const never: Condition = { watch: ["clock"], holds: () => false };

/** Both conditions; the variables of both. */
export const both = (a: Condition, b: Condition): Condition => ({
  watch: [...new Set([...a.watch, ...b.watch])],
  holds: (d) => {
    const x = a.holds(d);
    const y = x && b.holds(d);
    if (!x || !y) return false;
    return { ...(x === true ? {} : x), ...(y === true ? {} : y) };
  },
});

// --- the account ------------------------------------------------------------------------------------------------------

const erasedSoFar = (d: View, email: string) => fact(d, "accounts", email)?.erased ?? 0;
/** The account was erased since this began: it gets no more mail about it. */
const accountGone: Condition = when(["accounts"], (d) => erasedSoFar(d, v(d, "email")) > (v(d, "gen") ?? 0), ["email", "gen"]);
/** The mail of the call `name` is answered, or there is nobody to send it to any more. */
export const mailed = (name: string): Condition => {
  const sent = answered(name);
  return {
    watch: [...new Set([...accountGone.watch, ...sent.watch])],
    holds: (d) => !!(accountGone.holds(d) || sent.holds(d as never)),
  };
};

// --- the basket -------------------------------------------------------------------------------------------------------

const basketSaid = (d: View, b = v(d, "basket")) => fact(d, "said-baskets", b) ?? {};
const wishLives = (s) => (s.order ?? 0) > (s.cancel ?? 0);

export const basketExpired: Condition = when(["said-baskets"], (d) => !!basketSaid(d).touched && d.reached(basketSaid(d).touched + BASKET_KEPT), ["basket"], true);
export const basketIs = (is: "bought" | "gone"): Condition =>
  when(["baskets"], (d) => fact(d, "baskets", v(d, "basket"))?.is === is, ["basket"]);

/** "Order" stands, we know whose basket it is, the address is confirmed, and there is something in it. */
export const readyToOrder: Condition = when(
  ["said-baskets", "said-owners", "accounts"],
  (d) => {
    const s = basketSaid(d);
    const email = fact(d, "said-owners", v(d, "basket"));
    if (!wishLives(s) || s.order <= (v(d, "tried") ?? 0) || !s.items?.length || !email) return false;
    const account = fact(d, "accounts", email);
    return account?.is === "confirmed" && { wish: s.order, items: s.items, email, gen: account.erased ?? 0 };
  },
  ["basket", "tried"],
);
/** The warehouse's answer, seen together with what was said of the basket. */
const holdAnswer = (to: (a, s) => false | Record<string, unknown>): Condition => {
  const job = answered("hold", (a, d) => to(a, basketSaid(d)));
  return { watch: [...job.watch, ...shared("said-baskets"), "var:basket"], holds: (d) => job.holds(d as never) };
};
export const held: Condition = holdAnswer((a, s) => a.ok && { hold: a.hold, wish: s.order });
// presses made until now are answered by this; a wish cancelled meanwhile is forgotten without a word
export const short: Condition = holdAnswer((a, s) => !a.ok && { missing: a.missing ?? [], tried: s.order, forgotten: !wishLives(s) });

// --- money ------------------------------------------------------------------------------------------------------------

const money = (d: View) => fact(d, "money", v(d, "basket"));
const asks = (d: View) => fact(d, "asks", v(d, "basket"));
const request = (d: View, k = v(d, "k")) => fact(d, "payments", `${v(d, "basket")}-${k}`);
const notice = (d: View) => fact(d, "said-payments", v(d, "payment")) ?? {};

export const bought: Condition = when(
  ["baskets"],
  (d) => {
    const b = fact(d, "baskets", v(d, "basket"));
    return b?.is === "bought" && { email: b.email, items: b.items, amount: b.amount, hold: b.hold, since: b.wish, gen: b.gen, k: 1, now: d.now() };
  },
  ["basket"],
  true,
);
/** Bought, but cancelled while the warehouse was still answering: no money is asked for. */
export const boughtCancelled: Condition = {
  watch: [...bought.watch, ...shared("said-baskets")],
  holds: (d) => {
    const b = bought.holds(d) as { since: number } | false;
    return !!b && (basketSaid(d).cancel ?? 0) > b.since && b;
  },
};
/** The customer cancelled, after what was dealt with already (`since`). */
export const cancelled: Condition = when(["said-baskets"], (d) => (basketSaid(d).cancel ?? 0) > v(d, "since") && { since: basketSaid(d).cancel }, ["basket", "since"]);
export const paid: Condition = when(["money"], (d) => money(d)?.is === "paid" && { payment: money(d).payment }, ["basket"]);
export const moneyIs = (is: "cancelled" | "dropped"): Condition => when(["money"], (d) => money(d)?.is === is, ["basket"]);
export const rejected = (last: boolean): Condition =>
  when(["payments"], (d) => request(d)?.is === "rejected" && (v(d, "k") >= 3) === last, ["basket", "k"]);
export const moneyOverdue: Condition = when(["asks"], (d) => !!asks(d)?.first && d.reached(asks(d).first + MONEY_AWAITED), ["basket"], true);
/** Every request that was asked for is stopped, rejected or confirmed. */
export const allSettled: Condition = when(
  ["asks", "payments"],
  (d) => {
    const upto = asks(d)?.upto;
    if (!upto) return true;
    for (let k = 1; k <= upto; k++) if (!request(d, k)) return false;
    return true;
  },
  ["basket"],
);
export const nothingAsked: Condition = when(["asks"], (d) => !asks(d), ["basket"]);

export const askedFor: Condition = when(
  ["asks", "money", "baskets"],
  (d) => {
    const b = fact(d, "baskets", v(d, "basket"));
    return asks(d)?.upto >= v(d, "k") && !asks(d).stop && !money(d) && { amount: b.amount, email: b.email, gen: b.gen };
  },
  ["basket", "k"],
);
/** Asked for, but not wanted any more before it was made. */
export const notWanted: Condition = when(["asks", "money"], (d) => asks(d)?.upto >= v(d, "k") && (!!asks(d).stop || !!money(d)), ["basket", "k"]);
export const stopWanted: Condition = when(["asks", "money"], (d) => !!asks(d)?.stop || !!money(d), ["basket"]);
export const saidConfirmed: Condition = when(["said-payments"], (d) => !!notice(d).confirmed, ["payment"]);
export const saidRejected: Condition = when(["said-payments"], (d) => !!notice(d).rejected, ["payment"]);
/** This request's money is what pays for the basket, or it is one too many. */
export const claimed = (mine: boolean): Condition =>
  when(["money", "payments"], (d) => request(d)?.is === "confirmed" && (money(d)?.is === "paid" && money(d).payment === v(d, "payment")) === mine, ["basket", "k", "payment"]);

// --- the parcel -------------------------------------------------------------------------------------------------------

const parcel = (d: View) => fact(d, "said-parcels", v(d, "parcel")) ?? {};
const back = (d: View) => fact(d, "said-returns", v(d, "basket"));

export const collected: Condition = when(["said-parcels"], (d) => !!parcel(d).collected, ["parcel"]);
export const delivered: Condition = when(["said-parcels"], (d) => !!parcel(d).delivered && { deliveredAt: parcel(d).delivered }, ["parcel"]);
export const undeliverable: Condition = when(["said-parcels"], (d) => !!parcel(d).undeliverable, ["parcel"]);
export const cameBack: Condition = when(["said-returns"], (d) => !!back(d), ["basket"]);
export const cameBackInTime: Condition = when(["said-returns"], (d) => !!back(d) && back(d).at <= v(d, "deliveredAt") + SEND_BACK, ["basket", "deliveredAt"]);
export const cameBackLate: Condition = when(["said-returns"], (d) => !!back(d) && back(d).at > v(d, "deliveredAt") + SEND_BACK, ["basket", "deliveredAt"]);
export const sendBackOver: Condition = when([], (d) => d.reached(v(d, "deliveredAt") + SEND_BACK), ["deliveredAt"], true);
export const fromIs = (from: string): Condition => when([], (d) => v(d, "from") === from, ["from"]);

/** Money that comes after giving up: is there still somebody to sell to? */
export const paidAfterDrop = (gone: boolean): Condition =>
  when(
    ["money", "accounts", "said-baskets"],
    (d) => money(d)?.is === "paid" && (erasedSoFar(d, v(d, "email")) > v(d, "gen")) === gone && { payment: money(d).payment, since: basketSaid(d).cancel ?? 0 },
    ["basket", "email", "gen"],
  );

// --- the customer -----------------------------------------------------------------------------------------------------

const me = (d: View) => fact(d, "said-customers", v(d, "email")) ?? {};
const newer = (d: View, what: string, seen: string) => (me(d)[what] ?? 0) > (v(d, seen) ?? 0);
const MINE = ["said-customers"];

export const registered: Condition = when(MINE, (d) => newer(d, "reg", "seenReg") && { seenReg: me(d).reg, why: `reg${me(d).reg}`, linkFrom: d.now(), seenSign: me(d).sign ?? 0 }, ["email", "seenReg"], true);
/** Registering after the account was closed: whatever was asked of the old account is over. */
export const registeredAnew: Condition = {
  watch: registered.watch,
  holds: (d) => {
    const found = registered.holds(d) as Record<string, unknown> | false;
    return !!found && { ...found, seenClose: me(d).close ?? 0 };
  },
};
export const signedIn: Condition = when(MINE, (d) => newer(d, "sign", "seenSign") && { seenSign: me(d).sign }, ["email", "seenSign"]);
/** Only a signed-in customer can ask: so the address is confirmed, even if we did not hear them sign in yet. */
export const askedBeforeKnown: Condition = when(MINE, (d) => newer(d, "close", "seenClose"), ["email", "seenClose"]);
export const askedToClose: Condition = when(MINE, (d) => newer(d, "close", "seenClose") && { seenClose: me(d).close }, ["email", "seenClose"]);

const clickOn = (d: View) => {
  const link = fact(d, "links", v(d, "email"));
  const click = link && fact(d, "said-clicks", link.token);
  return click && { click, late: click.at > link.made + LINK_GOOD };
};
export const clickedInTime: Condition = when(["links", "said-clicks"], (d) => !!clickOn(d) && !clickOn(d).late, ["email"]);
export const clickedLate: Condition = when(["links", "said-clicks"], (d) => !!clickOn(d)?.late && { why: `late-${fact(d, "links", v(d, "email")).token}`, linkFrom: d.now() }, ["email"], true);
export const linkMade: Condition = answered("link");

/** "Order" on another basket, being signed in, after the account was to be closed. */
export const orderedAnew: Condition = when(
  [...MINE, "deals", "baskets"],
  (d) =>
    Object.entries((me(d).orders ?? {}) as Record<string, number>).some(([b, n]) => {
      const deal = fact(d, "deals", b);
      const since = v(d, "seenClose");
      return n > since && fact(d, "baskets", b)?.is !== "gone" && (!deal || deal.is === "short" || deal.press >= since);
    }),
  ["email", "seenClose"],
);
/** No order waits for money or is on its way or may still come back, and none is about to begin. */
export const nothingOpen: Condition = when(
  ["deals", "payments", "said-owners", "said-baskets", "baskets", "accounts"],
  (d) => {
    const email = v(d, "email");
    const mine = (x) => x.email === email;
    if (Object.values(facts(d, "deals")).some((x) => mine(x) && x.is === "open")) return false;
    if (Object.values(facts(d, "payments")).some((x) => mine(x) && x.is === "surplus")) return false;
    const waiting = Object.entries(facts(d, "said-owners")).some(([b, owner]) => {
      if (owner !== email || fact(d, "baskets", b)) return false;
      const s = basketSaid(d, b);
      return wishLives(s) && s.order > (fact(d, "deals", b)?.press ?? 0) && !d.reached(s.touched + BASKET_KEPT);
    });
    return !waiting && { gen: erasedSoFar(d, email) + 1 };
  },
  ["email"],
  true,
);
