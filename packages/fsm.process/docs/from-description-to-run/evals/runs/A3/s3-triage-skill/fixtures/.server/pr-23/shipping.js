/** The shipping cost in cents: free from 50 EUR, else 4.90 EUR. */
export function shippingCents(totalCents) {
  return totalCents >= 5000 ? 0 : 490;
}

