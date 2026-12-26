export function vat(cents, rate) {
  return Math.floor(cents * rate);
}
