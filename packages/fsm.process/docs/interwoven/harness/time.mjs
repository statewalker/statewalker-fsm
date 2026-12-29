// Times and durations of the simulated world, in ms.
export const UNIT = { second: 1e3, minute: 6e4, hour: 36e5, day: 864e5, week: 6048e5 };
export const ms = (d) => {
  if (typeof d === "number") return d;
  const m = /^([\d.]+)\s*(second|minute|hour|day|week)s?$/.exec(String(d).trim());
  if (!m) throw new Error(`"${d}" is no duration ("5 minutes")`);
  return Number(m[1]) * UNIT[m[2]];
};
export const START = Date.parse("2027-03-01T09:00:00Z");
export const iso = (t) => new Date(t).toISOString().slice(0, 16).replace("T", " ");
