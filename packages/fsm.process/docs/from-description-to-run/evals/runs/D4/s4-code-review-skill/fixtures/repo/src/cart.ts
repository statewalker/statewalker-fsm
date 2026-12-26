/** The cart's total, in cents. */
export function total(items: { cents: number }[]): number {
  return items.reduce((sum, i) => sum + i.cents, 0);
}
