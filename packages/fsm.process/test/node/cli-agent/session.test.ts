// A conversation kept over calls (`agent.session`): the arguments of the first and the later calls,
// the working directory, the call's own cost, and a conversation that is gone. A fake CLI records
// how it was called; no model.
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { AgentCall, AgentEvent } from "../../../src/agents/index.ts";
import type { RunFiles } from "../../../src/core/index.ts";
import { cliAdapter } from "../../../src/node/cli-agent/adapter.ts";
import { PRESETS } from "../../../src/node/cli-agent/presets.ts";

let scratch: string;
beforeEach(async () => {
  scratch = await mkdtemp(join(tmpdir(), "fsm-session-test-"));
  // Speaks claude's stream-json: `calls.jsonl` gets its arguments and folder; the reported totals
  // grow with every call, as a resumed conversation's do. `gone` present: no conversation is found.
  await writeFile(
    join(scratch, "claude.mjs"),
    `import { appendFileSync, existsSync, readFileSync, rmSync } from "node:fs";
const at = ${JSON.stringify(scratch)};
const args = process.argv.slice(2);
readFileSync(0, "utf8");
if (args.includes("--resume") && existsSync(at + "/gone")) {
  rmSync(at + "/gone");
  console.error("No conversation found with session ID: x");
  process.exit(1);
}
appendFileSync(at + "/calls.jsonl", JSON.stringify({ args, cwd: process.cwd() }) + "\\n");
const n = readFileSync(at + "/calls.jsonl", "utf8").trim().split("\\n").length;
console.log(JSON.stringify({ type: "result", result: "ok", structured_output: { answer: "a" + n },
  usage: { input_tokens: 10, output_tokens: 5 }, total_cost_usd: n * 0.5,
  modelUsage: { m: { inputTokens: n * 10, costUSD: n * 0.5 } } }));
`,
  );
});
afterEach(() => rm(scratch, { recursive: true, force: true }));

const adapter = () =>
  cliAdapter({
    preset: "claude",
    cmd: [process.execPath, join(scratch, "claude.mjs"), ...PRESETS.claude.cmd.slice(1)],
    tmpDir: scratch,
    sessionsDir: join(scratch, "sessions"),
  });
const call = (session: string | undefined, over: Partial<AgentCall["source"]> = {}): AgentCall => ({
  prompt: "Do it.",
  outputs: { type: "object", properties: { answer: { type: "string" } } },
  files: new MemFilesApi() as unknown as RunFiles,
  tools: [],
  ownTools: ["Read"],
  inputs: {},
  agent: session === undefined ? {} : { session },
  source: {
    run: "r",
    instance: "root",
    process: "P",
    hash: "h",
    state: "S",
    visit: 1,
    call: 1,
    ...over,
  },
});
async function result(c: AgentCall) {
  const events: AgentEvent[] = [];
  for await (const e of adapter().run(c, { signal: new AbortController().signal })) events.push(e);
  const last = events.at(-1);
  if (last?.type !== "result") throw new Error("no result");
  return { ...last, events };
}
const calls = async () =>
  (await readFile(join(scratch, "calls.jsonl"), "utf8"))
    .trim()
    .split("\n")
    .map((l) => JSON.parse(l) as { args: string[]; cwd: string });
const after = (args: string[], flag: string) => args[args.indexOf(flag) + 1];

describe("agent.session", () => {
  it("opens a conversation, then goes on in it from the same folder", async () => {
    await result(call("writer", { state: "Model" }));
    await result(call("writer", { state: "Fix" }));
    const [first, second] = await calls();
    expect(first.args).not.toContain("--no-session-persistence");
    expect(first.args).not.toContain("--resume");
    expect(second.args).not.toContain("--session-id");
    expect(after(second.args, "--resume")).toBe(after(first.args, "--session-id"));
    expect(second.cwd).toBe(first.cwd);
  });

  it("reports each call's own cost where the CLI reports the conversation's", async () => {
    const first = await result(call("writer"));
    const second = await result(call("writer"));
    expect(first.usage).toMatchObject({ costUsd: 0.5, "m/inputTokens": 10, inputTokens: 10 });
    expect(second.usage).toMatchObject({
      costUsd: 0.5,
      "m/costUsd": 0.5,
      "m/inputTokens": 10,
      inputTokens: 10,
    });
  });

  it("keeps runs, instances and names apart, and none without a name", async () => {
    await result(call("writer"));
    await result(call("writer", { run: "r2" }));
    await result(call("reader"));
    await result(call(undefined));
    const all = await calls();
    expect(all.every((c) => !c.args.includes("--resume"))).toBe(true);
    expect(all[3].args).toContain("--no-session-persistence");
    expect(new Set(all.map((c) => c.cwd)).size).toBe(4);
  });

  it("opens a new conversation when the CLI no longer has it", async () => {
    await result(call("writer"));
    await writeFile(join(scratch, "gone"), "");
    const again = await result(call("writer"));
    expect(again.events.some((e) => e.type === "text" && /is gone/.test(e.text))).toBe(true);
    const all = await calls();
    expect(all[1].args).toContain("--session-id");
    expect(after(all[1].args, "--session-id")).not.toBe(after(all[0].args, "--session-id"));
  });

  it("is refused by a command that cannot keep one", async () => {
    const plain = cliAdapter({ cmd: [process.execPath, "-e", "0"], tmpDir: scratch });
    const run = async () => {
      for await (const _ of plain.run(call("w"), { signal: new AbortController().signal }));
    };
    await expect(run()).rejects.toThrow(/cannot keep a conversation/);
  });
});
