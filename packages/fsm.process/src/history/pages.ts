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

/** A binary heap of items by a stamp: the first in `before`'s order on top. */
class Heap<T> {
  private readonly items: T[] = [];

  constructor(
    private readonly stampOf: (item: T) => string,
    private readonly before: (a: string, b: string) => boolean,
  ) {}

  get size() {
    return this.items.length;
  }

  private first(a: T, b: T) {
    return this.before(this.stampOf(a), this.stampOf(b));
  }

  push(item: T) {
    const items = this.items;
    items.push(item);
    let i = items.length - 1;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (!this.first(items[i], items[up])) break;
      [items[up], items[i]] = [items[i], items[up]];
      i = up;
    }
  }

  pop(): T | undefined {
    const items = this.items;
    const top = items[0];
    const last = items.pop();
    if (items.length && last !== undefined) {
      items[0] = last;
      let i = 0;
      for (;;) {
        const [l, r] = [2 * i + 1, 2 * i + 2];
        let top = i;
        if (l < items.length && this.first(items[l], items[top])) top = l;
        if (r < items.length && this.first(items[r], items[top])) top = r;
        if (top === i) break;
        [items[top], items[i]] = [items[i], items[top]];
        i = top;
      }
    }
    return top;
  }
}

/**
 * A forward head: an instance's next entry not taken yet, or only a lower bound on its stamp (not
 * read yet).
 */
type Head =
  | { stamp: string; entry: HistoryEntry; rest: AsyncIterator<HistoryEntry> }
  | { stamp: string; instance: string; entry?: undefined };

/** A page, and where each instance it did not finish stands: a bound for the next page. */
export type PageRead = HistoryPage & {
  /**
   * When the page was cut: each instance with entries left, by the stamp of its next entry (or a
   * lower bound on it). A page from `next` can take it as `bounds` (statewalker-fsm#289).
   */
  ahead?: Map<string, string>;
};

/**
 * A page of the entries `read` gives for each of `instances` after `since`, merged by stamp.
 * `read(instance, since)` reads one instance's entries after a stamp, in order. An instance with a
 * lower bound on its next entry's stamp (`bounds`, after `since`) is read only once the page
 * reaches that stamp.
 */
export async function readPage(
  instances: string[],
  read: (instance: string, since?: string) => AsyncIterable<HistoryEntry>,
  query: Omit<PageQuery, "instances"> = {},
  bounds?: ReadonlyMap<string, string>,
): Promise<PageRead> {
  const limit = query.limit ?? Number.POSITIVE_INFINITY;
  if (limit <= 0) return { entries: [] };
  const heads = new Heap<Head>(
    (h) => h.stamp,
    (a, b) => a < b,
  );
  const next = async (rest: AsyncIterator<HistoryEntry>) => {
    const step = await rest.next();
    if (!step.done) heads.push({ stamp: step.value.stamp, entry: step.value, rest });
  };
  const open = (instance: string) => next(read(instance, query.since)[Symbol.asyncIterator]());
  const unknown: string[] = [];
  for (const instance of instances) {
    const bound = bounds?.get(instance);
    if (bound === undefined) unknown.push(instance);
    else heads.push({ stamp: bound, instance });
  }
  await Promise.all(unknown.map(open));
  const entries: HistoryEntry[] = [];
  while (heads.size) {
    const head = heads.pop() as Head;
    if (entries.length >= limit) {
      // One more entry may exist: the page was cut. Stop the readers still open.
      const ahead = new Map<string, string>();
      for (let h: Head | undefined = head; h; h = heads.pop()) {
        ahead.set(h.entry ? h.entry.instance : h.instance, h.stamp);
        if (h.entry) await h.rest.return?.();
      }
      return { entries, next: entries[entries.length - 1].stamp, ahead };
    }
    if (!head.entry) {
      await open(head.instance);
      continue;
    }
    entries.push(head.entry);
    await next(head.rest);
  }
  return { entries };
}

export type LastPageQuery = {
  /** At most this many entries (all when absent). */
  limit?: number;
  /**
   * The stamp of the last entry of instances known not to write more (ended ones): such an
   * instance is read only once the page reaches back to it.
   */
  last?: ReadonlyMap<string, string>;
};

/** A backwards head: an instance's newest entry not taken yet, or only a bound on it (not read). */
type BackHead =
  | { stamp: string; entry: HistoryEntry; rest: AsyncIterator<HistoryEntry> }
  | { stamp: string; instance: string; entry?: undefined };

/**
 * The last page of the entries `readBack` gives for each of `instances`, merged by stamp and
 * given oldest first. `readBack(instance)` reads one instance's entries newest first. An instance
 * with a known last stamp (`last`) is read only when the page reaches back to that stamp.
 */
export async function readLastPage(
  instances: string[],
  readBack: (instance: string) => AsyncIterable<HistoryEntry>,
  query: LastPageQuery = {},
): Promise<HistoryPage> {
  const limit = query.limit ?? Number.POSITIVE_INFINITY;
  if (limit <= 0) return { entries: [] };
  const heads = new Heap<BackHead>(
    (h) => h.stamp,
    (a, b) => a > b,
  );
  const next = async (rest: AsyncIterator<HistoryEntry>) => {
    const step = await rest.next();
    if (!step.done) heads.push({ stamp: step.value.stamp, entry: step.value, rest });
  };
  const open = (instance: string) => next(readBack(instance)[Symbol.asyncIterator]());
  const unknown: string[] = [];
  for (const instance of instances) {
    const known = query.last?.get(instance);
    if (known === undefined) unknown.push(instance);
    else heads.push({ stamp: known, instance });
  }
  await Promise.all(unknown.map(open));
  const newest: HistoryEntry[] = [];
  try {
    while (heads.size && newest.length < limit) {
      const head = heads.pop() as BackHead;
      if (head.entry === undefined) {
        await open(head.instance);
        continue;
      }
      newest.push(head.entry);
      await next(head.rest);
    }
  } finally {
    for (let h = heads.pop(); h; h = heads.pop()) if (h.entry) await h.rest.return?.();
  }
  return { entries: newest.reverse() };
}
