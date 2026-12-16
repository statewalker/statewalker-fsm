// Products: edit one at a time.
export function editProduct(products, id, change) {
  return products.map((p) => (p.id === id ? { ...p, ...change } : p));
}
