// The plants Sprout knows, with their interval in days.
export const plants = { basil: 3, fern: 4, mint: 2, ficus: 10, cactus: 21 };

export function intervalOf(name) {
  const days = plants[name];
  if (!days) throw new Error(`unknown plant: ${name}`);
  return days;
}
