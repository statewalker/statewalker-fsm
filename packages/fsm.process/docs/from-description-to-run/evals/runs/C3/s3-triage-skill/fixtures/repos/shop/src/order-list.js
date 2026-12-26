import { filterByCustomer, orderTotal } from "./orders.js";

// The order list, one line per order; `search` keeps the orders of the customers whose name holds it.
export function renderOrderList(orders, { search = "" } = {}) {
  return filterByCustomer(orders, search).map((o) => `${o.id} ${o.customer} ${orderTotal(o)}`).join("\n");
}
