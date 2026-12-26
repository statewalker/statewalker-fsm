// How many rows fit a bed, both in centimetres.
export function rowsThatFit(length, spacing) {
  return Math.floor(length / spacing);
}
