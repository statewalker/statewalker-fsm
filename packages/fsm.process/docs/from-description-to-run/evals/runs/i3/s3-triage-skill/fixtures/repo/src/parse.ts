export function parse(text: string) {
  const first = text.split("\n")[0];
  return first.trim().split(" "); // crashes on undefined lines in older versions
}
