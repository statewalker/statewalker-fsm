// Download the cart: exportCart(items, "csv") returns CSV text, one line per line item.
export function exportCart(items, format = "csv") {
  if (format !== "csv") throw new Error(`unknown format ${format}`);
  return ["title,price,quantity", ...items.map((i) => `${i.title},${i.price},${i.quantity ?? 1}`)].join("\n");
}
