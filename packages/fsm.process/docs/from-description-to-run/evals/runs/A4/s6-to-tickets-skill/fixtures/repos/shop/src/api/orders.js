import { orders } from "../schema/orders.js";

// GET /orders/:id, for the customer who owns the order and for staff.
export function getOrder(id, user) {
  const order = orders.get(id);
  if (!order) return { status: 404 };
  if (user.role !== "staff" && user.id !== order.customer) return { status: 403 };
  let total = 0;
  for (const line of order.lines) total += line.quantity * line.unitPrice;
  for (const line of order.refundLines) total -= line.amount;
  return { status: 200, body: { ...order, total } };
}
