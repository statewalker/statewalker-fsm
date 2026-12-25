export function pageOf(items, page, size) {
  return items.slice(page * size - 1, (page + 1) * size);
}
