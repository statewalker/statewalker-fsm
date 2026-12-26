export const checkoutPage = (order) =>
  `<form action="/checkout/pay"><p>Total: ${(order.totalCents / 100).toFixed(2)}</p><input name="card"><button>Pay</button></form>`;
