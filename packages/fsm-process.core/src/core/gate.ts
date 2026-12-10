// The gate: the single point where a proposal is held, stepped, forced and committed. Commits are
// strictly serialized across the run: each one settles (the instance rests on a leaf, the history
// is written) before the next starts.
import type { Actor } from "./ports.ts";
import type { Timer } from "./timers.ts";

/** A proposal waiting at the gate. `visit` ties it to the visit that proposed it. */
export type PendingProposal = {
  event: string;
  facts?: Record<string, unknown>;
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
export type HeldProposal = { instance: string; event: string; facts?: Record<string, unknown> };

export class Gate {
  private heldQueue: Array<{ target: GateTarget; proposal: PendingProposal }> = [];
  private holding = false;
  private chain: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly options: {
      onDropped?(instance: string, proposal: PendingProposal): void;
      onError?(error: unknown): void;
    } = {},
  ) {}

  /** True while proposals wait instead of committing. */
  get isHeld(): boolean {
    return this.holding;
  }

  /** The proposals waiting, oldest first (stale ones are dropped as they are found). */
  get held(): HeldProposal[] {
    this.dropStale();
    return this.heldQueue.map(({ target, proposal }) => ({
      instance: target.id,
      event: proposal.event,
      ...(proposal.facts ? { facts: proposal.facts } : {}),
    }));
  }

  /** Offers a proposal: committed in turn, or held while the gate holds. */
  propose(target: GateTarget, proposal: PendingProposal): void {
    if (!target.isLive(proposal)) this.drop(target, proposal);
    else if (this.holding) this.heldQueue.push({ target, proposal });
    else void this.enqueue(target, proposal);
  }

  /** From now on, proposals wait at the gate. */
  hold(): void {
    this.holding = true;
  }

  /** Commits the held proposals in order and lets new ones through. */
  release(): void {
    this.holding = false;
    for (const { target, proposal } of this.heldQueue.splice(0))
      void this.enqueue(target, proposal);
  }

  /** Commits the oldest live held proposal; resolves false when there was none. */
  async step(): Promise<boolean> {
    while (this.heldQueue.length) {
      const { target, proposal } = this.heldQueue.shift() as (typeof this.heldQueue)[number];
      if (await this.enqueue(target, proposal)) return true;
    }
    return false;
  }

  /** Commits an event no trigger proposed, recorded with its actor; held or not. */
  force(target: GateTarget, event: string, actor: Actor, facts?: Record<string, unknown>) {
    return this.enqueue(target, { event, ...(facts ? { facts } : {}), source: "forced", actor });
  }

  /** Runs `task` between commits: after the commits queued before it, before the next ones. */
  run<T>(task: () => Promise<T>): Promise<T> {
    const next = this.chain.then(task);
    this.chain = next.catch((error) => this.options.onError?.(error));
    return next;
  }

  private dropStale() {
    this.heldQueue = this.heldQueue.filter(({ target, proposal }) => {
      if (target.isLive(proposal)) return true;
      this.drop(target, proposal);
      return false;
    });
  }

  private drop(target: GateTarget, proposal: PendingProposal) {
    this.options.onDropped?.(target.id, proposal);
  }

  private enqueue(target: GateTarget, proposal: PendingProposal): Promise<boolean> {
    const next = this.chain.then(async () => {
      const committed = await target.commit(proposal);
      if (!committed) this.drop(target, proposal);
      return committed;
    });
    this.chain = next.catch((error) => this.options.onError?.(error));
    return next;
  }
}
