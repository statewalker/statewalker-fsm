// Run-wide pages of the history: the entries of a run's instances after a stamp, merged by stamp,
// up to a limit. Each instance's log is read lazily from the chunk holding the stamp, and the merge
// stops once the page is full, so a page costs what it holds, not the history's length.
import type { HistoryEntry } from "./entries.ts";

/** A page of a run's history: its entries in stamp order, and where the next page starts. */
export type HistoryPage = {
  entries: HistoryEntry[];
  /** The stamp to read on from, when the limit cut the page. */
  next?: string;
};

export type PageQuery = {
  /** Entries after this stamp (from the first when absent). */
  since?: string;
  /** At most this many entries (all when absent). */
  limit?: number;
  /** Only these instances (every instance of the run when absent). */
  instances?: string[];
};

type Head = { entry: HistoryEntry; rest: AsyncIterator<HistoryEntry> };

/** A min-heap of instance heads by the stamp of their next entry. */
class Heads {
  private readonly items: Head[] = [];

  get size() {
    return this.items.length;
  }

  push(head: Head) {
    const items = this.items;
    items.push(head);
    let i = items.length - 1;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (items[up].entry.stamp <= items[i].entry.stamp) break;
      [items[up], items[i]] = [items[i], items[up]];
      i = up;
    }
  }

  pop(): Head | undefined {
    const items = this.items;
    const top = items[0];
    const last = items.pop();
    if (items.length && last) {
      items[0] = last;
      let i = 0;
      for (;;) {
        const [l, r] = [2 * i + 1, 2 * i + 2];
        let min = i;
        if (l < items.length && items[l].entry.stamp < items[min].entry.stamp) min = l;
        if (r < items.length && items[r].entry.stamp < items[min].entry.stamp) min = r;
        if (min === i) break;
        [items[min], items[i]] = [items[i], items[min]];
        i = min;
      }
    }
    return top;
  }
}

/**
 * A page of the entries `read` gives for each of `instances` after `since`, merged by stamp.
 * `read(instance, since)` reads one instance's entries after a stamp, in order.
 */
export async function readPage(
  instances: string[],
  read: (instance: string, since?: string) => AsyncIterable<HistoryEntry>,
  query: Omit<PageQuery, "instances"> = {},
): Promise<HistoryPage> {
  const limit = query.limit ?? Number.POSITIVE_INFINITY;
  if (limit <= 0) return { entries: [] };
  const heads = new Heads();
  const next = async (rest: AsyncIterator<HistoryEntry>) => {
    const step = await rest.next();
    if (!step.done) heads.push({ entry: step.value, rest });
  };
  await Promise.all(
    instances.map((instance) => next(read(instance, query.since)[Symbol.asyncIterator]())),
  );
  const entries: HistoryEntry[] = [];
  while (heads.size) {
    const head = heads.pop() as Head;
    if (entries.length >= limit) {
      // One more entry exists: the page was cut. Stop the readers still open.
      await head.rest.return?.();
      for (let h = heads.pop(); h; h = heads.pop()) await h.rest.return?.();
      return { entries, next: entries[entries.length - 1].stamp };
    }
    entries.push(head.entry);
    await next(head.rest);
  }
  return { entries };
}
