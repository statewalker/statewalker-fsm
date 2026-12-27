// The Claude Code and Codex presets: their command lines, and their parsers over the CLIs'
// JSON lines (shapes from `claude -p --output-format stream-json --verbose` and
// `codex exec --json`), also end to end through the fake agent program printing those lines.
import { fileURLToPath } from "node:url";
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import type { AgentCall, AgentEvent } from "../../../src/agents/index.ts";
import type { RunFiles } from "../../../src/core/index.ts";
import { cliAdapter, expandTemplate } from "../../../src/node/cli-agent/adapter.ts";
import { claudeParser, codexParser, PRESETS } from "../../../src/node/cli-agent/presets.ts";

const FAKE = fileURLToPath(new URL("../../../scripts/fake-agent.mjs", import.meta.url));

const values = {
  prompt: "P",
  promptFile: "/c/prompt.md",
  dir: "/w",
  mcpUrl: "http://127.0.0.1:1/mcp",
  mcpConfigFile: "/c/mcp.json",
  outputsSchema: '{"type":"object"}',
  outputsSchemaFile: "/c/outputs.schema.json",
  allowedTools: "mcp__fsm__submit_outputs,Read",
  ownTools: "Read",
};

const claudeLines = [
  { type: "system", subtype: "init", session_id: "s", tools: ["Read"], mcp_servers: [] },
  {
    type: "assistant",
    message: {
      id: "m1",
      content: [
        { type: "text", text: "Reading." },
        { type: "tool_use", id: "t1", name: "Read", input: { file_path: "a.md" } },
      ],
      usage: { input_tokens: 10, output_tokens: 5, cache_read_input_tokens: 2 },
    },
  },
  {
    type: "user",
    message: { content: [{ type: "tool_result", tool_use_id: "t1", content: "# A" }] },
  },
  {
    type: "assistant",
    message: {
      id: "m2",
      content: [
        { type: "tool_use", id: "t2", name: "mcp__fsm__read_data", input: {} },
        { type: "tool_use", id: "t3", name: "Bash", input: { command: "false" } },
      ],
      usage: { input_tokens: 20, output_tokens: 7 },
    },
  },
  {
    type: "user",
    message: {
      content: [
        { type: "tool_result", tool_use_id: "t2", content: [{ type: "text", text: "{}" }] },
        { type: "tool_result", tool_use_id: "t3", content: "exit 1", is_error: true },
      ],
    },
  },
  {
    type: "result",
    subtype: "success",
    is_error: false,
    result: "Done: wrote the answer.",
    structured_output: { answer: "42" },
    total_cost_usd: 0.012,
    usage: {
      input_tokens: 30,
      output_tokens: 12,
      cache_read_input_tokens: 2,
      cache_creation_input_tokens: 4,
    },
  },
];

const codexLines = [
  { type: "thread.started", thread_id: "th" },
  { type: "turn.started" },
  { type: "item.completed", item: { id: "i0", type: "reasoning", text: "thinking" } },
  {
    type: "item.completed",
    item: {
      id: "i1",
      type: "command_execution",
      command: "bash -lc ls",
      aggregated_output: "a.md\n",
      exit_code: 0,
      status: "completed",
    },
  },
  {
    type: "item.completed",
    item: {
      id: "i2",
      type: "command_execution",
      command: "bash -lc false",
      aggregated_output: "",
      exit_code: 1,
      status: "failed",
    },
  },
  {
    type: "item.completed",
    item: {
      id: "i3",
      type: "mcp_tool_call",
      server: "fsm",
      tool: "read_data",
      arguments: {},
      status: "completed",
    },
  },
  {
    type: "item.completed",
    item: {
      id: "i4",
      type: "mcp_tool_call",
      server: "docs",
      tool: "search",
      arguments: { q: "x" },
      result: { content: [] },
      status: "completed",
    },
  },
  {
    type: "item.completed",
    item: {
      id: "i5",
      type: "file_change",
      changes: [{ path: "/w/out.md", kind: "add" }],
      status: "completed",
    },
  },
  { type: "item.completed", item: { id: "i6", type: "agent_message", text: '{"answer":"42"}' } },
  {
    type: "turn.completed",
    usage: { input_tokens: 100, cached_input_tokens: 40, output_tokens: 9 },
  },
];

