// The plan as comma-separated text: a header, then a line per bed.
export function toCsv(plan) {
  const lines = plan.beds.map((b) => [b.name, b.plant, b.rows].join(","));
  return ["bed,plant,rows", ...lines].join("\n");
}
