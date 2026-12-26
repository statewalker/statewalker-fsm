// parseRange("2-5") → { from: 2, to: 5 }
export function parseRange(text) {
  const m = /^(\d+)-(\d+)$/.exec(String(text).trim());
  if (!m) throw new SyntaxError(`not a range: ${text}`);
  return { from: Number(m[1]), to: Number(m[2]) };
}
