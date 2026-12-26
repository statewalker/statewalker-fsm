import { outbox } from './outbox.js';
export function placeOrder(db, customer, items) {
  const order = { id: db.orders.length + 1, customer, items };
  db.orders.push(order);
  outbox.add({ type: 'order-placed', order });
  return order;
}
