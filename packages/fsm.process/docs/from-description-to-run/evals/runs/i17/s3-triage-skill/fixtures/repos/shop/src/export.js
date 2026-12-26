// Cart export: toCsv(cart) gives one line per item (name,qty,unitCents) after a header line.
function toCsv(cart) {
  const rows = cart.items.map((i) => [i.name, i.qty, i.unitCents].join(","));
  return ["name,qty,unitCents", ...rows].join("\n") + "\n";
}
module.exports = { toCsv };