const parseAll = (factory: typeof claudeParser, lines: unknown[]) => {
  const parse = factory();
  return lines.flatMap((l) => parse(JSON.stringify(l)));
};

describe("the claude preset", () => {
  it("runs claude in print mode with the call's MCP server, tools and schema", () => {
    expect(expandTemplate(PRESETS.claude.cmd, { ...values, model: "opus", system: "S" })).toEqual([
      "claude",
      "-p",
      "--output-format",
      "stream-json",
      "--verbose",
      "--no-session-persistence",
      "--mcp-config",
      "/c/mcp.json",
      "--strict-mcp-config",
      "--tools",
      "Read",
      "--allowedTools",
      "mcp__fsm__submit_outputs,Read",
      "--permission-mode",
      "dontAsk",
      "--model",
      "opus",
      "--append-system-prompt",
      "S",
      "--json-schema",
      '{"type":"object"}',
    ]);
    const bare = expandTemplate(PRESETS.claude.cmd, values);
    expect(bare).not.toContain("--model");
    expect(bare).not.toContain("--append-system-prompt");
    expect(PRESETS.claude.stdin).toBe(true);
  });

  it("passes the effort as --effort, after the model, when the call has one", () => {
    const argv = expandTemplate(PRESETS.claude.cmd, { ...values, model: "opus", effort: "high" });
    expect(argv.slice(argv.indexOf("--model"), argv.indexOf("--model") + 4)).toEqual([
      "--model",
      "opus",
      "--effort",
      "high",
    ]);
    expect(expandTemplate(PRESETS.claude.cmd, values)).not.toContain("--effort");
  });

  it("maps the tiers to Claude's models, edge left to the engine's small fallback", () => {
    expect(PRESETS.claude.tiers).toEqual({
      small: "claude-haiku-5-5",
      normal: "claude-sonnet-5-6",
      big: "claude-opus-5-6",
    });
    const adapter = cliAdapter("claude");
    expect(adapter.tiers).toEqual(PRESETS.claude.tiers);
    expect(adapter.effort).toBe(true);
    // An adapter's own tiers go over the preset's.
    expect(cliAdapter({ preset: "claude", tiers: { small: "s", edge: "e" } }).tiers).toEqual({
      ...PRESETS.claude.tiers,
      small: "s",
      edge: "e",
    });
  });

  it("makes only the state's own tools available: none when it lists none (#307)", () => {
    const none = expandTemplate(PRESETS.claude.cmd, { ...values, ownTools: "" });
    expect(none[none.indexOf("--tools") + 1]).toBe("");
  });

  it("parses stream-json: text, tools with their results, usage, the final result", () => {
    expect(parseAll(claudeParser, claudeLines)).toEqual([
      { type: "text", text: "Reading." },
      { type: "usage", usage: { inputTokens: 10, outputTokens: 5, cacheReadTokens: 2 } },
      { type: "tool", name: "Read", input: { file_path: "a.md" }, output: "# A" },
      { type: "usage", usage: { inputTokens: 20, outputTokens: 7 } },
      { type: "tool", name: "Bash", input: { command: "false" }, error: "exit 1" },
      {
        type: "final",
        outputs: { answer: "42" },
        usage: {
          inputTokens: 30,
          outputTokens: 12,
          cacheReadTokens: 2,
          cacheWriteTokens: 4,
          costUsd: 0.012,
        },
      },
    ]);
  });

  it("counts a message's usage once when its blocks come on several lines", () => {
    const line = (text: string) => ({
      type: "assistant",
      message: { id: "m1", content: [{ type: "text", text }], usage: { output_tokens: 3 } },
    });
    const events = parseAll(claudeParser, [line("a"), line("b")]);
    expect(events.filter((e) => e.type === "usage")).toHaveLength(1);
  });

  it("adds the result's per-model usage as `<model>/<key>` counts", () => {
    const [final] = parseAll(claudeParser, [
      {
        type: "result",
        is_error: false,
        total_cost_usd: 0.05,
        usage: { input_tokens: 3, output_tokens: 40 },
        modelUsage: {
          "claude-a": {
            inputTokens: 2,
            outputTokens: 30,
            cacheReadInputTokens: 100,
            cacheCreationInputTokens: 5,
            costUSD: 0.04,
          },
          "claude-b": { inputTokens: 1, outputTokens: 10, costUSD: 0.01 },
        },
      },
    ]);
    expect(final).toEqual({
      type: "final",
      usage: {
        inputTokens: 3,
        outputTokens: 40,
        costUsd: 0.05,
        "claude-a/inputTokens": 2,
        "claude-a/outputTokens": 30,
        "claude-a/cacheReadTokens": 100,
        "claude-a/cacheWriteTokens": 5,
        "claude-a/costUsd": 0.04,
        "claude-b/inputTokens": 1,
        "claude-b/outputTokens": 10,
        "claude-b/costUsd": 0.01,
      },
    });
  });

  it("reports an error result, and keeps plain lines as text", () => {
    expect(
      parseAll(claudeParser, [{ type: "result", subtype: "error_max_turns", is_error: true }]),
    ).toEqual([{ type: "final", error: "error_max_turns" }]);
    expect(claudeParser()("not json")).toEqual([{ type: "text", text: "not json" }]);
  });
});

