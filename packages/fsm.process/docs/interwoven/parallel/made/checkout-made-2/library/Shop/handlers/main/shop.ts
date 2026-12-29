// The parent's ear: writes down what was said, decides nothing, starts the children.
import { change, listen } from "../../lib/facts.ts";
import { BASKET_KEPT, safe } from "../../lib/words.ts";

const read = async (ctx, file) => JSON.parse((await ctx.shared.read(`${file}.json`))?.content ?? "{}");

/** A basket we threw away is of no interest, whatever happens to it. */
const thrownAway = async (ctx, basket, at) => {
  const s = (await read(ctx, "said-baskets"))[basket];
  return (await read(ctx, "baskets"))[basket]?.is === "gone" || (s?.touched !== undefined && at >= s.touched + BASKET_KEPT);
};
const sayBasket = (ctx, basket, what) => change(ctx, "said-baskets", basket, (old) => ({ ...old, ...what }));
const sayCustomer = (ctx, email, what) => change(ctx, "said-customers", email, (old) => ({ ...old, ...what(old ?? {}) }));
const own = (ctx, basket, email) => change(ctx, "said-owners", basket, (old) => old ?? email);

async function note(ctx, { type, payload: p, at }, n) {
  if (type === "basket.changed") {
    if (!(await thrownAway(ctx, p.basket, at))) await sayBasket(ctx, p.basket, { items: p.items, touched: at });
  } else if (type === "basket.order") {
    const over = await thrownAway(ctx, p.basket, at);
    if (!over) await sayBasket(ctx, p.basket, { order: n, touched: at });
    if (p.email) {
      // pressed while signed in
      if (!over) await own(ctx, p.basket, p.email);
      await sayCustomer(ctx, p.email, (old) => ({ sign: n, ...(over ? {} : { orders: { ...old.orders, [p.basket]: n } }) }));
    }
  } else if (type === "customer.registered") {
    // registering with a confirmed address changes nothing
    if (p.basket && (await read(ctx, "accounts"))[p.email]?.is !== "confirmed") await own(ctx, p.basket, p.email);
    await sayCustomer(ctx, p.email, () => ({ reg: n }));
  } else if (type === "customer.signedIn") {
    if (p.basket) await own(ctx, p.basket, p.email);
    await sayCustomer(ctx, p.email, () => ({ sign: n }));
  } else if (type === "customer.closeAccount") {
    await sayCustomer(ctx, p.email, () => ({ close: n }));
  } else if (type === "customer.cancelled") {
    await sayBasket(ctx, p.basket, { cancel: n });
  } else if (type === "customer.linkClicked") {
    await change(ctx, "said-clicks", p.token, (old) => old ?? { at });
  } else if (type === "payment.notice") {
    // each thing said stays said: confirmed is true whatever else comes before or after
    if (p.says !== "authorised") await change(ctx, "said-payments", p.payment, (old) => ({ ...old, [p.says]: true }));
  } else if (type === "courier.notice") {
    await change(ctx, "said-parcels", p.parcel, (old) => (old?.[p.says] ? undefined : { ...old, [p.says]: at }));
  } else if (type === "warehouse.returned") {
    await change(ctx, "said-returns", p.basket, (old) => old ?? { at });
  }
}

function children({ type, payload: p }) {
  const basket = ["Basket", { basket: p.basket }];
  const customer = (email) => ["Customer", { id: safe(email), email }];
  if (type === "basket.changed") return [basket];
  if (type === "basket.order")
    return [
      basket,
      ["Order", { basket: p.basket }],
      ...[1, 2, 3].map((k) => ["Payment", { basket: p.basket, k }]),
      ...(p.email ? [customer(p.email)] : []),
    ];
  if (["customer.registered", "customer.signedIn", "customer.closeAccount"].includes(type)) return [customer(p.email)];
  return [];
}

export async function Serve(ctx) {
  await listen(ctx, (e, n) => note(ctx, e, n), children);
}
