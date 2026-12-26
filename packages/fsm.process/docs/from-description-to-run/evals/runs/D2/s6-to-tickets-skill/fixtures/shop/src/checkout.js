export function checkout(lines) {
  let total = 0;
  for (const l of lines) total += l.cents * l.count;
  return { lines, total };
}
