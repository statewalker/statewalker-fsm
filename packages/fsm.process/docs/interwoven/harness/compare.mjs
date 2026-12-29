// What a case should have led to, held against what it led to: the effects that matter, as counted lines with their time.
const HOUR = 36e5;
/** lines: [{ key, at, grave?, loose? }] of the reference and of the design. Gives what is missing, extra or late. */
export function compare(want, got) {
  const out = [];
  const group = (l) => {
    const m = new Map();
    for (const x of l) (m.get(x.key) ?? m.set(x.key, []).get(x.key)).push(x);
    return m;
  };
  const w = group(want);
  const g = group(got);
  for (const [key, l] of w) {
    const have = [...(g.get(key) ?? [])];
    for (const x of l) {
      if (!have.length) {
        out.push({ fault: "missing", key, grave: !!x.grave, only: x.only });
        continue;
      }
      // the one nearest in time
      have.sort((a, b) => Math.abs(a.at - x.at) - Math.abs(b.at - x.at));
      const h = have.shift();
      if (!x.loose && Math.abs(h.at - x.at) > HOUR)
        out.push({
          fault: h.at > x.at ? "late" : "early",
          key,
          hours: Math.round((h.at - x.at) / HOUR),
          grave: false,
        });
    }
    for (const h of have) out.push({ fault: "extra", key, grave: !!h.grave, only: h.only });
  }
  for (const [key, l] of g)
    if (!w.has(key))
      for (const x of l) out.push({ fault: "extra", key, grave: !!x.grave, only: x.only });
  // some lines count one way only: goods held for nothing are a fault, goods let go of after delivery are none
  return out.filter((x) => !x.only || x.only === x.fault).map(({ only: _, ...x }) => x);
}
