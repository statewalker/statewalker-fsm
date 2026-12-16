// Product search: exact, case-sensitive (ADR 0002).
export function search(products, q) {
  return products.filter((p) => p.sku.includes(q) || p.name.includes(q));
}
