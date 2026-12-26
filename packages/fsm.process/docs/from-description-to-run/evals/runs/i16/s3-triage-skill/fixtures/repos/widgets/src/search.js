export function matches(query, title) {
  return title.toLowerCase().includes(query.toLowerCase());
}
