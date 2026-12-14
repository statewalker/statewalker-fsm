// How a cost grows with a size, from a sweep's points (statewalker-root#771): the exponent k of
// cost ∝ size^k between each pair of neighbouring sizes. Linear is k ≈ 1; a step above
// `LINEAR_EXPONENT` is where the cost bends.

/** The largest exponent still called linear: room for the noise of measured times. */
export const LINEAR_EXPONENT = 1.25;

/** One measured point; `cost` undefined when the point failed. */
export type GrowthPoint = { size: number; cost: number | undefined };

export type GrowthStep = { from: number; to: number; exponent: number };

export type Growth = {
  /** `superlinear` when any step's exponent is above `LINEAR_EXPONENT`. */
  verdict: "linear" | "superlinear" | "unknown";
  steps: GrowthStep[];
  /** The first size reached by a superlinear step. */
  bendsAt?: number;
};

const round = (n: number) => Math.round(n * 100) / 100;

export function growth(points: GrowthPoint[]): Growth {
  const valid = points
    .filter((p): p is { size: number; cost: number } => p.cost !== undefined && p.cost > 0)
    .sort((a, b) => a.size - b.size);
  const steps: GrowthStep[] = [];
  for (let i = 1; i < valid.length; i++) {
    const [a, b] = [valid[i - 1], valid[i]];
    if (b.size === a.size) continue;
    steps.push({
      from: a.size,
      to: b.size,
      exponent: round(Math.log(b.cost / a.cost) / Math.log(b.size / a.size)),
    });
  }
  if (!steps.length) return { verdict: "unknown", steps };
  const bend = steps.find((s) => s.exponent > LINEAR_EXPONENT);
  return bend ? { verdict: "superlinear", steps, bendsAt: bend.to } : { verdict: "linear", steps };
}

/** The sum of a few counts of a run's work (scale-work.ts). */
type WorkCounts = {
  writes: number;
  appends: number;
  reads: number;
  lists: number;
  exists: number;
  removes: number;
  bytesWritten: number;
  bytesAppended: number;
  bytesRead: number;
  handlerCalls: number;
  triggerEvaluations: number;
};

/** The costs a sweep follows in a run's work, by name: each must grow no faster than linearly. */
export const sweepWork: Record<string, (work: WorkCounts) => number> = {
  "store calls": (w) => w.writes + w.appends + w.reads + w.lists + w.exists + w.removes,
  "bytes stored": (w) => w.bytesWritten + w.bytesAppended,
  "bytes read": (w) => w.bytesRead,
  "process code calls": (w) => w.handlerCalls + w.triggerEvaluations,
};
