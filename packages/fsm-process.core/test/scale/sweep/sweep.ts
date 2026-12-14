// The scale sweeps (statewalker-root#771, #772): `pnpm scale:sweep [dimension|group…] [options]`.
// Runs the harness's scenario (src/conformance/scale-harness.ts) at each point of each
// dimension's sweep (`SCALE_SWEEPS`, core/budgets.ts), or a group of operations on it at each
// point of the group's sweep (`SCALE_OPERATION_SWEEPS`; scale-operations.ts), one process per
// point (point.ts): its memory and CPU are its own, and a point that runs out of memory or time
// is reported while the sweep goes on. A sweep stops at its first failure: the larger points
// would fail too. Prints the tables per dimension or group (scale-report.ts) and writes them,
// with every point's measures, to the output folder. Without names, every dimension; with
// --operations, every group of operations.
//
// Options: --ci (the CI sizes, `CI_SCALE_SWEEPS` and `CI_SCALE_OPERATION_SWEEPS`, a quick check
// of the command itself),
// --timeout=<s> and --heap=<MiB> per point (default `SWEEP_POINT_LIMITS`, core/budgets.ts),
// --out=<dir> (default tmp/scale-sweep).
import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  decodePointResult,
  encodePointArgs,
  operationsReport,
  type PointFailure,
  type SweepPoint,
  sweepReport,
} from "../../../src/conformance/index.ts";
import {
  BASE_SHAPE,
  CI_SCALE_OPERATION_SWEEPS,
  CI_SCALE_SWEEPS,
  SCALE_OPERATION_SWEEPS,
  SCALE_SWEEPS,
  type ScaleOperation,
  type ScaleOperationSweep,
  type ScaleShape,
  type ScaleSweep,
  SWEEP_POINT_LIMITS,
  sizeOf,
} from "../../../src/core/index.ts";

const args = process.argv.slice(2);
const option = (name: string) =>
  args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const ci = args.includes("--ci");
const sweeps: Record<string, ScaleSweep> = ci ? CI_SCALE_SWEEPS : SCALE_SWEEPS;
const groups: Record<string, ScaleOperationSweep> = ci
  ? CI_SCALE_OPERATION_SWEEPS
  : SCALE_OPERATION_SWEEPS;
const named = args.filter((a) => !a.startsWith("--"));
for (const name of named) {
  if (!(name in sweeps) && !(name in groups)) {
    throw new Error(
      `no such dimension or group: ${name} (${[...Object.keys(sweeps), ...Object.keys(groups)]})`,
    );
  }
}
const dimensions = named.length
  ? named
  : args.includes("--operations")
    ? Object.keys(groups)
    : Object.keys(sweeps);
const timeoutMs = Number(option("timeout") ?? SWEEP_POINT_LIMITS.timeoutS) * 1_000;
const heapMiB = Number(option("heap") ?? SWEEP_POINT_LIMITS.heapMiB);
const out = option("out") ?? "tmp/scale-sweep";
const here = fileURLToPath(new URL(".", import.meta.url));

/** Runs one point in its own process (its operations on it, when given): its result, or why it gave none. */
function runPoint(
  shape: ScaleShape,
  operations?: readonly ScaleOperation[],
): Promise<{ driverMs: number } & Partial<SweepPoint>> {
  const begin = performance.now();
  return new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      [
        "--experimental-transform-types",
        "--no-warnings",
        `--max-old-space-size=${heapMiB}`,
        "--import",
        join(here, "source-hook.mjs"),
        join(here, "point.ts"),
        ...encodePointArgs({ shape, ...(operations ? { operations } : {}) }),
      ],
      { stdio: ["ignore", "pipe", "pipe"], timeout: timeoutMs, killSignal: "SIGKILL" },
    );
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d) => {
      stdout += d;
    });
    child.stderr.on("data", (d) => {
      stderr = (stderr + d).slice(-4_000);
    });
    child.on("close", (code, signal) => {
      const driverMs = performance.now() - begin;
      const result = decodePointResult(stdout);
      if (result && "measures" in result) return resolve({ driverMs, measures: result.measures });
      if (result && "operations" in result) {
        return resolve({ driverMs, operations: result.operations });
      }
      if (result) return resolve({ driverMs, failure: result.failure });
      const tail = stderr.trim().split("\n").slice(-2).join(" | ").slice(0, 300);
      const failure: PointFailure = /heap out of memory/.test(stderr)
        ? { kind: "oom", message: `heap of ${heapMiB} MiB` }
        : signal === "SIGKILL" && driverMs >= timeoutMs * 0.99
          ? { kind: "timeout", message: `killed after ${timeoutMs / 1000} s` }
          : { kind: "crash", message: `exit ${code ?? signal}: ${tail}` };
      resolve({ driverMs, failure });
    });
  });
}

await mkdir(out, { recursive: true });
const reports: string[] = [];
for (const dimension of dimensions) {
  const group = groups[dimension];
  const sweep = group ?? sweeps[dimension];
  const points: SweepPoint[] = [];
  for (const given of sweep.points) {
    const shape = { ...BASE_SHAPE, ...given };
    const size = sizeOf(shape, sweep.sizeOf);
    process.stderr.write(`${dimension} ${size}: ${JSON.stringify(given)} … `);
    const point: SweepPoint = {
      dimension,
      size,
      shape,
      ...(await runPoint(shape, group?.operations)),
    };
    points.push(point);
    process.stderr.write(
      point.measures || point.operations
        ? `${(point.driverMs / 1000).toFixed(1)} s\n`
        : `${point.failure?.kind}: ${point.failure?.message}\n`,
    );
    await writeFile(join(out, `${dimension}.json`), `${JSON.stringify(points, null, 2)}\n`);
    if (!point.measures && !point.operations) break;
  }
  const report = group
    ? operationsReport(dimension, group, points)
    : sweepReport(dimension, sweep, points);
  reports.push(report.markdown);
  process.stdout.write(`${report.markdown}\n`);
  await writeFile(join(out, `${dimension}.md`), report.markdown);
}
await writeFile(join(out, "report.md"), reports.join("\n"));
