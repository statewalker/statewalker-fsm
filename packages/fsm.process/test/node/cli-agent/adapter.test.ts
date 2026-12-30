// The CLI agent adapter, driven by a fake agent program (scripts/fake-agent.mjs, no model): the port
// suite, the prompt by stdin or by file, the `cmd:` template, the working directory, the tools
// over MCP, and the child killed on abort.
import { existsSync, readFileSync } from "node:fs";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { AgentCall, AgentEvent, AgentTool } from "../../../src/agents/index.ts";
import { agentAdapterSuite } from "../../../src/conformance/index.ts";
import type { JsonSchema, RunFiles } from "../../../src/core/index.ts";
import { cliAdapter, expandTemplate } from "../../../src/node/cli-agent/adapter.ts";

const FAKE = fileURLToPath(new URL("../../../scripts/fake-agent.mjs", import.meta.url));
const enc = new TextEncoder();
const dec = new TextDecoder();

const memFiles = () => new MemFilesApi() as unknown as RunFiles;

async function text(files: RunFiles, path: string) {
  let out = "";
  for await (const b of files.read(path)) out += dec.decode(b, { stream: true });
  return out + dec.decode();
}

/** A call whose prompt tells the fake agent what to do. */
function call(steps: unknown[], more: Partial<AgentCall> = {}): AgentCall {
  return {
    prompt: `Do it.\nFAKE ${JSON.stringify(steps)}\n`,
    outputs: { type: "object", properties: { answer: { type: "string" } } },
    files: memFiles(),
    tools: [],
    ownTools: [],
    inputs: {},
    agent: {},
    source: { run: "r", instance: "root", process: "P", hash: "h", state: "S", visit: 1, call: 1 },
    ...more,
  };
}

async function drain(stream: AsyncIterable<AgentEvent>) {
  const events: AgentEvent[] = [];
  for await (const e of stream) events.push(e);
  return events;
}

const run = (adapter: ReturnType<typeof cliAdapter>, c: AgentCall, signal?: AbortSignal) =>
  drain(adapter.run(c, { signal: signal ?? new AbortController().signal }));

const alive = (pid: number) => {
  try {
    process.kill(pid, 0);
  } catch {
    return false;
  }
  // A process that exited but is not reaped yet (a zombie, its parent gone) is not running: on
  // Linux, its state in /proc is Z. Elsewhere, signal 0 is all there is.
  if (!existsSync("/proc/self/stat")) return true;
  try {
    return readFileSync(`/proc/${pid}/stat`, "utf8").split(") ")[1]?.[0] !== "Z";
  } catch {
    return false;
  }
};

async function until(check: () => boolean | Promise<boolean>, ms = 5000) {
  const end = Date.now() + ms;
  while (!(await check())) {
    if (Date.now() > end) throw new Error("timed out");
    await new Promise((r) => setTimeout(r, 10));
  }
}

let scratch: string;
beforeEach(async () => {
  scratch = await mkdtemp(join(tmpdir(), "fsm-cli-test-"));
});
afterEach(async () => {
  await rm(scratch, { recursive: true, force: true });
});

const byFile = () => cliAdapter({ cmd: [process.execPath, FAKE, "{promptFile}"] });
const byStdin = () => cliAdapter({ cmd: [process.execPath, FAKE], stdin: true });

describe("cliAdapter: the agent-adapter port suite", () => {
  for (const [how, adapter] of [
    ["prompt by file", byFile()],
    ["prompt by stdin", byStdin()],
  ] as const) {
    for (const test of agentAdapterSuite.tests) {
      it(`${how}: ${test.name}`, () =>
        test.run({
          adapter,
          call: () => call([{ print: "thinking" }, { submit: { answer: "42" } }]),
          slowCall: () => call([{ print: "working" }, { sleep: "forever" }]),
        }));
    }
  }
});

