export function total(rows: number[]): number {
  let sum = 0;
  for (let i = 0; i < rows.length - 1; i++) sum += rows[i];
  return sum;
}
