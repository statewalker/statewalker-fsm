// The gate: the single point where a proposal is held, stepped, forced and committed. Commits are
// strictly serialized across the run: each one settles (the instance rests on a leaf, the history
// is written) before the next starts.
import type { Actor } from "./ports.ts";
import type { Timer } from "./timers.ts";

/** A proposal waiting at the gate. `visit` ties it to the visit that proposed it. */
export type PendingProposal = {
  event: string;
  facts?: Record<string, unknown>;
  /** Variables the commit sets, before its transition (a trigger's `Proposal.assign`). */
  assign?: Record<string, unknown>;
  /** A subscription's cursor once this proposal is delivered. */
  seen?: unknown;
  source: "trigger" | "check" | "forced" | "timer";
  actor?: Actor;
  visit?: unknown;
  /** The timer whose firing this is. */
  timer?: Timer;
  /** When the timer fired (the clock's time). */
  firedAt?: number;
};

/** What the gate commits to: an instance. */
export type GateTarget = {
  readonly id: string;
  isLive(proposal: PendingProposal): boolean;
  commit(proposal: PendingProposal): Promise<boolean>;
};

/** A held proposal, as a debugger sees it. */
export type HeldProposal = {
  /** Unique in the run, increasing in the order the proposals were made. */
  id: number;
  instance: string;
  event: string;
  facts?: Record<string, unknown>;
  source: PendingProposal["source"];
  /** The id of the timer whose firing it is. */
  timer?: string;
};

/**
 * Decides, just before a proposal commits, whether it waits instead (true): a debugger's
 * breakpoints and steps. It sees proposals only while the gate does not hold.
 */
export type GateInterceptor = (instance: string, proposal: PendingProposal) => boolean;

type Item = { id: number; target: GateTarget; proposal: PendingProposal };

export class Gate {
  private heldQueue: Item[] = [];
  private holding = false;
  private chain: Promise<unknown> = Promise.resolve();
  private seq = 0;
  private interceptor: GateInterceptor | undefined;
  private readonly heldListeners = new Set<() => void>();

  constructor(
    private readonly options: {
      onDropped?(instance: string, proposal: PendingProposal): void;
      onError?(error: unknown): void;
      /**
       * Asked before each commit: a promise makes the commit wait for it (the engine's pacer,
       * statewalker-fsm#226: its slice is spent until the host begins the next one).
       */
      pace?(): Promise<void> | undefined;
    } = {},
  ) {}

  /** The commits queued or under way (not the held proposals). */
  private inFlight = 0;

  /** True while a commit is queued or under way: a run with one is not waiting. */
  get isBusy(): boolean {
    return this.inFlight > 0;
  }

  /** True while proposals wait instead of committing. */
  get isHeld(): boolean {
    return this.holding;
  }

  /** The proposals waiting, oldest first (stale ones are dropped as they are found). */
  get held(): HeldProposal[] {
    this.dropStale();
    return this.heldQueue.map(({ id, target, proposal }) => ({
      id,
      instance: target.id,
      event: proposal.event,
      ...(proposal.facts ? { facts: proposal.facts } : {}),
      source: proposal.source,
      ...(proposal.timer ? { timer: proposal.timer.id } : {}),
    }));
  }

  /** Called whenever a proposal starts or stops waiting; returns an unsubscribe. */
  onHeld(listener: () => void): () => void {
    this.heldListeners.add(listener);
    return () => this.heldListeners.delete(listener);
  }

  /** Sets (or clears) the interceptor: one at a time, the debugger's Run control. */
  intercept(interceptor: GateInterceptor | undefined): void {
    this.interceptor = interceptor;
  }

  /** Offers a proposal: committed in turn, or held while the gate holds. */
  propose(target: GateTarget, proposal: PendingProposal): void {
    const item = { id: ++this.seq, target, proposal };
    if (!target.isLive(proposal)) this.drop(target, proposal);
    else if (this.holding) this.hold1(item);
    else void this.enqueue(item, false);
  }

  /** From now on, proposals wait at the gate (those queued but not committed yet too). */
  hold(): void {
    this.holding = true;
  }

  /** Commits the held proposals in order and lets new ones through. */
  release(): void {
    this.holding = false;
    const items = this.heldQueue.splice(0);
    if (items.length) this.changed();
    for (const item of items) void this.enqueue(item, false);
  }

  /**
   * Commits the oldest live held proposal (the oldest that `which` accepts, when given); resolves
   * false when there was none.
   */
  async step(which?: (held: HeldProposal) => boolean): Promise<boolean> {
    for (;;) {
      const views = this.held;
      const index = views.findIndex((view) => !which || which(view));
      if (index < 0) return false;
      const [item] = this.heldQueue.splice(index, 1);
      this.changed();
      if (await this.enqueue(item, true)) return true;
    }
  }

  /** Commits an event no trigger proposed, recorded with its actor; held or not. */
  force(target: GateTarget, event: string, actor: Actor, facts?: Record<string, unknown>) {
    return this.commitNow(target, {
      event,
      ...(facts ? { facts } : {}),
      source: "forced",
      actor,
    });
  }

  /** Commits a proposal in turn, whether the gate holds or not (a debugger's change). */
  commitNow(target: GateTarget, proposal: PendingProposal): Promise<boolean> {
    return this.enqueue({ id: ++this.seq, target, proposal }, true);
  }

  /** Runs `task` between commits: after the commits queued before it, before the next ones. */
  run<T>(task: () => Promise<T>): Promise<T> {
    const next = this.chain.then(task);
    this.chain = next.catch((error) => this.options.onError?.(error));
    return next;
  }

  private changed() {
    for (const listener of [...this.heldListeners]) {
      try {
        listener();
      } catch {
        // A listener never stops the gate.
      }
    }
  }

  /** Puts an item among the held ones, in proposal order. */
  private hold1(item: Item) {
    const at = this.heldQueue.findIndex((h) => h.id > item.id);
    if (at < 0) this.heldQueue.push(item);
    else this.heldQueue.splice(at, 0, item);
    this.changed();
  }

  private dropStale() {
    const before = this.heldQueue.length;
    this.heldQueue = this.heldQueue.filter(({ target, proposal }) => {
      if (target.isLive(proposal)) return true;
      this.drop(target, proposal);
      return false;
    });
    if (this.heldQueue.length !== before) this.changed();
  }

  private drop(target: GateTarget, proposal: PendingProposal) {
    this.options.onDropped?.(target.id, proposal);
  }

  /**
   * Queues a commit. Unless `now`, it waits instead when, its turn come, the gate holds or the
   * interceptor says so: a pause stops even the proposals queued before it.
   */
  private enqueue(item: Item, now: boolean): Promise<boolean> {
    const { target, proposal } = item;
    this.inFlight++;
    const next = this.chain.then(async () => {
      const paced = this.options.pace?.();
      if (paced) await paced;
      if (!now && target.isLive(proposal)) {
        if (this.holding || this.interceptor?.(target.id, proposal)) {
          this.hold1(item);
          return false;
        }
      }
      const committed = await target.commit(proposal);
      if (!committed) this.drop(target, proposal);
      return committed;
    });
    const done = next.finally(() => {
      this.inFlight--;
    });
    this.chain = done.catch((error) => this.options.onError?.(error));
    return done;
  }
}