describe("cliAdapter", () => {
  it("streams stdout lines as text, then the submitted outputs", async () => {
    const events = await run(
      byStdin(),
      call([{ print: "one" }, { print: "two" }, { submit: { answer: "42" } }]),
    );
    expect(events).toEqual([
      { type: "text", text: "one" },
      { type: "text", text: "two" },
      { type: "tool", name: "submit_outputs", input: { answer: "42" }, output: "ok" },
      { type: "result", outputs: { answer: "42" } },
    ]);
  });

  it("gives the prompt with the system prompt and how to submit the outputs", async () => {
    const adapter = cliAdapter({
      cmd: [process.execPath, "-e", "process.stdout.write(require('fs').readFileSync(0))"],
      stdin: true,
    });
    const events = await run(adapter, call([], { system: "Be brief." }));
    const said = events
      .filter((e) => e.type === "text")
      .map((e) => (e as { text: string }).text)
      .join("\n");
    expect(said).toContain("Be brief.");
    expect(said).toContain("Do it.");
    expect(said).toContain("submit_outputs");
    expect(said).toContain('"answer"');
  });

  it("fills the template: files for the prompt, system, schema and MCP config", async () => {
    const adapter = cliAdapter({
      cmd: [
        process.execPath,
        FAKE,
        "--model",
        "{model}",
        "--sys={systemFile}",
        "--schema",
        "{outputsSchemaFile}",
        "--mcp",
        "{mcpConfigFile}",
        "--tools",
        "{allowedTools}",
        "--cwd",
        "{dir}",
        "{promptFile}",
      ],
    });
    const search: AgentTool = {
      name: "search",
      description: "Searches.",
      inputSchema: { type: "object" },
      run: async () => [],
    };
    const events = await run(
      adapter,
      call([{ echoArgs: true }], {
        system: "Be brief.",
        agent: { model: "m-1" },
        tools: [search],
        ownTools: ["Read", "Edit"],
      }),
    );
    const line = events.find((e) => e.type === "text" && e.text.startsWith("args ")) as {
      text: string;
    };
    const args = JSON.parse(line.text.slice(5)) as string[];
    expect(args[1]).toBe("m-1");
    expect(args[2]).toMatch(/^--sys=\//);
    expect(await readFile(args[2].slice(6), "utf8").catch(() => "gone")).toBe("gone"); // removed after
    expect(args[8]).toBe("mcp__fsm__search,mcp__fsm__submit_outputs,Read,Edit");
    expect(args[args.length - 1]).toMatch(/^\//);
  });

  it("drops a template group whose placeholders have no value", () => {
    const values = { model: undefined, dir: "/d" };
    expect(expandTemplate(["a", ["--model", "{model}"], ["--dir", "{dir}"], "b"], values)).toEqual([
      "a",
      "--dir",
      "/d",
      "b",
    ]);
    expect(expandTemplate("run --x {dir}", values)).toEqual(["run", "--x", "/d"]);
    expect(() => expandTemplate(["{nope}"], values)).toThrow('unknown placeholder "{nope}"');
    expect(() => expandTemplate(["--m", "{model}"], values)).toThrow('no value for "{model}"');
  });

  it("passes the MCP endpoint in the environment, and the host's variables", async () => {
    const adapter = cliAdapter({
      cmd: [process.execPath, FAKE],
      stdin: true,
      env: { X_HOST: "1" },
    });
    const events = await run(
      adapter,
      call([{ echoEnv: ["FSM_MCP_URL", "X_HOST"] }, { submit: { answer: "1" } }]),
    );
    const texts = events.filter((e) => e.type === "text").map((e) => (e as { text: string }).text);
    expect(texts[0]).toMatch(/^env FSM_MCP_URL=http:\/\/127\.0\.0\.1:\d+\/mcp$/);
    expect(texts[1]).toBe("env X_HOST=1");
  });

  it("works in a copy of the call's files and writes its changes back through them", async () => {
    const files = memFiles();
    await files.write("/in.md", [enc.encode("input\n")]);
    await files.write("/old.md", [enc.encode("old\n")]);
    const log: string[] = [];
    const view: RunFiles = {
      ...files,
      read: (p, o) => files.read(p, o),
      list: (p, o) => files.list(p, o),
      exists: (p) => files.exists(p),
      write: (p, c) => {
        log.push(`write ${p}`);
        return files.write(p, c);
      },
      remove: (p) => {
        log.push(`remove ${p}`);
        return files.remove(p);
      },
    };
    const events = await run(
      byStdin(),
      call(
        [
          { write: "out.md", text: "made from input\n" },
          { remove: "old.md" },
          { submit: { answer: "done" } },
        ],
        { files: view },
      ),
    );
    expect(events.at(-1)).toEqual({ type: "result", outputs: { answer: "done" } });
    expect(log.sort()).toEqual(["remove /old.md", "write /out.md"]);
    expect(await text(files, "/out.md")).toBe("made from input\n");
  });

  it("serves the call's tools over MCP and reports each call", async () => {
    const seen: unknown[] = [];
    const lookup: AgentTool = {
      name: "lookup",
      description: "Looks a key up.",
      inputSchema: { type: "object", properties: { key: { type: "string" } } },
      run: async (input) => {
        seen.push(input);
        return { value: `v-${input.key}` };
      },
    };
    const broken: AgentTool = {
      ...lookup,
      name: "broken",
      run: async () => Promise.reject(new Error("down")),
    };
    const events = await run(
      byStdin(),
      call(
        [{ tool: "lookup", input: { key: "k" } }, { tool: "broken" }, { submit: { answer: "x" } }],
        { tools: [lookup, broken] },
      ),
    );
    expect(seen).toEqual([{ key: "k" }]);
    expect(events).toContainEqual({
      type: "tool",
      name: "lookup",
      input: { key: "k" },
      output: { value: "v-k" },
    });
    expect(events).toContainEqual({ type: "text", text: 'tool lookup: {"value":"v-k"}' });
    expect(events).toContainEqual({ type: "tool", name: "broken", input: {}, error: "down" });
  });

  it("keeps the last submitted outputs", async () => {
    const events = await run(
      byStdin(),
      call([{ submit: { answer: "first" } }, { submit: { answer: "ok" } }]),
    );
    expect(events.at(-1)).toEqual({ type: "result", outputs: { answer: "ok" } });
  });

  describe("several submissions (#540)", () => {
    const outputs: JsonSchema = {
      type: "object",
      properties: { answer: { type: "string" } },
      required: ["answer"],
      additionalProperties: false,
    };
    // Nothing is required here, so an empty submission is a valid one.
    const optional: JsonSchema = { type: "object", properties: { answer: { type: "string" } } };
    const result = async (steps: Record<string, unknown>[], schema = outputs) =>
      (await run(byStdin(), call(steps, { outputs: schema }))).at(-1);

    it.each([
      ["empty", {}],
      ["of a wrong type", { answer: 42 }],
      ["with an unknown field", { answer: "x", extra: 1 }],
    ])("keeps a valid one over a later one that is %s, and tells the agent", async (_, later) => {
      const events = await run(
        byStdin(),
        call([{ submit: { answer: "first" } }, { submit: later }], { outputs }),
      );
      expect(events.at(-1)).toEqual({ type: "result", outputs: { answer: "first" } });
      const refused = events.find(
        (e) => e.type === "tool" && e.name === "submit_outputs" && "error" in e,
      );
      expect(refused).toMatchObject({ error: expect.stringMatching(/\$\.answer|\$\.extra/) });
    });

    it("keeps the latest valid one", async () => {
      const steps = [
        { submit: { answer: "first" } },
        { submit: {} },
        { submit: { answer: "new" } },
      ];
      expect(await result(steps)).toEqual({ type: "result", outputs: { answer: "new" } });
    });

    it("keeps the last one when none is valid, for the state to report", async () => {
      const steps = [{ submit: { answer: 1 } }, { submit: { other: "x" } }];
      expect(await result(steps)).toEqual({ type: "result", outputs: { other: "x" } });
    });

    it("keeps values over a later empty one, also where nothing is required", async () => {
      const steps = [{ submit: { answer: "first" } }, { submit: {} }];
      expect(await result(steps, optional)).toEqual({
        type: "result",
        outputs: { answer: "first" },
      });
    });

    it("keeps the values of a refused submission over an empty final output", async () => {
      const adapter = cliAdapter({
        cmd: [process.execPath, FAKE],
        stdin: true,
        parser: () => (line) => (line === "end" ? [{ type: "final", outputs: {} }] : []),
      });
      const closed: JsonSchema = { ...optional, additionalProperties: false };
      const steps = [{ submit: { answer: "x", note: "y" } }, { print: "end" }];
      const events = await run(adapter, call(steps, { outputs: closed }));
      expect(events.at(-1)).toEqual({ type: "result", outputs: { answer: "x", note: "y" } });
    });

    it("takes the CLI's own valid output over an empty submission, not over one with values", async () => {
      const adapter = cliAdapter({
        cmd: [process.execPath, FAKE],
        stdin: true,
        parser: () => (line) =>
          line === "end" ? [{ type: "final", outputs: { answer: "at the end" } }] : [],
      });
      const last = async (submit: Record<string, unknown>) =>
        (await run(adapter, call([{ submit }, { print: "end" }], { outputs: optional }))).at(-1);
      expect(await last({})).toEqual({ type: "result", outputs: { answer: "at the end" } });
      expect(await last({ answer: "submitted" })).toEqual({
        type: "result",
        outputs: { answer: "submitted" },
      });
    });
  });

  it("fails the call when the agent exits with an error, with its stderr", async () => {
    await expect(
      run(byStdin(), call([{ stderr: "boom: no credits" }, { exit: 3 }])),
    ).rejects.toThrow(/exited with code 3.*boom: no credits/s);
  });

  it("fails the call when the command cannot be started", async () => {
    const adapter = cliAdapter({ cmd: ["/nonexistent/agent-cli"], stdin: true });
    await expect(run(adapter, call([]))).rejects.toThrow(/agent-cli/);
  });

  it("ends with empty outputs when the agent submits none", async () => {
    const events = await run(byStdin(), call([{ print: "nothing to say" }]));
    expect(events.at(-1)).toEqual({ type: "result", outputs: {} });
  });

  it("kills the agent and its children on abort, and keeps none of its changes", async () => {
    const files = memFiles();
    const pidFile = join(scratch, "pid");
    const childFile = join(scratch, "child");
    const controller = new AbortController();
    const reading = run(
      byStdin(),
      call(
        [
          { write: "partial.md", text: "half" },
          { pid: pidFile },
          { child: childFile },
          { sleep: "forever" },
        ],
        { files },
      ),
      controller.signal,
    );
    reading.catch(() => {});
    await until(async () => !!(await readFile(childFile, "utf8").catch(() => "")));
    const pid = Number(await readFile(pidFile, "utf8"));
    const child = Number(await readFile(childFile, "utf8"));
    controller.abort(new Error("cancelled"));
    await expect(reading).rejects.toThrow("cancelled");
    await until(() => !alive(pid) && !alive(child));
    expect(await files.exists("/partial.md")).toBe(false);
  });

  it("ends when the agent exits, stopping what it left running with its output open", async () => {
    const pidFile = join(scratch, "bg");
    const adapter = cliAdapter({
      cmd: ["sh", "-c", `sleep 30 & echo $! > ${pidFile}; echo done`],
    });
    const started = Date.now();
    const events = await run(adapter, call([]));
    expect(Date.now() - started).toBeLessThan(5000);
    expect(events).toEqual([
      { type: "text", text: "done" },
      { type: "result", outputs: {} },
    ]);
    const pid = Number(await readFile(pidFile, "utf8"));
    await until(() => !alive(pid));
  });

  it("kills an agent that ignores SIGTERM after the grace period", async () => {
    const pidFile = join(scratch, "pid");
    const adapter = cliAdapter({
      cmd: [
        process.execPath,
        "-e",
        `process.on("SIGTERM", () => {}); require("fs").writeFileSync(${JSON.stringify(pidFile)}, String(process.pid)); setInterval(() => {}, 1000);`,
      ],
      killGrace: 100,
    });
    const controller = new AbortController();
    const reading = run(adapter, call([]), controller.signal);
    reading.catch(() => {});
    await until(async () => !!(await readFile(pidFile, "utf8").catch(() => "")));
    const pid = Number(await readFile(pidFile, "utf8"));
    controller.abort(new Error("timeout"));
    await expect(reading).rejects.toThrow("timeout");
    await until(() => !alive(pid));
  });
});

describe("cliAdapter: where it cannot run", () => {
  it("is available where processes may be spawned", () => {
    expect(byStdin().unavailable?.()).toBeUndefined();
  });

  it("says why on a runtime that cannot spawn processes", () => {
    const adapter = cliAdapter({ cmd: ["agent"], canSpawn: () => false });
    expect(adapter.unavailable?.()).toMatch(/cannot spawn processes/);
  });
});
