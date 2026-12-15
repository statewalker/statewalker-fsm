// One spare of a thing slow to start (a CellB host tab, a CellB process), made ahead of the test
// that takes it, as Miniflare's process or CellB's isolates are kept warm: the CellB runtimes'
// first start then costs a test no more than its next ones. A spare can go on settling once it is
// made (cellb-browser's engine object starting, while the previous test runs): a take waits for
// that, a suite's prepare does not, so that its setup stays short.

/** A spare being made, and its settling once made. */
type Making<T> = { made: Promise<T>; settled: Promise<void> };

/**
 * A pool of one spare: `take(key)` gives the spare made for `key`, once `settle` (if any) has
 * resolved for it, and makes the next one. `settle` starts as soon as a spare is made; its failure
 * is the test's to meet, not the pool's.
 */
export function sparePool<T>(
  make: (key: string) => Promise<T>,
  discard: (made: T) => Promise<void>,
  settle?: (made: T) => Promise<void>,
) {
  let spare: ({ key: string } & Making<T>) | undefined;
  const making = (key: string): Making<T> => {
    const made = make(key);
    made.catch(() => {});
    const settled = settle
      ? made.then(settle).catch(() => {})
      : made.then(
          () => {},
          () => {},
        );
    return { made, settled };
  };
  const drop = (made: Promise<T>) =>
    void made.then(
      (m) => discard(m).catch(() => {}),
      () => {},
    );
  return {
    async take(key: string): Promise<T> {
      const ready = spare?.key === key ? spare : undefined;
      if (spare && !ready) drop(spare.made);
      spare = undefined;
      // A spare that failed is no answer: a fresh one is, or its error.
      let taken = ready ?? making(key);
      const made = await taken.made.catch((error) => {
        if (!ready) throw error;
        taken = making(key);
        return taken.made;
      });
      spare = { key, ...making(key) };
      await taken.settled;
      return made;
    },
    /** Makes the spare for `key` (and waits for it) unless there is one; a failure is the take's. */
    async prepare(key: string): Promise<void> {
      if (spare?.key !== key) {
        if (spare) drop(spare.made);
        spare = { key, ...making(key) };
      }
      await spare.made.catch(() => {});
    },
    /** The spare being made or made, if any (to look at it, not to take it). */
    spare(): Promise<T> | undefined {
      return spare?.made;
    },
    async close() {
      if (spare) drop(spare.made);
      spare = undefined;
    },
  };
}
