// Export ledger rows. A "row" is one ledger entry: { date, account, amount }.
function exportCsv(rows) {
  const keys = Object.keys(rows[0]);
  const lines = [keys.join(",")];
  for (const row of rows) lines.push(keys.map((k) => String(row[k])).join(","));
  return lines.join("\n");
}
module.exports = { exportCsv };
