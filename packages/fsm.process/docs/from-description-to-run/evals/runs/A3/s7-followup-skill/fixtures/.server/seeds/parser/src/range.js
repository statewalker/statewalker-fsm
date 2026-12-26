/** Parses "3" or "3-7" into { start, end }. Throws a RangeError on anything else. */
export function parseRange(text) {
  const m = /^(\d+)(?:-(\d+))?$/.exec(text);
  if (!m) throw new RangeError(`Not a page range: ${text}`);
  const start = Number(m[1]);
  const end = m[2] === undefined ? start : Number(m[2]);
  return { start, end };
}
