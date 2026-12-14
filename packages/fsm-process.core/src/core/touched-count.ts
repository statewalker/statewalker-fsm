// A count of the items for which a predicate holds, kept as they change (statewalker-fsm#271):
// whether any does is read in constant time, after the items touched since the last read are
// looked at again. The engine asks it on every data change and commit whether a run waits for an
// answer; a scan of the whole run there made cancelling a run quadratic in its instances.

/** The items for which `holds` is true, as of the last read: touch an item whenever it may change. */
export class TouchedCount<T> {
  private readonly holding = new Set<T>();
  private readonly touched = new Set<T>();

  constructor(private readonly holds: (item: T) => boolean) {}

  /** `item` may have changed: it is looked at again on the next read. */
  touch(item: T): void {
    this.touched.add(item);
  }

  /** Whether `holds` is true for any item. */
  any(): boolean {
    for (const item of this.touched) {
      if (this.holds(item)) this.holding.add(item);
      else this.holding.delete(item);
    }
    this.touched.clear();
    return this.holding.size > 0;
  }
}
