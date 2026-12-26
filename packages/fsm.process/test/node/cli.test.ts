// The `fsm-process` CLI on the sample library (examples/processes).
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PassThrough } from "node:stream";
import { fileURLToPath } from "node:url";
import { ClientStub } from "@statewalker/webrun-views";
import { afterEach, describe, expect, it } from "vitest";
import { main } from "../../src/node/bin.ts";
import { connectChannels, nodeRunStore, runCli, stdioTransport } from "../../src/node/index.ts";
import { readLease } from "../../src/node/lease.ts";

const sample = fileURLToPath(new URL("../../examples/processes", import.meta.url));
const dirs: string[] = [];
afterEach(async () => {
  for (const dir of dirs.splice(0)) await rm(dir, { recursive: true, force: true, maxRetries: 5 });
});

async function workspace() {
  const dir = await mkdtemp(join(tmpdir(), "fsm-cli-"));
  dirs.push(dir);
  await cp(sample, join(dir, "processes"), { recursive: true });
  return dir;
}

/** Runs the CLI in `cwd`; resolves with its exit code and what it printed (`out` as it prints). */
async function cli(cwd: string, args: string[], input?: PassThrough, out: string[] = []) {
  const err: string[] = [];
  const code = await runCli(args, {
    cwd,
    stdout: (text) => out.push(text),
    stderr: (text) => err.push(text),
    ...(input ? { stdin: input } : {}),
  });
  return { code, out: out.join(""), err: err.join("") };
}

/**
 * Types commands into a `run` session: each line once the output printed since the line before
 * matches `after`, so a test waits for the host, not for a fixed time.
 */
