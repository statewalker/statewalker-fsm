// Invoices: money is kept in cents (ADR 0001).
export const TAX_RATES = { DE: 0.16, FR: 0.2 };

export function round2(x) {
  return Math.round(x * 100) / 100;
}

// Total of an invoice's lines; discount is a fraction (0.1 = 10%).
export function invoiceTotal(invoice) {
  const sum = invoice.lines.reduce((s, l) => s + l.quantity * l.price, 0);
  return round2(sum);
}
