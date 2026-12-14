// The earliest of many times, kept as they change one at a time (statewalker-fsm#224): the
// engine's alarm over the timers of every live instance of every run. A change recomputes only
// the keys marked changed; all of them are scanned again only when the earliest moves later.

export class Earliest<K> {
  private readonly times = new Map<K, number>();
  private readonly dirty = new Set<K>();
  private earliest: number | undefined;
  /** The earliest may have moved later: scan every time on the next read. */
  private stale = false;

  /** Sets the time of `key` (undefined: it has none). */
  set(key: K, time: number | undefined): void {
    const before = this.times.get(key);
    if (time === undefined) this.times.delete(key);
    else this.times.set(key, time);
    if (before !== undefined && before === this.earliest && (time === undefined || time > before)) {
      this.stale = true;
    } else if (
      !this.stale &&
      time !== undefined &&
      (this.earliest === undefined || time < this.earliest)
    ) {
      this.earliest = time;
    }
  }

  /** Forgets `key`. */
  delete(key: K): void {
    this.dirty.delete(key);
    this.set(key, undefined);
  }

  /** Marks `key` changed: its time is recomputed on the next read that knows how. */
  changed(key: K): void {
    this.dirty.add(key);
  }

  /** The earliest time; the keys marked changed are recomputed first with `of`. */
  at(of?: (key: K) => number | undefined): number | undefined {
    if (of && this.dirty.size) {
      const keys = [...this.dirty];
      this.dirty.clear();
      for (const key of keys) this.set(key, of(key));
    }
    if (this.stale) {
      this.stale = false;
      this.earliest = undefined;
      for (const time of this.times.values()) {
        if (this.earliest === undefined || time < this.earliest) this.earliest = time;
      }
    }
    return this.earliest;
  }
}
