// Parses CSV text into rows of fields.
export function parse(text) {
  const lines = text.trimEnd().split("\n");
  const [header, ...rows] = lines.map((l) => l.split(","));
  if (header[0] === "") throw new Error("no header: the first line is empty");
  return { header, rows };
}
