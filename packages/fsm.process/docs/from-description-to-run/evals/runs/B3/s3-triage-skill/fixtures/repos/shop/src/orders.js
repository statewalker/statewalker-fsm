// The orders placed in a period, both days included (ISO dates).
export function ordersBetween(orders, from, to) {
  return orders.filter((order) => order.placedOn >= from && order.placedOn <= to);
}

export function ordersPage(orders, query = {}) {
  const shown = query.from && query.to ? ordersBetween(orders, query.from, query.to) : orders;
  return shown.map((order) => `${order.placedOn} ${order.id}`).join("\n");
}