describe("the codex preset", () => {
  it("runs codex exec with the call's MCP server by -c overrides, the prompt on stdin", () => {
    const argv = expandTemplate(PRESETS.codex.cmd, { ...values, model: "gpt-x" });
    expect(argv).toEqual([
      "codex",
      "exec",
      "--json",
      "--skip-git-repo-check",
      "--ephemeral",
      "--sandbox",
      "workspace-write",
      "-C",
      "/w",
      "-m",
      "gpt-x",
      "--output-schema",
      "/c/outputs.schema.json",
      "-c",
      'approval_policy="never"',
      "-c",
      'mcp_servers.fsm.url="http://127.0.0.1:1/mcp"',
      "-c",
      'mcp_servers.fsm.bearer_token_env_var="FSM_MCP_TOKEN"',
      "-c",
      "mcp_servers.fsm.tool_timeout_sec=86400",
      "-c",
      'mcp_servers.fsm.default_tools_approval_mode="approve"',
      "-",
    ]);
    expect(expandTemplate(PRESETS.codex.cmd, values)).not.toContain("-m");
    const withEffort = expandTemplate(PRESETS.codex.cmd, { ...values, effort: "medium" });
    expect(withEffort.slice(withEffort.indexOf("-C") + 2, withEffort.indexOf("-C") + 4)).toEqual([
      "-c",
      'model_reasoning_effort="medium"',
    ]);
    // Codex has no tier models of its own; a command without {effort} takes none.
    expect(cliAdapter("codex").tiers).toBeUndefined();
    expect(cliAdapter("codex").effort).toBe(true);
    expect(cliAdapter({ cmd: ["my-agent", "{promptFile}"] }).effort).toBe(false);
  });

  it("parses exec --json: messages, commands, other servers' tools, usage, the outputs", () => {
    expect(parseAll(codexParser, codexLines)).toEqual([
      { type: "tool", name: "shell", input: { command: "bash -lc ls" }, output: "a.md\n" },
      { type: "tool", name: "shell", input: { command: "bash -lc false" }, error: "exit code 1:" },
      { type: "tool", name: "docs.search", input: { q: "x" }, output: { content: [] } },
      {
        type: "tool",
        name: "file_change",
        input: { changes: [{ path: "/w/out.md", kind: "add" }] },
      },
      { type: "text", text: '{"answer":"42"}' },
      { type: "usage", usage: { inputTokens: 60, cacheReadTokens: 40, outputTokens: 9 } },
      { type: "final", outputs: { answer: "42" } },
    ]);
  });

  it("gives a last message that is not JSON as the summary, and a failed turn as an error", () => {
    const events = parseAll(codexParser, [
      { type: "item.completed", item: { type: "agent_message", text: "All done." } },
      { type: "turn.completed", usage: {} },
    ]);
    expect(events.at(-1)).toEqual({ type: "final", summary: "All done." });
    expect(parseAll(codexParser, [{ type: "turn.failed", error: { message: "quota" } }])).toEqual([
      { type: "final", error: "quota" },
    ]);
  });
});

