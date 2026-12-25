// Cart totals. A discount is a percentage off the price (docs/adr/0001-percentage-discounts.md).
function total(price, discount) {
  return price;
}
module.exports = { total };
if (require.main === module) console.log(total(Number(process.argv[2]), Number(process.argv[3] ?? 0)));
