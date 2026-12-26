// The text and the filters are read from the request here and nowhere else.
export function search(books, request) {
  const text = (request.query.text ?? "").toLowerCase();
  const from = Number(request.query.from ?? 0);
  return books.filter((b) => b.title.toLowerCase().includes(text) && b.year >= from);
}
