// Centimetres between two plants of one crop: the widest value printed on the seed packets (ADR 2).
const SPACING = new Map([["basil", 25], ["carrot", 5], ["sunflower", 45], ["tomato", 50]]);

export function spacing(crop) {
  if (!SPACING.has(crop)) throw new Error(`unknown crop: ${crop}`);
  return SPACING.get(crop);
}
