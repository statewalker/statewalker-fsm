// One spare of a thing slow to start (a CellB host tab, a CellB process), made ahead of the test
// that takes it, as Miniflare's process or CellB's isolates are kept warm: the CellB runtimes'
// first start then costs a test no more than its next ones.

/**
 * A pool of one spare: `take(key)` gives the spare made for `key` and makes the next one, unless
 * told no next take of `key` comes (`next: false`, a seeded app's runtime: statewalker/cellb.dev#491).
 */
export function sparePool<T>(
  make: (key: string) => Promise<T>,
  discard: (made: T) => Promise<void>,
) {
  let spare: { key: string; made: Promise<T> } | undefined;
  const drop = (made: Promise<T>) =>
    void made.then(
      (m) => discard(m).catch(() => {}),
      () => {},
    );
  return {
    async take(key: string, { next = true }: { next?: boolean } = {}): Promise<T> {
      const ready = spare?.key === key ? spare.made : undefined;
      if (spare && !ready) drop(spare.made);
      spare = undefined;
      // A spare that failed is no answer: a fresh one is, or its error.
      const taken = ready ? await ready.catch(() => make(key)) : await make(key);
      if (next) {
        const made = make(key);
        made.catch(() => {});
        spare = { key, made };
      }
      return taken;
    },
    /** Makes the spare for `key` (and waits for it) unless there is one; a failure is the take's. */
    async prepare(key: string): Promise<void> {
      if (spare?.key !== key) {
        if (spare) drop(spare.made);
        const made = make(key);
        made.catch(() => {});
        spare = { key, made };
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
