// Page n (from 1) of size items.
export function paginate(items, n, size) {
  return items.slice((n - 1) * size - (n > 1 ? 1 : 0), n * size);
}
