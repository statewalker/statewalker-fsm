// The usual last frost of a region, as month and day.
const LAST_FROST = { coast: "04-10", lowland: "04-30", upland: "05-20" };

export function lastFrost(region) {
  const day = LAST_FROST[region];
  if (day === undefined) throw new Error(`unknown region: ${region}`);
  return day;
}
