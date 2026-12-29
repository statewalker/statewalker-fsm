import { change, listen } from "../../lib/facts.ts";

/** What an outside event says, as a fact about one thing: file, id, and how it changes what was known. */
const SAYS = {
  "basket.changed": (p, n, at) => ["said-baskets", p.basket, (b) => ({ ...b, items: p.items, changed: at })],
  "basket.order": (p, n, at) => ["said-baskets", p.basket, (b) => add(b, "pressed", { n, at, email: p.email })],
  "customer.cancelled": (p, n) => ["said-baskets", p.basket, (b) => ({ ...b, cancelled: n })],
  "warehouse.returned": (p, n) => ["said-baskets", p.basket, (b) => ({ ...b, returned: n })],
  "customer.registered": (p, n, at) => ["said-people", p.email, (x) => add(x, "registered", { n, at, basket: p.basket })],
  "customer.signedIn": (p, n, at) => ["said-people", p.email, (x) => add(x, "signedIn", { n, at, basket: p.basket })],
  "customer.closeAccount": (p, n, at) => ["said-people", p.email, (x) => ({ ...x, close: { n, at } })],
  "customer.linkClicked": (p, n, at) => ["said-links", p.token, (x) => x ?? { n, at }],
  "payment.notice": (p, n, at) => ["said-payments", p.payment, (x) => ({ [p.says]: n, ...(p.says === "confirmed" && { confirmedAt: at }), ...x })],
  "courier.notice": (p, n) => ["said-parcels", p.parcel, (x) => ({ [p.says]: n, ...x })],
};
const add = (old, list, entry) =>
  old?.[list]?.some((x) => x.n === entry.n) ? old : { ...old, [list]: [...(old?.[list] ?? []), entry] };

export async function Serve(ctx) {
  await listen(
    ctx,
    (e, n) => change(ctx, ...SAYS[e.type](e.payload, n, e.at)),
    ({ type, payload: { email, basket } }) => [
      ...(email ? [["Account", { email }]] : []),
      ...(type.startsWith("basket.") ? [["Basket", { basket }]] : []),
      ...(type === "basket.order" ? [["Order", { basket }]] : []),
    ],
  );
}
