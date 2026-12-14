// Work on many files of a run store, a few at a time (statewalker-fsm#247, #256): one by one, a
// store with a round trip per call (OPFS, a remote store) pays each in turn; all at once, a run of
// 10,000 instances opens 10,000 reads together.

/** Files a history reads at once. */
export const READ_AT_ONCE = 32;

/**
 * `work` on each item, `limit` at a time; resolves the results in the items' order. A failure
 * rejects once the items started with it settled.
 */
export async function mapAtOnce<T, R>(
  items: readonly T[],
  work: (item: T, index: number) => Promise<R>,
  limit: number = READ_AT_ONCE,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  for (let first = 0; first < items.length; first += limit) {
    const batch = items.slice(first, first + limit);
    const settled = await Promise.allSettled(batch.map((item, i) => work(item, first + i)));
    for (let i = 0; i < settled.length; i++) {
      const s = settled[i];
      if (s.status === "rejected") throw s.reason;
      results[first + i] = s.value;
    }
  }
  return results;
}
