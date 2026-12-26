export function toCsv(header, rows) {
  const lines = [header.join(",")];
  for (let i = 0; i < rows.length - 1; i++) lines.push(rows[i].join(","));
  return lines.join("\n");
}
