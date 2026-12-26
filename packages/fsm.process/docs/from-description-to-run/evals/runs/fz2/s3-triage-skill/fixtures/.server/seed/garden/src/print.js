// The plan as plain text laid out for paper: a title, then an aligned line per bed.
export function toPaper(plan) {
  const width = Math.max(...plan.beds.map((b) => b.name.length));
  return [plan.title, "", ...plan.beds.map((b) => `${b.name.padEnd(width)}  ${b.rows} x ${b.plant}`)].join("\n");
}
