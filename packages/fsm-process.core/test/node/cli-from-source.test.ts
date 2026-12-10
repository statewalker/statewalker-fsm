// The `fsm-process` CLI from source, in a process of its own: `pnpm cli` bundles src/node/bin.ts
// with esbuild (scripts/cli.mjs) and runs it with Node, with no build and no tsx.
import { execFile } from "node:child_process";
import { cp, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
// @ts-expect-error: a plain JavaScript script, typed by its JSDoc
import { bundleCli } from "../../scripts/cli.mjs";

const run = promisify(execFile);
const sample = fileURLToPath(new URL("../../examples/processes", import.meta.url));

let dir: string;
let bin: string;
beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "fsm-cli-src-"));
  await cp(sample, join(dir, "processes"), { recursive: true });
  bin = await bundleCli(join(dir, "cli/bin.mjs"));
}, 60_000);
afterAll(async () => {
  await rm(dir, { recursive: true, force: true, maxRetries: 5 });
});

/** Runs the bundled CLI in a child Node process; resolves with its exit code and output. */
async function cli(args: string[]) {
  try {
    const { stdout, stderr } = await run(process.execPath, [bin, ...args], { cwd: dir });
    return { code: 0, out: stdout, err: stderr };
  } catch (error) {
    const e = error as { code?: number; stdout?: string; stderr?: string };
    return { code: e.code ?? -1, out: e.stdout ?? "", err: e.stderr ?? "" };
  }
}

describe("the CLI from source, in a child process", { timeout: 30_000 }, () => {
  it("prints its usage", async () => {
    const help = await cli(["--help"]);
    expect(help.err).toBe("");
    expect(help.code).toBe(0);
    expect(help.out).toMatch(/usage: fsm-process/);
  });

  it("validates and builds the sample library (esbuild stays native, outside the bundle)", async () => {
    const valid = await cli(["validate"]);
    expect(valid.code).toBe(0);
    expect(valid.out).toMatch(/Expense/);
    const built = await cli(["build"]);
    expect(built.code).toBe(0);
    expect(built.out).toMatch(/^Expense [0-9a-f]{64}$/m);
  });
});
