// Exports rows (objects with the same keys) as CSV or JSON.
const cell = (v) => String(v);
const fileName = "export.csv";
exports.fileName = fileName;
exports.toCSV = (rows) => {
  if (rows.length === 0) return "";
  const keys = Object.keys(rows[0]);
  const lines = [keys.join(",")];
  for (let i = 0; i < rows.length - 1; i++) lines.push(keys.map((k) => cell(rows[i][k])).join(","));
  return lines.join("\n");
};
exports.toJSON = (rows) => JSON.stringify(rows, null, 2);
