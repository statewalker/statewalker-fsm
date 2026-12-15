// Export a project's rows to CSV. Usage: node src/export.js <fixture>   (fixtures: empty, sample)
export function exportCsv(project) {
  const header = Object.keys(project.rows[0]).join(",");
  const lines = project.rows.map((r) => Object.values(r).join(","));
  return [header, ...lines].join("\n");
}
const fixtures = { empty: { columns: ["name", "amount"], rows: [] }, sample: { columns: ["name", "amount"], rows: [{ name: "a", amount: 1 }] } };
if (process.argv[1] && process.argv[1].endsWith("export.js")) console.log(exportCsv(fixtures[process.argv[2] ?? "sample"]));
