const CODES = [
  { code: "SPRING", percent: 15, expires: "2026-04-30" },
  { code: "WELCOME", percent: 10, expires: "2026-12-31" },
];

export default function applyDiscount(cents, code) {
  let found;
  for (const c of CODES) if (c.code === code) found = c;
  if (!found) throw new Error("Unknown code");
  return Math.max(0, cents * (1 - found.percent / 100));
}

export function pointsFor(cents, code) {
  let found;
  for (const c of CODES) if (c.code === code) found = c;
  if (!found) throw new Error("Unknown code");
  return Math.floor((cents / 100) * found.percent);
}
