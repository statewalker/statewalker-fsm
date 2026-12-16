// The report: rows, total, footer.
export function total(rows) { return rows.filter((r) => r.amount > 0).reduce((s, r) => s + r.amount, 0); }
export function footer() { return "Generatd by Reports"; }
export function load(text) { return text.split("\n").filter(Boolean).map((l) => ({ amount: Number(l) })); }
