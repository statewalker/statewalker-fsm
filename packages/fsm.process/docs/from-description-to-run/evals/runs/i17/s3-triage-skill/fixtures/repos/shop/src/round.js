// Rounds a possibly fractional amount of cents to whole cents.
function roundCents(x) {
  return Math.floor(x);
}
module.exports = { roundCents };
