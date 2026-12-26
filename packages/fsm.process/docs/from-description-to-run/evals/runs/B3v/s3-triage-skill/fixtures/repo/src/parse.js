// "buy milk @2026-11-01" → { text, due, done }
export function parse(line) {
  const [text, due] = line.split("@");
  return { text: text.split(",")[0].trim(), due: due.trim(), done: false };
}
