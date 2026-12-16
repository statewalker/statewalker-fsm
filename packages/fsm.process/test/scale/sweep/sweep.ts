// The scale sweeps (statewalker-root#771, #772, #773): `pnpm scale:sweep [dimension|group…]
// [options]`. Runs the harness's scenario (src/conformance/scale-harness.ts) at each point of each
// dimension's sweep (`RUNTIME_SCALE_SWEEPS`, core/budgets.ts), or, on Node, a group of operations
// on it at each point of the group's sweep (`SCALE_OPERATION_SWEEPS`; scale-operations.ts), one
// process per point (`POINT_HOSTS`): its memory and CPU are its own, and a point that runs out of
// memory or time, or completes over its runtime's limits (`RUNTIME_LIMITS`), is reported while the
// sweep goes on. A sweep stops at its first failure: the larger points
// would fail too. Prints the tables per dimension or group (scale-report.ts) and writes them,
// with every point's measures, to the output folder. Without names, every dimension; with
// --operations, every group of operations.
//
// Options: --runtime=node|browser|workerd (default node; `pnpm scale:sweep:browser` and
// `pnpm scale:sweep:workerd` name it), --object=engine|run (workerd: one of its Durable Objects;
// both by default), --ci (the CI sizes, `CI_SCALE_SWEEPS` and `CI_SCALE_OPERATION_SWEEPS`, a quick check
// of the command itself),
// --timeout=<s> and --heap=<MiB> per point (default `SWEEP_POINT_LIMITS`, core/budgets.ts),
// --out=<dir> (default tmp/scale-sweep/<runtime>).
import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  decodePointResult,
  encodePointArgs,
  operationsReport,
  overLimits,
  type PointFailure,
  type SweepPoint,
  sweepReport,
} from "../../../src/conformance/index.ts";
import {
  BASE_SHAPE,
  CI_SCALE_OPERATION_SWEEPS,
  CI_SCALE_SWEEPS,
  RUNTIME_LIMITS,
  RUNTIME_SCALE_SWEEPS,
  SCALE_OPERATION_SWEEPS,
  type ScaleOperation,
  type ScaleOperationSweep,
  type ScaleRuntime,
  type ScaleShape,
  type ScaleSweep,
  SWEEP_POINT_LIMITS,
  sizeOf,
} from "../../../src/core/index.ts";

const args = process.argv.slice(2);
const option = (name: string) =>
  args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const ci = args.includes("--ci");
const runtime = (option("runtime") ?? "node") as ScaleRuntime;
if (!(runtime in RUNTIME_SCALE_SWEEPS)) {
  throw new Error(`no such runtime: ${runtime} (${Object.keys(RUNTIME_SCALE_SWEEPS)})`);
}
const sweeps: Record<string, ScaleSweep> = ci ? CI_SCALE_SWEEPS : RUNTIME_SCALE_SWEEPS[runtime];
// The operations run on Node's point host only.
const groups: Record<string, ScaleOperationSweep> =
  runtime !== "node" ? {} : ci ? CI_SCALE_OPERATION_SWEEPS : SCALE_OPERATION_SWEEPS;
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
const out = option("out") ?? `tmp/scale-sweep/${runtime}`;
const here = fileURLToPath(new URL(".", import.meta.url));

/** A host of a runtime's points: the script that runs one, in a process of its own. */
type PointHost = {
  name: string;
  script: string;
  /** Which of the runtime's hosts it is, passed to the script (`PointArgs.host`). */
  host?: string;
  /** Dimensions it does not sweep. */
  skip?: string[];
};

/** Each runtime's hosts; workerd's are its two Durable Objects (point-workerd.ts). */
const POINT_HOSTS: Record<ScaleRuntime, PointHost[]> = {
  node: [{ name: "node", script: "point.ts" }],
  browser: [{ name: "browser", script: "point-browser.ts" }],
  workerd: [
    { name: "EngineObject", script: "point-workerd.ts", host: "engine" },
    // A run object holds one run: the runs dimension is the engine object's.
    { name: "RunObject", script: "point-workerd.ts", host: "run", skip: ["runs"] },
  ],
};
const only = option("object");
const hosts = POINT_HOSTS[runtime].filter((h) => !only || h.name === only || h.host === only);
const limits = RUNTIME_LIMITS[runtime];

/** Runs one point in its own process (its operations on it, when given): its result, or why it gave none. */
function runPoint(
  host: PointHost,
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
        join(here, host.script),
        ...encodePointArgs({
          shape,
          ...(operations ? { operations } : {}),
          ...(host.host ? { host: host.host } : {}),
        }),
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
      if (result && "measures" in result) {
        // Completed: workable only within its runtime's limits.
        const over = overLimits(result.measures, limits);
        return resolve({ driverMs, measures: result.measures, ...(over ? { failure: over } : {}) });
      }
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
for (const host of hosts) {
  for (const dimension of dimensions) {
    if (host.skip?.includes(dimension)) continue;
    const group = groups[dimension];
    const sweep = group ?? sweeps[dimension];
    const name = hosts.length > 1 ? `${host.name}: ${dimension}` : dimension;
    const file = hosts.length > 1 ? `${host.name}-${dimension}` : dimension;
    const points: SweepPoint[] = [];
    for (const given of sweep.points) {
      const shape = { ...BASE_SHAPE, ...given };
      const size = sizeOf(shape, sweep.sizeOf);
      process.stderr.write(`${name} ${size}: ${JSON.stringify(given)} … `);
      const point: SweepPoint = {
        dimension,
        size,
        shape,
        ...(await runPoint(host, shape, group?.operations)),
      };
      points.push(point);
      const done = point.measures || point.operations;
      process.stderr.write(
        done
          ? `${(point.driverMs / 1000).toFixed(1)} s${point.failure ? `, ${point.failure.message}` : ""}\n`
          : `${point.failure?.kind}: ${point.failure?.message}\n`,
      );
      await writeFile(join(out, `${file}.json`), `${JSON.stringify(points, null, 2)}\n`);
      if (!done || point.failure) break;
    }
    const report = group ? operationsReport(name, group, points) : sweepReport(name, sweep, points);
    reports.push(report.markdown);
    process.stdout.write(`${report.markdown}\n`);
    await writeFile(join(out, `${file}.md`), report.markdown);
  }
}
await writeFile(join(out, "report.md"), reports.join("\n"));
