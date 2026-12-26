// An order: { id, customer, discount, lines: [{ price, quantity }] }
export function orderTotal(order) {
  return order.lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
}

export function filterByCustomer(orders, name) {
  return orders.filter((order) => order.customer.toLowerCase().includes(name.toLowerCase()));
}
