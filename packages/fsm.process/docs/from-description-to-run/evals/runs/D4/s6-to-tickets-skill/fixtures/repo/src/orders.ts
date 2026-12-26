export type OrderLine = { product: string; quantity: number };
export type Order = { id: string; customer: string; lines: OrderLine[] };

const orders: Order[] = [];

export function createOrder(customer: string, lines: OrderLine[]): Order {
  if (lines.length === 0) throw new Error("no lines");
  const order = { id: String(orders.length + 1), customer, lines };
  orders.push(order);
  return order;
}
