// The summary of a state's children by status (statewalker-fsm#280): what `children:<state>`
// reads in a trigger, the one definition of its shape. The engine keeps it as its children change
// (one count per change), so a join over thousands of children reads one value per evaluation,
// not every child: `d.get("children:Spread").completed === d.get("var:width")`.
//
// It counts the children of the instance's latest visit of the state: a loop back into the state
// starts afresh, and a child of an earlier visit (cancelled with it, ending late) no longer counts.

/** A child's status as the summary counts it: waiting its turn, running, or how it ended. */
export type ChildStatus =
  | "waiting"
  | "running"
  | "completed"
  | "failed"
  | "cancelled"
  | "terminated";

/** The children of a state's latest visit, by status; `total` is all of them. */
export type ChildrenSummary = Readonly<{ total: number } & Record<ChildStatus, number>>;

/** The summary of a state without children. */
export function emptySummary(): ChildrenSummary {
  return Object.freeze({
    total: 0,
    waiting: 0,
    running: 0,
    completed: 0,
    failed: 0,
    cancelled: 0,
    terminated: 0,
  });
}

/** Where a child was spawned: its parent instance, the state and its visit. */
export type SpawnedBy = { instance: string; state: string; visit: number };

type Counted = { visit: number; summary: ChildrenSummary; statuses: Map<string, ChildStatus> };

/** The summaries of every instance's states, kept by counting each child's changes. */
export class ChildrenSummaries {
  private readonly byState = new Map<string, Counted>();

  /**
   * The summary `children:<state>` reads in `instance`, for its visit `visit` of the state (its
   * latest): frozen, a new object after each change; empty until that visit spawns a child.
   */
  of(instance: string, state: string, visit: number): ChildrenSummary {
    const counted = this.byState.get(stateKey(instance, state));
    return counted && counted.visit === visit ? counted.summary : emptySummary();
  }

  /** Counts `child` (spawned by `by`) at `status`: a new child, or one whose status changed. */
  count(child: string, by: SpawnedBy, status: ChildStatus): void {
    const key = stateKey(by.instance, by.state);
    let counted = this.byState.get(key);
    if (!counted || counted.visit < by.visit) {
      counted = { visit: by.visit, summary: emptySummary(), statuses: new Map() };
      this.byState.set(key, counted);
    }
    if (by.visit < counted.visit) return;
    const before = counted.statuses.get(child);
    if (before === status) return;
    counted.statuses.set(child, status);
    const next = { ...counted.summary };
    if (before === undefined) next.total++;
    else next[before]--;
    next[status]++;
    counted.summary = Object.freeze(next);
  }
}

const stateKey = (instance: string, state: string) => `${instance}\u0000${state}`;
