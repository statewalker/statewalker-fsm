// The pacer (statewalker-fsm#226): an engine's commits run in slices of at most `commits`
// commits and `ms` milliseconds. Every run's gate asks it before each commit (`admit`); once a
// slice is spent the commits wait until the host begins the next one. A host whose events have a
// CPU limit (a Durable Object on workerd: 30 s per event) begins a slice at each event and, told
// the slice is spent, asks for another event (its alarm), so no single event carries a long run.
// The commit count bounds a slice where time does not pass during CPU work (workerd's clock
// advances only across I/O). Other work an event carries (a run repository's repack,
// statewalker-fsm#414) asks with its cost in commits: what is left of the slice must hold it, and
// a cost above a whole slice runs alone at a slice's start.

/** How much one slice holds: whichever bound comes first ends it. */
export type Slice = { commits: number; ms: number };

export type PacerOptions = {
  now?: () => number;
  /** Called once per slice, when its first commit over the bounds asks to commit. */
  onSpent?: () => void;
};

export class Pacer {
  private commits = 0;
  private began: number;
  private waiting: Array<{ cost: number; resolve: () => void }> = [];
  private reported = false;
  private readonly now: () => number;

  constructor(
    readonly slice: Slice,
    private readonly options: PacerOptions = {},
  ) {
    this.now = options.now ?? (() => Date.now());
    this.began = this.now();
  }

  /** Whether the current slice is spent: commits wait for the next one. */
  get spent(): boolean {
    return this.reported;
  }

  /**
   * Asks to commit: undefined while the slice lasts (the commit is counted), else a promise that
   * resolves when the next slice begins (the commit is counted in it). `cost` counts other work
   * as that many commits (default 1): admitted when what is left of the slice holds it, or when
   * the slice has counted nothing yet (a cost above a whole slice then has it alone).
   */
  admit(cost = 1): Promise<void> | undefined {
    if (
      !this.reported &&
      (this.commits === 0 || this.commits + cost <= this.slice.commits) &&
      this.commits < this.slice.commits &&
      this.now() - this.began < this.slice.ms
    ) {
      this.commits += cost;
      return undefined;
    }
    const next = new Promise<void>((resolve) => this.waiting.push({ cost, resolve }));
    if (!this.reported) {
      this.reported = true;
      this.options.onSpent?.();
    }
    return next;
  }

  /**
   * Begins a new slice: the work waiting goes on, in order, as far as the slice holds it (the
   * first always, whatever its cost), counted in it. Other work (a cost above one) stays in line
   * behind other work that did not fit; a commit that fits goes on. What does not go waits for
   * the slice after, which is asked for, first in line. Each run has a commit waiting at most, so
   * a slice that let every waiting commit through would grow with the runs (statewalker-fsm#520).
   */
  begin(): void {
    this.commits = 0;
    this.began = this.now();
    this.reported = false;
    const going: Array<() => void> = [];
    const staying: typeof this.waiting = [];
    for (const waiter of this.waiting.splice(0)) {
      const fits = this.commits === 0 || this.commits + waiter.cost <= this.slice.commits;
      if (!fits || (waiter.cost > 1 && staying.length > 0)) {
        staying.push(waiter);
        continue;
      }
      this.commits += waiter.cost;
      going.push(waiter.resolve);
    }
    this.waiting = staying;
    if (staying.length > 0) {
      this.reported = true;
      // After the caller's own handling of the event that began the slice (an object's alarm
      // fires its clock next, which would forget a wake-up asked for now).
      queueMicrotask(() => this.options.onSpent?.());
    }
    for (const resolve of going) resolve();
  }
}
