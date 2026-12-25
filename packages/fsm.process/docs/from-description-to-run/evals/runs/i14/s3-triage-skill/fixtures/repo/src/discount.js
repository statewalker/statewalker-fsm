// Discount codes: code → percentage.
const codes = { SAVE10: 10 };
function percent(code) {
  return codes[code] ?? 0;
}
module.exports = { percent };
if (require.main === module) console.log(percent(process.argv[2] ?? ""));
