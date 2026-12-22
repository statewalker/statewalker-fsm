// The sweep's report (statewalker-root#771, #772, #773). One module for the shapes the sweep
// command reads and writes: the arguments of a point's process (`encodePointArgs`,
// `decodePointArgs`), the line it prints with what it measured (`encodePointResult`,
// `decodePointResult`), whether a point is workable on its runtime (`overLimits`), and the
// tables posted on the ticket: per dimension (`sweepReport`) and per group of operations
// (`operationsReport`).
import type {
  RuntimeLimits,
  ScaleOperation,
  ScaleOperationSweep,
  ScaleShape,
  ScaleSweep,
} from "../core/index.ts";
import { type Growth, growth, sweepWork } from "./scale-growth.ts";
import type { ShapeMeasures } from "./scale-harness.ts";
import type { OperationMeasure, OperationsMeasures } from "./scale-operations.ts";

/** Why a point gave no measures. */
export type PointFailure = {
  /** `error`: the scenario threw (a failed check, a limit); `oom`: the heap ran out; `timeout`:
   * killed at the sweep's limit; `crash`: the process died otherwise; `limit`: it completed, over
   * a limit its runtime enforces in production but not where it was measured (`RuntimeLimits`). */
  kind: "error" | "oom" | "timeout" | "crash" | "limit";
  message: string;
};

/** What a point's process reports: its measures (a dimension's, or its operations'), or why it has none. */
export type PointResult =
  | { measures: ShapeMeasures }
  | { operations: OperationsMeasures }
  | { failure: PointFailure };

/** One point of a sweep, as the sweep command collected it. */
export type SweepPoint = {
  dimension: string;
  size: number;
  shape: ScaleShape;
  /** The point's process, start to exit, as the sweep command saw it (ms). */
  driverMs: number;
  measures?: ShapeMeasures;
  /** What a group of operations cost, for a point of an operation sweep. */
  operations?: OperationsMeasures;
  failure?: PointFailure;
};

/** What a point's process runs: a shape of the harness, and the operations on it when given. */
export type PointArgs = {
  shape: Partial<ScaleShape>;
  operations?: readonly ScaleOperation[];
  /** Which of its runtime's hosts runs the point, where it has several (workerd: `engine`, `run`). */
  host?: string;
};

/** The arguments the sweep command passes a point's process: one JSON argument. */
export const encodePointArgs = (args: PointArgs): string[] => [JSON.stringify(args)];

/** The point's arguments from its process's arguments (after the script). */
export function decodePointArgs(args: readonly string[]): PointArgs {
  const decoded = JSON.parse(args[0] ?? "{}") as Partial<PointArgs>;
  return { ...decoded, shape: decoded.shape ?? {} };
}

const MARK = "SCALE-POINT ";

/** The line a point's process prints, last, with its result. */
export const encodePointResult = (result: PointResult): string =>
  `${MARK}${JSON.stringify(result)}`;

/** The result in a point's output, or undefined when it printed none (it died first). */
export function decodePointResult(output: string): PointResult | undefined {
  const line = output
    .split("\n")
    .reverse()
    .find((l) => l.startsWith(MARK));
  return line ? (JSON.parse(line.slice(MARK.length)) as PointResult) : undefined;
}

/** Why a point that completed is not workable on its runtime: a limit it went over, if any. */
export function overLimits(
  measures: ShapeMeasures,
  limits: RuntimeLimits,
): PointFailure | undefined {
  const { cpuMs, peakBytes, events, eventCpuMs } = measures;
  // A run spread over events is judged by its largest event; otherwise its CPU is one event's.
  if (limits.cpuMs !== undefined && eventCpuMs !== undefined) {
    if (eventCpuMs > limits.cpuMs) {
      return {
        kind: "limit",
        message: `CPU ${s(eventCpuMs)} s in one of its ${events ?? "?"} events over the limit of ${s(limits.cpuMs)} s`,
      };
    }
  } else if (limits.cpuMs !== undefined && cpuMs !== undefined && cpuMs > limits.cpuMs) {
    return { kind: "limit", message: `CPU ${s(cpuMs)} s over the limit of ${s(limits.cpuMs)} s` };
  }
  if (
    limits.memoryBytes !== undefined &&
    peakBytes !== undefined &&
    peakBytes > limits.memoryBytes
  ) {
    return {
      kind: "limit",
      message: `peak memory ${mb(peakBytes)} MB over the limit of ${mb(limits.memoryBytes)} MB`,
    };
  }
  return undefined;
}

