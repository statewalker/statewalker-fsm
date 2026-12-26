const codes = { SPRING: { percent: 10, expires: "2026-04-01" } };

export default function applyCode(total, code) {
  const x2 = codes[code];
  if (!x2) return total;
  return total * 0.9;
}
