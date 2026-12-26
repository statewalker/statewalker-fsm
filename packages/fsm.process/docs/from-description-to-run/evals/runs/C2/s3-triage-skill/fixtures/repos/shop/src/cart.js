const codes = { TEN: 0.9 };
export const cart = () => ({ items: [], code: undefined });
export const add = (c, item) => ({ ...c, items: [...c.items, item] });
export const drop = (c, sku) => ({ ...c, items: c.items.filter((i) => i.sku !== sku) });
export function total(c) {
  const sum = c.items.reduce((a, i) => a + i.price * (i.quantity ?? 1), 0);
  const factor = codes[c.code] ?? 1;
  const withCode = sum * factor;
  return withCode * factor;
}
