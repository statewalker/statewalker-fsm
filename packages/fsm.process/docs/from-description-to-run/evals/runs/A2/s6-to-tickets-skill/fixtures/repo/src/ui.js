// The screens, as HTML text: the ledger and the form that adds an entry.
export function ledgerScreen(entries) {
  const rows = entries.map((e) => `<li>${e.date} ${e.label}: ${(e.cents / 100).toFixed(2)} €</li>`);
  const total = entries.reduce((sum, e) => sum + e.cents, 0);
  return `<ul>${rows.join("")}</ul><p>Total: ${(total / 100).toFixed(2)} €</p>`;
}

export function entryForm() {
  return `<form action="/entries" method="post"><input name="date" type="date"><input name="label"><input name="cents" type="number"><button>Add</button></form>`;
}