describe("the presets end to end, with a fake CLI printing their lines", () => {
  const call = (lines: unknown[]): AgentCall => ({
    prompt: `FAKE ${JSON.stringify(lines.map((json) => ({ json })))}`,
    outputs: { type: "object", properties: { answer: { type: "string" } } },
    files: new MemFilesApi() as unknown as RunFiles,
    tools: [],
    ownTools: [],
    inputs: {},
    agent: {},
    source: { run: "r", instance: "root", process: "P", hash: "h", state: "S", visit: 1, call: 1 },
  });
  const drain = async (s: AsyncIterable<AgentEvent>) => {
    const out: AgentEvent[] = [];
    for await (const e of s) out.push(e);
    return out;
  };
  const signal = new AbortController().signal;

  it("claude: the structured output and the usage make the result", async () => {
    const adapter = cliAdapter({ preset: "claude", cmd: [process.execPath, FAKE] });
    const events = await drain(adapter.run(call(claudeLines), { signal }));
    expect(events.at(-1)).toEqual({
      type: "result",
      outputs: { answer: "42" },
      usage: {
        inputTokens: 30,
        outputTokens: 12,
        cacheReadTokens: 2,
        cacheWriteTokens: 4,
        costUsd: 0.012,
      },
    });
  });

  it("claude: a valid structured output wins over an invalid submit_outputs call", async () => {
    const adapter = cliAdapter({ preset: "claude", cmd: [process.execPath, FAKE] });
    const c = call([]);
    c.prompt = `FAKE ${JSON.stringify([
      { submit: { answer: 7 } },
      { json: { type: "result", subtype: "success", structured_output: { answer: "42" } } },
    ])}`;
    const events = await drain(adapter.run(c, { signal }));
    expect(events.at(-1)).toMatchObject({ type: "result", outputs: { answer: "42" } });
  });

  it("claude: an error result fails the call", async () => {
    const adapter = cliAdapter({ preset: "claude", cmd: [process.execPath, FAKE] });
    await expect(
      drain(
        adapter.run(
          call([{ type: "result", is_error: true, result: "Credit balance is too low" }]),
          { signal },
        ),
      ),
    ).rejects.toThrow("the agent failed: Credit balance is too low");
  });

  it("claude: the CLI gets the state's own tools as its whole built-in set (#307)", async () => {
    const adapter = cliAdapter({
      preset: "claude",
      cmd: [process.execPath, FAKE, ...(PRESETS.claude.cmd.slice(1) as string[][])],
    });
    const argsOf = async (ownTools: string[]) => {
      const steps = [{ echoArgs: true }];
      const events = await drain(
        adapter.run({ ...call([]), prompt: `FAKE ${JSON.stringify(steps)}`, ownTools }, { signal }),
      );
      const line = events.find((e) => e.type === "text" && e.text.startsWith("args ")) as {
        text: string;
      };
      const args = JSON.parse(line.text.slice(5)) as string[];
      return {
        tools: args[args.indexOf("--tools") + 1],
        allowed: args[args.indexOf("--allowedTools") + 1],
      };
    };
    expect(await argsOf(["Read", "Write"])).toEqual({
      tools: "Read,Write",
      allowed: "mcp__fsm__submit_outputs,Read,Write",
    });
    expect(await argsOf([])).toEqual({ tools: "", allowed: "mcp__fsm__submit_outputs" });
  });

  it("claude: the CLI gets the call's model and effort (--model, --effort)", async () => {
    const adapter = cliAdapter({
      preset: "claude",
      cmd: [process.execPath, FAKE, ...(PRESETS.claude.cmd.slice(1) as string[][])],
    });
    const argsOf = async (agent: AgentCall["agent"]) => {
      const steps = [{ echoArgs: true }];
      const events = await drain(
        adapter.run({ ...call([]), prompt: `FAKE ${JSON.stringify(steps)}`, agent }, { signal }),
      );
      const line = events.find((e) => e.type === "text" && e.text.startsWith("args ")) as {
        text: string;
      };
      return JSON.parse(line.text.slice(5)) as string[];
    };
    const args = await argsOf({ model: "claude-haiku-5-5", tier: "small", effort: "low" });
    expect(args.slice(args.indexOf("--model"), args.indexOf("--model") + 4)).toEqual([
      "--model",
      "claude-haiku-5-5",
      "--effort",
      "low",
    ]);
    const bare = await argsOf({});
    expect(bare).not.toContain("--model");
    expect(bare).not.toContain("--effort");
  });

  it("codex: the last message's JSON makes the outputs", async () => {
    const adapter = cliAdapter({ preset: "codex", cmd: [process.execPath, FAKE] });
    const events = await drain(adapter.run(call(codexLines), { signal }));
    expect(events.at(-1)).toEqual({ type: "result", outputs: { answer: "42" } });
  });
});
