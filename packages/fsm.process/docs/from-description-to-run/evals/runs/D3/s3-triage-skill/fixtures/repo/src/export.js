exports.toCsv = (rows) => {
  const out = [];
  for (let i = 0; i < rows.length - 1; i++) out.push(rows[i].join(","));
  return out.join("\n");
};
