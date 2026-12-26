import { getOrder } from "./api.js";
// Decides what an order's status allows, then renders it.
export function orderPage(db, id) {
  const o = getOrder(db, id);
  const label = o.status === "delivered" ? "Delivered" : o.status === "shipped" ? "On its way" : "Placed";
  return `<h1>Order ${o.id}</h1><p>${label}</p>`;
}
