// PROTOTYPE (statewalker-root#780): one scale point, main store vs the git-only store
// (FSM_GIT_ONLY=close|append), measuring what point.ts does plus the bytes the run store holds
// at the end (the whole folder, and its .git alone) and the disk work under the store.
// Usage: node … proto-point.ts '<shape json>'
import { execFileSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runScale, runShape } from "../../../src/conformance/index.ts";
import { diskWork, nodeBundler, nodeRunStore } from "../../../src/node/index.ts";

// '{"budget": <scale>}' runs the budget scenario (runScale) at that fraction of SCALE_BUDGETS.
const shape = JSON.parse(process.argv[2] ?? "{}");
const dir = await mkdtemp(join(tmpdir(), "fsm-proto-"));
const du = (args: string[]) => {
  try {
    return Number(execFileSync("du", ["-sb", ...args], { encoding: "utf8" }).split("\t")[0]);
  } catch {
    return -1;
  }
};
const count = (path: string, extra: string[] = []) => {
  try {
    return Number(
      execFileSync("sh", ["-c", `find ${path} -type f ${extra.join(" ")} | wc -l`], {
        encoding: "utf8",
      }).trim(),
    );
  } catch {
    return -1;
  }
};
const io = () => {
  try {
    const text = execFileSync("cat", [`/proc/${process.pid}/io`], { encoding: "utf8" });
    return Object.fromEntries(
      text
        .trim()
        .split("\n")
        .map((l) => [l.split(":")[0], Number(l.split(":")[1])]),
    ) as Record<string, number>;
  } catch {
    return {} as Record<string, number>;
  }
};
let out: Record<string, unknown>;
try {
  const host = {
    bundler: nodeBundler(),
    runStore: () => nodeRunStore(join(dir, "runs")),
    cpuTime: () => {
      const { user, system } = process.cpuUsage();
      return (user + system) / 1000;
    },
    memory: () => {
      const { heapUsed, external } = process.memoryUsage();
      return heapUsed + external;
    },
    archiveStore: () => ({ files: nodeRunStore(join(dir, "archive")).files }),
  };
  const before = { ...diskWork };
  const io0 = io();
  let peak = 0;
  const sampler = setInterval(() => {
    peak = Math.max(peak, host.memory());
  }, 25);
  const m =
    shape.budget !== undefined
      ? await runScale({ ...host, scale: shape.budget }).then((b) => ({
          shape: b.size,
          entries: b.entries,
          instances: b.size.children + 1,
          wallMs: b.totalMs,
          cpuMs: b.cpuMs,
          peakBytes: peak,
          reloadMs: b.reloadMs,
          reloadCpuMs: b.reloadCpuMs,
          firstPageMs: b.nextEntriesMs,
          phasesMs: b.phasesMs,
          work: b.work,
        }))
      : await runShape(host, shape);
  clearInterval(sampler);
  const io1 = io();
  const disk = Object.fromEntries(
    Object.entries(diskWork).map(([k, v]) => [k, v - (before as Record<string, number>)[k]]),
  );
  const runs = join(dir, "runs");
  // .git folders of run repositories only.
  const gitBytes = Number(
    execFileSync(
      "sh",
      [
        "-c",
        `find ${runs}/runs -maxdepth 2 -name .git -type d -print0 | du -sbc --files0-from=- | tail -1`,
      ],
      { encoding: "utf8" },
    ).split("\t")[0],
  );
  out = {
    mode: process.env.FSM_GIT_ONLY ?? "main",
    shape: m.shape,
    entries: m.entries,
    instances: m.instances,
    wallMs: Math.round(m.wallMs),
    cpuMs: Math.round(m.cpuMs ?? 0),
    peakMiB: Math.round((m.peakBytes ?? 0) / 2 ** 20),
    reloadMs: Math.round(m.reloadMs),
    reloadCpuMs: Math.round(m.reloadCpuMs ?? 0),
    firstPageMs: Math.round(m.firstPageMs),
    phases: m.phasesMs,
    storeBytes: du([runs]),
    gitBytes,
    storeFiles: count(runs),
    gitObjects: count(`${runs}/runs`, ["-path", "'*/.git/objects/*'"]),
    wcharBytes: io1.wchar - io0.wchar,
    writeCalls: io1.syscw - io0.syscw,
    rcharBytes: io1.rchar - io0.rchar,
    work: m.work,
    disk,
  };
} catch (error) {
  out = {
    mode: process.env.FSM_GIT_ONLY ?? "main",
    shape,
    error: (error instanceof Error ? error.stack : String(error))?.slice(0, 1500),
  };
}
await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }).catch(() => {});
process.stdout.write(`PROTO ${JSON.stringify(out)}\n`);
process.exit(0);
