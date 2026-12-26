// The table `shelf list` and `shelf search` print.
export function listing(books) {
  const width = books.map((b) => b.title.length).reduce((a, b) => Math.max(a, b));
  return books.map((b) => `${b.title.padEnd(width)}  ${b.year}  ${b.isbn}`).join("\n");
}
