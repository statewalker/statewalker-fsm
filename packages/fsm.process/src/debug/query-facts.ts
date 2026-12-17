// The facts history queries run over, kept per run (statewalker-fsm#348). Deriving them on each
// query reads the run's whole history every time; instead each run's fold is kept and extended
// with the entries logged after its last one (a page `since` its last stamp), the way the visit
// index folds on from where it stopped: logs only grow, so what is folded stays true. An ended run
// logs nothing more, so once its fold reached its end a query reads nothing. A fold keeps only
// the tables the named queries read and each entry's stamp, never the entries. Kept in memory, per
// engine API, for the runs queried last, within a budget of entries across runs.
import {
  checkHistoryQuery,
  type History,
  HistoryFactFold,
  type HistoryQueryLimits,
  type HistoryQueryResult,
  NAMED_TABLES,
  type NamedHistoryQuery,
  queryFacts,
} from "../history/index.ts";

/**
 * History entries the kept folds hold at most, across runs (100,000: one run at the history query
 * limits). A fold holds about 0.37 KB an entry (test/debug/query-facts.test.ts measures it), so
 * the budget is about 37 MB; the Durable Object hosts keep half of it
 * (`DURABLE_OBJECT_MEMORY_PROFILE.queryFactEntries`).
 */
export const QUERY_FACTS_ENTRIES = 100_000;

export type QueryFactsOptions = {
  /** History entries the kept folds hold at most, across runs (`QUERY_FACTS_ENTRIES`). */
  entries?: number;
};

export type QueryFacts = {
  /** A named query over the run's facts, folded on first from the entries logged since. */
  query<Q extends NamedHistoryQuery>(
    run: string,
    query: Q,
    limits: HistoryQueryLimits,
  ): Promise<HistoryQueryResult<Q>>;
  /** Forgets a run (it changed in a way logs do not grow: archived, removed). */
  drop(run: string): void;
  /** The entries the kept folds hold, by run, the last queried last. */
  kept(): Map<string, number>;
};

type Kept = {
  fold: HistoryFactFold;
  /** The run's last commit, once the fold reached the end of a run that ended there. */
  complete?: string;
  /** The queries on it, one at a time: two folds of one run never interleave. */
  busy: Promise<unknown>;
};

export function createQueryFacts(
  source: {
    history: Pick<History, "page">;
    /** The run's last commit when it ended (it logs nothing more); undefined while it runs. */
    endedAt(run: string): Promise<string | undefined>;
  },
  options: QueryFactsOptions = {},
): QueryFacts {
  const budget = options.entries ?? QUERY_FACTS_ENTRIES;
  /** By run, the last queried last. */
  const runs = new Map<string, Kept>();

  const keptOf = (run: string): Kept => {
    let kept = runs.get(run);
    if (kept) runs.delete(run);
    else kept = { fold: new HistoryFactFold(NAMED_TABLES), busy: Promise.resolve() };
    runs.set(run, kept);
    return kept;
  };

  /**
   * Drops the runs queried longest ago past the budget; `run`, just queried, is not kept when it
   * is over the budget on its own (the others then stay).
   */
  function trim(run: string) {
    if ((runs.get(run)?.fold.count ?? 0) > budget) {
      runs.delete(run);
      return;
    }
    let total = 0;
    for (const kept of runs.values()) total += kept.fold.count;
    for (const [other, kept] of runs) {
      if (total <= budget) return;
      runs.delete(other);
      total -= kept.fold.count;
    }
  }

  /** Folds on through the entries logged since the fold's last one, as far as `limit` allows. */
  async function foldOn(run: string, kept: Kept, maxEntries: number) {
    const endedAt = await source.endedAt(run);
    if (kept.complete !== undefined && kept.complete === endedAt) return;
    kept.complete = undefined;
    // One entry past the limit tells a history too long from one that fits.
    const room = maxEntries + 1 - kept.fold.count;
    if (room <= 0) return;
    const since = kept.fold.last;
    const page = await source.history.page(run, {
      limit: room,
      ...(since !== undefined ? { since } : {}),
    });
    for (const entry of page.entries) kept.fold.add(entry);
    if (endedAt !== undefined && page.next === undefined) kept.complete = endedAt;
  }

  return {
    query(run, query, limits) {
      checkHistoryQuery(query);
      const kept = keptOf(run);
      const work = async () => {
        try {
          await foldOn(run, kept, limits.maxEntries);
        } catch (error) {
          // A fold that cannot go on (a run's logs replaced under it) is not kept.
          if (runs.get(run) === kept) runs.delete(run);
          throw error;
        }
        if (runs.get(run) === kept) trim(run);
        return queryFacts(kept.fold, query, limits);
      };
      const next = kept.busy.then(work);
      kept.busy = next.catch(() => {});
      return next;
    },
    drop(run) {
      runs.delete(run);
    },
    kept() {
      return new Map([...runs].map(([run, kept]) => [run, kept.fold.count]));
    },
  };
}