/** A dimension's table and what it says. */
export type SweepReport = {
  markdown: string;
  /** How each cost grows with the size: CPU, peak memory, and the work counts. */
  growth: Record<string, Growth>;
  firstFailure?: SweepPoint;
  /** Whether a point at or below the target failed. */
  belowTarget: boolean;
};

const n = (value: number) => Math.round(value).toLocaleString("en-US");
const s = (ms: number | undefined) => (ms === undefined ? "–" : (ms / 1000).toFixed(1));
const mb = (bytes: number | undefined) =>
  bytes === undefined ? "–" : (bytes / (1024 * 1024)).toFixed(0);

const FAILURE = {
  limit: "over its limit",
  error: "fails",
  oom: "out of memory",
  timeout: "timed out",
  crash: "crashed",
} as const;

function describe(g: Growth): string {
  if (g.verdict === "unknown") return "too few points";
  const steps = g.steps.map((st) => `${n(st.from)}→${n(st.to)}: ${st.exponent}`).join(", ");
  return g.verdict === "linear"
    ? `linear (exponents ${steps})`
    : `**grows faster than linearly from ${n(g.bendsAt ?? 0)}** (exponents ${steps})`;
}

/** The table of a dimension's points, and how its costs grow (`growth`, scale-growth.ts). */
export function sweepReport(
  dimension: string,
  sweep: ScaleSweep,
  points: SweepPoint[],
): SweepReport {
  const sorted = [...points].sort((a, b) => a.size - b.size);
  const rows = sorted.map((p) => {
    const m = p.measures;
    const size = `${n(p.size)}${sweep.target !== undefined && p.size === sweep.target ? " (target)" : ""}`;
    if (!m) {
      const f = p.failure;
      return `| ${size} | | | ${s(p.driverMs)} | | | | | | | | | | | | ${f ? `${FAILURE[f.kind]}: ${f.message}` : "no result"} |`;
    }
    const calls = sweepWork["store calls"](m.work);
    const stored = sweepWork["bytes stored"](m.work);
    const gc = m.cpuMs !== undefined && m.cpuMs > 1.5 * m.wallMs ? " (CPU > wall: GC)" : "";
    return `| ${size} | ${n(m.instances)} | ${n(m.entries)} | ${s(m.wallMs)} | ${s(m.cpuMs)} | ${m.events === undefined ? "–" : n(m.events)} | ${s(m.eventCpuMs)} | ${m.processCpu ? `${s(m.processCpu.cpuMs)} (${s(m.processCpu.v8CpuMs)})` : "–"} | ${s(m.processCpu?.eventCpuMs)} | ${mb(m.peakBytes)} | ${n(calls)} | ${mb(stored)} | ${n(m.reloadMs)} | ${n(m.firstPageMs)} | ${n(m.buildMs)} | ${p.failure ? `${FAILURE[p.failure.kind]}: ${p.failure.message}` : `ok${gc}`} |`;
  });
  const cost = (of: (m: ShapeMeasures) => number | undefined) =>
    growth(sorted.map((p) => ({ size: p.size, cost: p.measures ? of(p.measures) : undefined })));
  const grown: Record<string, Growth> = {
    cpu: cost((m) => m.cpuMs),
    wall: cost((m) => m.wallMs),
    "peak memory": cost((m) => m.peakBytes),
    ...Object.fromEntries(
      Object.entries(sweepWork).map(([name, of]) => [name, cost((m) => of(m.work))]),
    ),
  };
  // A point over its runtime's limits completed: its costs still tell how they grow.
  const firstFailure = sorted.find((p) => !p.measures || p.failure);
  const belowTarget =
    firstFailure !== undefined && sweep.target !== undefined && firstFailure.size <= sweep.target;
  const markdown = [
    `### ${dimension} (size: ${sweep.sizeOf}${sweep.target !== undefined ? `, target ${n(sweep.target)}` : ""})`,
    "",
    "| size | instances | entries | wall s | CPU s | events | event CPU s | process CPU s (V8) | process event CPU s | peak MB | store calls | MB stored | reload ms | 1st page ms | build ms | result |",
    "|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|",
    ...rows,
    "",
    ...Object.entries(grown).map(([name, g]) => `- ${name}: ${describe(g)}`),
    firstFailure
      ? `- fails first at ${n(firstFailure.size)}${belowTarget ? ", **below its target**" : ""}: ${firstFailure.failure ? `${FAILURE[firstFailure.failure.kind]}: ${firstFailure.failure.message}` : "no result"}`
      : "- no point failed",
    "",
  ].join("\n");
  return { markdown, growth: grown, ...(firstFailure ? { firstFailure } : {}), belowTarget };
}

