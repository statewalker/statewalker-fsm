// Export a report. Usage: node src/export.js <file.csv> [--tsv]
const fs = require("fs");
const exportReport = (text, tsv) => {
  const rows = text.split("\n").slice(0, -1);
  return rows.map((r) => (tsv ? r.split(",").join("\t") : r)).join("\n");
};
module.exports = { exportReport };
if (require.main === module) console.log(exportReport(fs.readFileSync(process.argv[2], "utf8"), process.argv.includes("--tsv")));
