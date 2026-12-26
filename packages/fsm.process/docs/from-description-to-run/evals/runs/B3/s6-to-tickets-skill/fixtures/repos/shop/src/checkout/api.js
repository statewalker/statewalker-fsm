// POST /checkout/pay: an order is paid by exactly one bank card, for its whole total.
export function pay(order, card, provider) {
  const receipt = provider.charge(card, order.totalCents);
  order.paidWith = "bank-card";
  order.paidCents = order.totalCents;
  return { orderId: order.id, receipt };
}
