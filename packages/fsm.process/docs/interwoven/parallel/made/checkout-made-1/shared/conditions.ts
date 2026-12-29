// The shared facts of the shop, and the questions about them.
//
// said-baskets  basket  -> { items, touched, orderN, cancelN, returnedAt, gone }        Shop: what the website and warehouse said
// said-accounts email   -> { gen, confirmed, token, tokenAt, lastN, out: [mails] }      Shop
// said-tokens   token   -> { email }                                                    Shop
// said-owners   basket  -> { email, gen }                                               Shop: whose basket
// said-payments payment -> { confirmed, rejected }                                      Shop
// said-parcels  parcel  -> { collected, delivered, undeliverable }  (when first heard)  Shop
// closing       email:gen -> { is: asked | kept | closed }                              Shop and Customer decide against each other
// baskets       basket  -> { phase, open, used, email, gen }                            Basket
// money         basket  -> { amount, firstAt, reqs, told, seen, keep, back, returnAll, silent, done }  Basket and Money
import { facts, shared, type View } from "./facts.ts";

export const DAY = 864e5;
export const KEPT = 3 * DAY; // a basket
export const LINK = DAY; // a confirm-address link
export const PAY = 4 * DAY; // from the first request
export const RETURN = 14 * DAY; // after delivery

type Any = any;

export const account = (email: string, gen: number) => `${email}:${gen}`;

/** Is a wish to order still standing: pressed, and neither cancelled nor used up since. */
export const wishes = (said: Any, status: Any) =>
  !!said?.orderN && said.orderN > (said.cancelN ?? 0) && said.orderN > (status?.used ?? 0);

/** A basket that is still shopping (never held) is thrown away three days after it was last touched. */
export const shopping = (status: Any) => !status?.phase || status.phase === "shopping";
export const expired = (said: Any, status: Any, at: number) =>
  !!said?.gone || (shopping(status) && said?.touched !== undefined && at >= said.touched + KEPT);

export const confirmed = (money: Any, payments: Any, p: string) => !!(money?.seen?.[p] || payments?.[p]?.confirmed);
export const paidWith = (money: Any, payments: Any): string | undefined =>
  (money?.reqs ?? []).find((p: string) => confirmed(money, payments, p));
/** The next payment whose money has to go back. */
export const due = (money: Any, payments: Any): string | undefined =>
  (money?.reqs ?? []).find(
    (p: string) =>
      !money.done?.[p] &&
      confirmed(money, payments, p) &&
      (money.back?.[p] || money.returnAll || (money.keep && money.keep !== p)),
  );

/** Is anything of this account still going on? */
export function somethingOpen(d: View, email: string, gen: number) {
  const owners = facts(d, "said-owners");
  const said = facts(d, "said-baskets");
  const status = facts(d, "baskets");
  const money = facts(d, "money");
  const payments = facts(d, "said-payments");
  return Object.keys(owners).some((b) => {
    const s = status[b];
    const mine = s?.email ? s : owners[b]; // who ordered it, once it is held
    if (mine.email !== email || mine.gen !== gen) return false;
    if (s?.open) return true;
    if (due(money[b], payments)) return true; // money on its way back
    if (s?.phase === "dropped" && paidWith(money[b], payments) && !money[b].returnAll) return true; // late money
    // "Order" was pressed and the basket has not got to it yet
    return shopping(s) && !said[b]?.gone && wishes(said[b], s) && owners[b].email === email && owners[b].gen === gen;
  });
}
export const OPEN_FILES = shared("said-owners", "said-baskets", "baskets", "money", "said-payments");