function terminal(input: PassThrough, out: string[]) {
  let seen = 0;
  return async (after: RegExp, line: string) => {
    for (let i = 0; i < 2000 && !after.test(out.join("").slice(seen)); i++) {
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    expect(out.join("").slice(seen)).toMatch(after);
    seen = out.join("").length;
    input.write(`${line}\n`);
  };
}

// Each test runs whole commands (a build, a host, a run): slow on a busy CI runner.
describe("fsm-process CLI", { timeout: 20_000 }, () => {
  it("validate: reports a valid library, and the issues of a broken one", async () => {
    const dir = await workspace();
    const ok = await cli(dir, ["validate"]);
    expect(ok.code).toBe(0);
    expect(ok.out).toMatch(/Expense/);
    await writeFile(join(dir, "processes/Expense/process.fsm.json"), "{ not json");
    const bad = await cli(dir, ["validate", "processes"]);
    expect(bad.code).toBe(1);
    expect(bad.err).toMatch(/Expense/);
  });

  it("validate: warnings fail it only with --strict", async () => {
    const dir = await workspace();
    const chart = join(dir, "processes/Summarize/process.fsm.json");
    const text = await readFile(chart, "utf8");
    await writeFile(chart, text.replace('"read_data", "Read", "Write"', '"read_data", "Write"'));
    const warned = await cli(dir, ["validate"]);
    expect(warned.code).toBe(0);
    expect(warned.err).toMatch(/^warning A4 Summarize /m);
    const strict = await cli(dir, ["validate", "--strict"]);
    expect(strict.code).toBe(1);
    expect(strict.err).toMatch(/^warning A4 Summarize /m);
    expect(strict.out).toBe("");
  });

  it("scopes: prints a process's cells, their scopes, readers and writers, and its interface", async () => {
    const dir = await workspace();
    const { code, out } = await cli(dir, [
      "scopes",
      "processes",
      "--process",
      "Newsletter",
      "--flows",
    ]);
    expect(code).toBe(0);
    expect(out).toMatch(/^cell +scope +readers +writers$/m);
    expect(out).toMatch(/^var sections +Newsletter +Compose,Review,Sections +Plan$/m);
    expect(out).toMatch(/^var decision +local Review /m);
    expect(out).toContain("imports: parameters title; shared sections/*.md");
    expect(out).toContain("flow Plan -> Compose: variable sections");
    expect((await cli(dir, ["scopes", "processes", "--process", "Nope"])).code).toBe(1);
  });

  it("sequence: prints a Mermaid sequence diagram with Newsletter's spawn and join", async () => {
    const dir = await workspace();
    const { code, out } = await cli(dir, ["sequence", "processes", "--process", "Newsletter"]);
    expect(code).toBe(0);
    expect(out).toContain("sequenceDiagram");
    expect(out).toContain(
      "Newsletter->>+NewsSection: Sections spawns NewsSection (title, id, heading, note)",
    );
    expect(out).toContain("NewsSection-->>-Newsletter: dropped | published (Sections joins)");
    // Without --process, one diagram per process no other spawns: NewsSection gets none of its own.
    const all = (await cli(dir, ["sequence", "processes"])).out;
    expect(all).toContain("%% Newsletter");
    expect(all).not.toContain("%% NewsSection");
  });

  it("build: publishes the bundles into the home, by name and hash", async () => {
    const dir = await workspace();
    const built = await cli(dir, ["build"]);
    expect(built.code).toBe(0);
    expect(built.out).toMatch(/^Expense [0-9a-f]{64}$/m);
  });

  it("start, answer and inspect: a run goes from request to request to its end", async () => {
    const dir = await workspace();
    await cli(dir, ["build"]);
    const started = await cli(dir, ["start", "Expense", "--run", "r1", "--idle", "150"]);
    expect(started.code).toBe(0);
    expect(started.out).toMatch(/run r1: waiting/);
    expect(started.out).toMatch(/Describe the expense/);

    const answered = await cli(dir, [
      "answer",
      "r1",
      "details",
      "--set",
      "title=Taxi",
      "--set",
      "amount=12",
      "--idle",
      "150",
    ]);
    expect(answered.err).toBe("");
    expect(answered.code).toBe(0);
    expect(answered.out).toMatch(/Approve it\?/);

    const inspected = await cli(dir, ["inspect", "r1"]);
    expect(inspected.code).toBe(0);
    expect(inspected.out).toMatch(/status: running/);
    expect(inspected.out).toMatch(/root: Expense\/Review/);
    expect(inspected.out).toMatch(/open: root\/Review\/ok/);

    const declined = await cli(dir, ["answer", "r1", "ok", "--decline", "not mine"]);
    expect(declined.code).toBe(0);
    expect(declined.out).toMatch(/run r1: ended/);

    const history = await cli(dir, ["inspect", "r1", "--history"]);
    expect(history.out).toMatch(/status: completed/);
    expect(history.out).toMatch(/answer .*declined|decline/);
  });

  it("answer: an invalid answer is refused with its reason, and the run stays where it was", async () => {
    const dir = await workspace();
    await cli(dir, ["build"]);
    await cli(dir, ["start", "Expense", "--run", "r1", "--idle", "150"]);
    const refused = await cli(dir, ["answer", "r1", "details", "--value", '{"title":""}']);
    expect(refused.code).toBe(1);
    expect(refused.err).toMatch(/invalid/);
    const inspected = await cli(dir, ["inspect", "r1"]);
    expect(inspected.out).toMatch(/open: root\/Collect\/details/);
  });

  it("run: a local single-user host shows requests and Run control, and takes answers typed in", async () => {
    const dir = await workspace();
    const input = new PassThrough();
    const out: string[] = [];
    const done = cli(dir, ["run", "Expense", "--library", "processes", "--run", "r1"], input, out);
    const type = terminal(input, out);
    await type(/Describe the expense/, "pause");
    await type(/Run control: paused/, "continue");
    await type(/Run control: running/, 'answer details {"title":"Taxi","amount":12}');
    await type(/Approve it\?/, 'answer ok {"decision":"approve"}');
    const result = await done;
    expect(result.err).toBe("");
    expect(result.code).toBe(0);
    expect(result.out).toMatch(/Describe the expense/);
    expect(result.out).toMatch(/Run control: paused/);
    expect(result.out).toMatch(/Run control: running/);
    expect(result.out).toMatch(/run r1: ended \(approve\)/);
  });

  it("run: pause, step and continue go through Run control (#119)", async () => {
    const dir = await workspace();
    const input = new PassThrough();
    const out: string[] = [];
    const done = cli(dir, ["run", "Expense", "--library", "processes", "--run", "r1"], input, out);
    const type = terminal(input, out);
    await type(/Describe the expense/, "pause");
    await type(/paused \(pause by user\)/, 'answer details {"title":"Taxi","amount":12}');
    await type(/held: 1/, "step");
    await type(/paused \(step\)/, "continue");
    await type(/Run control: running/, 'answer ok {"decision":"approve"}');
    const result = await done;
    expect(result.err).toBe("");
    expect(result.code).toBe(0);
    // The stop reasons are Run control's: what debuggers on the engine API see.
    expect(result.out).toMatch(/Run control: paused \(pause by user\)/);
    expect(result.out).toMatch(/Run control: paused \(step\)/);
    expect(result.out).toMatch(/Run control: running/);
    expect(result.out).toMatch(/run r1: ended \(approve\)/);
  });

  it("--lease sets the ttl of the run leases the host takes (#119)", async () => {
    const dir = await workspace();
    const input = new PassThrough();
    const running = cli(
      dir,
      ["run", "Expense", "--library", "processes", "--run", "r1", "--lease", "4000"],
      input,
    );
    let lease: Awaited<ReturnType<typeof readLease>>;
    for (let i = 0; i < 400 && !lease; i++) {
      await new Promise((resolve) => setTimeout(resolve, 10));
      lease = await readLease(nodeRunStore(join(dir, ".fsm-process")), "r1");
    }
    expect(lease?.ttl).toBe(4000);
    input.write("quit\n");
    expect((await running).code).toBe(0);
  });

  it("--lease must be a positive number of ms (#119)", async () => {
    const dir = await workspace();
    const result = await cli(dir, ["start", "Expense", "--lease", "soon"]);
    expect(result.code).toBe(2);
    expect(result.err).toMatch(/--lease/);
  });

  it("--tier takes tier=model items, refusing an unknown tier or a missing model", async () => {
    const dir = await workspace();
    const unknown = await cli(dir, ["start", "Expense", "--tier", "tiny=m"]);
    expect(unknown.code).toBe(2);
    expect(unknown.err).toMatch(/"tiny" is not a tier/);
    const bare = await cli(dir, ["start", "Expense", "--tier", "small"]);
    expect(bare.code).toBe(2);
    expect(bare.err).toMatch(/give the model/);
  });

  it("refuses an unknown command and prints the usage", async () => {
    const dir = await workspace();
    const result = await cli(dir, ["frobnicate"]);
    expect(result.code).toBe(2);
    expect(result.err).toMatch(/usage: fsm-process/i);
  });

  it("inspect reads a run another host holds", async () => {
    const dir = await workspace();
    const input = new PassThrough();
    const running = cli(dir, ["run", "Expense", "--library", "processes", "--run", "r1"], input);
    await new Promise((resolve) => setTimeout(resolve, 600));
    const inspected = await cli(dir, ["inspect", "r1"]);
    expect(inspected.code).toBe(0);
    expect(inspected.out).toMatch(/lease: held/);
    const refused = await cli(dir, ["answer", "r1", "details", "--value", "{}"]);
    expect(refused.code).toBe(1);
    expect(refused.err).toMatch(/another host/);
    input.write("quit\n");
    expect((await running).code).toBe(0);
  });

  it("run --stdio serves the A2UI profile over stdin and stdout, the terminal view on stderr", async () => {
    const dir = await workspace();
    const toHost = new PassThrough();
    const fromHost = new PassThrough();
    const err: string[] = [];
    const done = runCli(["run", "Expense", "--library", "processes", "--run", "r1", "--stdio"], {
      cwd: dir,
      stdout: () => {},
      stderr: (text) => err.push(text),
      stdin: toHost,
      stdoutStream: fromHost,
    });
    const connection = connectChannels(stdioTransport(fromHost, toHost));
    const client = new ClientStub("remote");
    client.connect(await connection.open("a2ui:r1"));
    const find = () => client.surfaceIds().find((id) => id.endsWith("/details"));
    for (let i = 0; i < 400 && !find(); i++) await new Promise((r) => setTimeout(r, 5));
    const details = find() as string;
    expect(details).toBeTruthy();
    await client.write(details, "/answer", {
      action: "accept",
      value: { title: "Taxi", amount: 1 },
    });
    const ok = () => client.surfaceIds().find((id) => id.endsWith("/ok"));
    for (let i = 0; i < 400 && !ok(); i++) await new Promise((r) => setTimeout(r, 5));
    await client.write(ok() as string, "/answer", {
      action: "accept",
      value: { decision: "approve" },
    });
    expect(await done).toBe(0);
    expect(err.join("")).toMatch(/run r1: ended \(approve\)/);
    await connection.close();
  });

  it("the fsm-process bin runs the CLI with the process's arguments", async () => {
    const out: string[] = [];
    const code = await main(["--help"], {
      cwd: process.cwd(),
      stdout: (t) => out.push(t),
      stderr: () => {},
    });
    expect(code).toBe(0);
    expect(out.join("")).toMatch(/usage: fsm-process/);
  });

  it("run --stdio stops, releasing its leases, when its stdin ends", async () => {
    const dir = await workspace();
    const toHost = new PassThrough();
    const done = runCli(["run", "Expense", "--library", "processes", "--run", "r1", "--stdio"], {
      cwd: dir,
      stdout: () => {},
      stderr: () => {},
      stdin: toHost,
      stdoutStream: new PassThrough(),
    });
    await new Promise((resolve) => setTimeout(resolve, 600));
    toHost.end();
    expect(await done).toBe(0);
    expect((await cli(dir, ["inspect", "r1"])).out).toMatch(/lease: free/);
  });

  it("run finishes the commands typed before its stdin ended", async () => {
    const dir = await workspace();
    await cli(dir, ["build"]);
    await cli(dir, ["start", "Expense", "--run", "r1", "--idle", "150"]);
    const input = new PassThrough();
    input.end('answer details {"title":"Taxi","amount":12}\n');
    const result = await cli(dir, ["run", "--run", "r1"], input);
    expect(result.code).toBe(0);
    const inspected = await cli(dir, ["inspect", "r1"]);
    expect(inspected.out).toMatch(/open: root\/Review\/ok/);
  });
});
