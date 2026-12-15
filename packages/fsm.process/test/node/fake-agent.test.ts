// The fake agent CLI's script mode (scripts/fake-agent.mjs): with FSM_FAKE_AGENT_SCRIPT, it plays
// the steps of the first call whose `match` the prompt contains, and speaks the output format of
// the CLI it stands in for (Claude Code's stream-json, Codex's exec --json), so the presets'
// parsers read it.
import { spawn } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
// @ts-expect-error: a plain ES module without declarations
import { encodeFakeAgentScript } from "../../scripts/fake-agent-script.mjs";

const FAKE = fileURLToPath(new URL("../../scripts/fake-agent.mjs", import.meta.url));
const dirs: string[] = [];
afterEach(async () => {
  for (const dir of dirs.splice(0)) await rm(dir, { recursive: true, force: true });
});

async function script(calls: { match: string; steps: Record<string, unknown>[] }[]) {
  const dir = await mkdtemp(join(tmpdir(), "fake-agent-"));
  dirs.push(dir);
  const file = join(dir, "agent.json");
  await writeFile(file, encodeFakeAgentScript({ calls }));
  return file;
}

/** Runs the fake with `args`, the prompt on stdin; resolves its exit code and output. */
function fake(args: string[], prompt: string, env: Record<string, string>) {
  return new Promise<{ code: number | null; out: string; err: string }>((resolve) => {
    const child = spawn(process.execPath, [FAKE, ...args], { env: { ...process.env, ...env } });
    let out = "";
    let err = "";
    child.stdout.on("data", (b) => {
      out += b;
    });
    child.stderr.on("data", (b) => {
      err += b;
    });
    child.on("close", (code) => resolve({ code, out, err }));
    child.stdin.end(prompt);
  });
}

describe("the fake agent's script mode", () => {
  it("plays the first call whose match is in the prompt", async () => {
    const file = await script([
      { match: "shorter", steps: [{ print: "short" }] },
      { match: "Summarize", steps: [{ print: "long" }] },
    ]);
    const env = { FSM_FAKE_AGENT_SCRIPT: file };
    expect((await fake([], "Summarize this.", env)).out).toBe("long\n");
    expect((await fake([], "Summarize this; make it shorter.", env)).out).toBe("short\n");
  });

  it("fails, saying so, when no call matches", async () => {
    const file = await script([{ match: "nothing like it", steps: [] }]);
    const result = await fake([], "Summarize this.", { FSM_FAKE_AGENT_SCRIPT: file });
    expect(result.code).toBe(3);
    expect(result.err).toMatch(/no call .* matches the prompt/);
  });

  it("speaks Claude Code's stream-json when called as claude -p", async () => {
    const file = await script([{ match: "", steps: [{ print: "working" }] }]);
    const result = await fake(["-p", "--output-format", "stream-json"], "x", {
      FSM_FAKE_AGENT_SCRIPT: file,
    });
    const lines = result.out
      .trim()
      .split("\n")
      .map((l) => JSON.parse(l));
    expect(lines[0]).toMatchObject({
      type: "assistant",
      message: { content: [{ type: "text", text: "working" }] },
    });
    expect(lines.at(-1)).toMatchObject({ type: "result", subtype: "success" });
  });

  it("speaks Codex's exec --json when called as codex exec", async () => {
    const file = await script([{ match: "", steps: [{ print: "working" }] }]);
    const result = await fake(["exec", "--json", "-"], "x", { FSM_FAKE_AGENT_SCRIPT: file });
    const lines = result.out
      .trim()
      .split("\n")
      .map((l) => JSON.parse(l));
    expect(lines[0]).toMatchObject({
      type: "item.completed",
      item: { type: "agent_message", text: "working" },
    });
    expect(lines.at(-1)).toMatchObject({ type: "turn.completed" });
  });
});