/** A group's tables and what they say. */
export type OperationsReport = {
  markdown: string;
  /** How each operation's costs grow with the size, by operation: wall, CPU, the work counts. */
  growth: Record<string, Record<string, Growth>>;
  firstFailure?: SweepPoint;
  /** Whether a point at or below the target failed. */
  belowTarget: boolean;
};

const ms = (value: number | undefined) => (value === undefined ? "–" : n(value));
const detail = (name: string, value: number) => `${name} ${n(value)}`;

/** The tables of a group of operations, one per operation, and how each one's costs grow. */
export function operationsReport(
  group: string,
  sweep: ScaleOperationSweep,
  points: SweepPoint[],
): OperationsReport {
  const sorted = [...points].sort((a, b) => a.size - b.size);
  const firstFailure = sorted.find((p) => !p.operations);
  const belowTarget =
    firstFailure !== undefined && sweep.target !== undefined && firstFailure.size <= sweep.target;
  const sizeOf = (p: SweepPoint) =>
    `${n(p.size)}${sweep.target !== undefined && p.size === sweep.target ? " (target)" : ""}`;
  const grown: OperationsReport["growth"] = {};
  const sections: string[] = [];
  for (const operation of sweep.operations) {
    const of = (p: SweepPoint): OperationMeasure | undefined => p.operations?.operations[operation];
    const rows = sorted.map((p) => {
      const m = of(p);
      if (!m) {
        const f = p.failure;
        return `| ${sizeOf(p)} | | | | | | | ${f ? `${FAILURE[f.kind]}: ${f.message}` : "no result"} |`;
      }
      const details = Object.entries(m.details)
        .map(([name, value]) => detail(name, value))
        .join(", ");
      return `| ${sizeOf(p)} | ${ms(m.wallMs)} | ${ms(m.cpuMs)} | ${n(sweepWork["store calls"](m.work))} | ${mb(sweepWork["bytes read"](m.work))} | ${mb(sweepWork["bytes stored"](m.work))} | ${details} | ok |`;
    });
    const cost = (get: (m: OperationMeasure) => number | undefined) =>
      growth(
        sorted.map((p) => {
          const m = of(p);
          return { size: p.size, cost: m ? get(m) : undefined };
        }),
      );
    const g: Record<string, Growth> = {
      wall: cost((m) => m.wallMs),
      cpu: cost((m) => m.cpuMs),
      ...Object.fromEntries(
        Object.entries(sweepWork).map(([name, get]) => [name, cost((m) => get(m.work))]),
      ),
    };
    grown[operation] = g;
    sections.push(
      [
        `#### ${operation}`,
        "",
        "| size | wall ms | CPU ms | store calls | MB read | MB stored | details | result |",
        "|---|---|---|---|---|---|---|---|",
        ...rows,
        "",
        ...Object.entries(g).map(([name, growthOf]) => `- ${name}: ${describe(growthOf)}`),
        "",
      ].join("\n"),
    );
  }
  const prepared = sorted
    .filter((p) => p.operations)
    .map((p) => {
      const o = p.operations as OperationsMeasures;
      return `| ${sizeOf(p)} | ${n(o.instances)} | ${o.entries === undefined ? "–" : n(o.entries)} | ${s(o.prepareMs)} | ${mb(o.peakBytes)} | ${s(p.driverMs)} |`;
    });
  const markdown = [
    `### ${group}: ${sweep.operations.join(", ")} (size: ${sweep.sizeOf}${sweep.target !== undefined ? `, target ${n(sweep.target)}` : ""})`,
    "",
    "| size | instances | entries | prepare s | peak MB | point s |",
    "|---|---|---|---|---|---|",
    ...prepared,
    "",
    ...sections,
    firstFailure
      ? `- fails first at ${n(firstFailure.size)}${belowTarget ? ", **below its target**" : ""}: ${firstFailure.failure ? `${FAILURE[firstFailure.failure.kind]}: ${firstFailure.failure.message}` : "no result"}`
      : "- no point failed",
    "",
  ].join("\n");
  return { markdown, growth: grown, ...(firstFailure ? { firstFailure } : {}), belowTarget };
}
