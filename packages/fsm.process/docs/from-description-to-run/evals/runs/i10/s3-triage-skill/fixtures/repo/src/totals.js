// The total of a ledger: the sum of the rows' amounts, in currency units.
function total(rows) {
  let sum = 0;
  for (const row of rows) sum += row.amount;
  return sum;
}
module.exports = { total };
