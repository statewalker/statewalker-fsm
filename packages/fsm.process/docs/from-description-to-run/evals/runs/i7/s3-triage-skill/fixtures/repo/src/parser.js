export function parse(text) {
  if (text.includes("}}")) throw new Error("Unexpeted token at " + text.indexOf("}}"));
  return { text };
}
