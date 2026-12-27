// The CLI agent presets: the command, the prompt's input and the stdout parser of Claude Code
// (`claude -p --output-format stream-json`) and Codex (`codex exec --json`). A parser is made per
// call (it may keep state across lines) and turns one stdout line into events; a `final` event
// carries what the CLI reports at its end: structured outputs, a summary, usage totals, an error.
// Tool calls the agent makes on the call's own MCP server are not reported here: the adapter
// reports them as it serves them.
import type { AgentEvent } from "../../agents/index.ts";
import type { AgentUsage, TierModels } from "../../core/index.ts";
import { AGENT_ENV, isServedTool, MCP_SERVER, placeholder } from "./contract.ts";

export type CliLineEvent =
  | Exclude<AgentEvent, { type: "result" }>
  | {
      type: "final";
      outputs?: Record<string, unknown>;
      summary?: string;
      usage?: AgentUsage;
      error?: string;
    };

export type CliParser = (line: string) => CliLineEvent[];

/** Makes a call's parser. */
export type CliParserFactory = () => CliParser;

/** A command template: see `expandTemplate` in ./adapter.ts. */
export type CommandTemplate = string | (string | string[])[];

export type Preset = {
  cmd: CommandTemplate;
  stdin: boolean;
  parser: CliParserFactory;
  env?: Record<string, string>;
  /** The preset's model for each tier it serves (`agent.tier`); a host's `tiers` win. */
  tiers?: TierModels;
  session?: SessionArgs;
};

/** How a command keeps a conversation from one call to the next (`agent.session`). */
export type SessionArgs = {
  /** The arguments of the call that opens the conversation `{sessionId}`. */
  open: string[];
  /** The arguments of a call that goes on in it. */
  resume: string[];
  /** Arguments of the command that forbid it: left out of a call with a session. */
  without?: string[];
  /** Whether the CLI reports this usage key for the whole conversation, not for the call alone. */
  cumulative?: (key: string) => boolean;
  /** Whether what a failed resume wrote on stderr says the conversation is not there. */
  gone?: (stderr: string) => boolean;
};

/**
 * Claude's models by tier. `edge` has no Claude counterpart (it means a small local or on-device
 * model a host provides): without one, the engine uses the small tier's model and records a note.
 */
export const CLAUDE_TIERS = {
  small: "claude-haiku-5-5",
  normal: "claude-sonnet-5-6",
  big: "claude-opus-5-6",
} as const satisfies TierModels;

/** How long one MCP tool call may take (an `ask` waits for a person): a day. */
const TOOL_TIMEOUT_SECONDS = 24 * 60 * 60;

/** Each non-empty line is text. */
export const textParser: CliParserFactory = () => (line) =>
  line.trim() ? [{ type: "text", text: line }] : [];

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const num = (v: unknown) => (typeof v === "number" ? v : undefined);

/** Usage keys as the engine sums them; absent counts are left out. */
function usageOf(raw: unknown, cost?: unknown): AgentUsage | undefined {
  if (!isObject(raw) && cost === undefined) return undefined;
  const u = isObject(raw) ? raw : {};
  const out: AgentUsage = {};
  const put = (key: string, value: number | undefined) => {
    if (value !== undefined) out[key] = value;
  };
  put("inputTokens", num(u.input_tokens));
  put("outputTokens", num(u.output_tokens));
  put("cacheReadTokens", num(u.cache_read_input_tokens) ?? num(u.cached_input_tokens));
  put("cacheWriteTokens", num(u.cache_creation_input_tokens));
  put("costUsd", num(cost));
  return Object.keys(out).length ? out : undefined;
}

/** Adds claude's per-model usage (`modelUsage`) as `<model>/<key>` counts: which models a call used, and what each cost. */
function withModelUsage(usage: AgentUsage | undefined, raw: unknown): AgentUsage | undefined {
  if (!isObject(raw)) return usage;
  const out: AgentUsage = { ...(usage ?? {}) };
  for (const [model, m] of Object.entries(raw)) {
    if (!isObject(m)) continue;
    const put = (key: string, value: number | undefined) => {
      if (value !== undefined) out[`${model}/${key}`] = value;
    };
    put("inputTokens", num(m.inputTokens));
    put("outputTokens", num(m.outputTokens));
    put("cacheReadTokens", num(m.cacheReadInputTokens));
    put("cacheWriteTokens", num(m.cacheCreationInputTokens));
    put("costUsd", num(m.costUSD));
  }
  return Object.keys(out).length ? out : undefined;
}

function parseJson(line: string): Json | undefined {
  try {
    const value = JSON.parse(line);
    return isObject(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

const textOf = (content: unknown): unknown => {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    const texts = content.filter((c) => isObject(c) && c.type === "text").map((c) => c.text);
    if (texts.length === content.length) return texts.join("");
  }
  return content;
};

/**
 * Claude Code's `--output-format stream-json --verbose`: `assistant` messages (text and
 * `tool_use` blocks), `user` messages (`tool_result` blocks: a tool is reported with its result),
 * and the final `result` (`result` text, `structured_output` with `--json-schema`, `usage`,
 * `total_cost_usd`, `is_error`).
 */
export const claudeParser: CliParserFactory = () => {
  const pending = new Map<string, { name: string; input: unknown }>();
  const counted = new Set<string>();
  return (line) => {
    const msg = parseJson(line);
    if (!msg) return line.trim() ? [{ type: "text", text: line }] : [];
    const out: CliLineEvent[] = [];
    const message = isObject(msg.message) ? msg.message : {};
    const content = Array.isArray(message.content) ? message.content : [];
    if (msg.type === "assistant") {
      for (const block of content) {
        if (!isObject(block)) continue;
        if (block.type === "text" && typeof block.text === "string" && block.text) {
          out.push({ type: "text", text: block.text });
        } else if (block.type === "tool_use" && typeof block.name === "string") {
          if (isServedTool(block.name)) continue;
          pending.set(String(block.id), { name: block.name, input: block.input });
        }
      }
      const id = typeof message.id === "string" ? message.id : undefined;
      const usage = usageOf(message.usage);
      if (usage && id && !counted.has(id)) {
        counted.add(id);
        out.push({ type: "usage", usage });
      }
    } else if (msg.type === "user") {
      for (const block of content) {
        if (!isObject(block) || block.type !== "tool_result") continue;
        const call = pending.get(String(block.tool_use_id));
        if (!call) continue;
        pending.delete(String(block.tool_use_id));
        const result = textOf(block.content);
        out.push({
          type: "tool",
          name: call.name,
          ...(call.input !== undefined ? { input: call.input } : {}),
          ...(block.is_error ? { error: String(result) } : { output: result }),
        });
      }
    } else if (msg.type === "result") {
      const error = msg.is_error
        ? String(msg.result ?? msg.subtype ?? "the agent reported an error")
        : undefined;
      const usage = withModelUsage(usageOf(msg.usage, msg.total_cost_usd), msg.modelUsage);
      out.push({
        type: "final",
        ...(isObject(msg.structured_output) ? { outputs: msg.structured_output } : {}),
        // With --json-schema, `result` only repeats the structured output as JSON.
        ...(typeof msg.result === "string" &&
        msg.result &&
        !error &&
        !isObject(msg.structured_output)
          ? { summary: msg.result }
          : {}),
        ...(usage ? { usage } : {}),
        ...(error ? { error } : {}),
      });
    }
    return out;
  };
};

/**
 * Codex's `exec --json`: `item.completed` items (`agent_message`, `command_execution`,
 * `mcp_tool_call`, `file_change`, `web_search`; `reasoning` is skipped), `turn.completed` with
 * the turn's usage, `turn.failed`. The last agent message is the summary, and its JSON the
 * outputs (`--output-schema` makes it one).
 */
export const codexParser: CliParserFactory = () => {
  let last: string | undefined;
  return (line) => {
    const msg = parseJson(line);
    if (!msg) return line.trim() ? [{ type: "text", text: line }] : [];
    const item = isObject(msg.item) ? msg.item : undefined;
    if (msg.type === "item.completed" && item) {
      switch (item.type) {
        case "agent_message":
          if (typeof item.text !== "string") return [];
          last = item.text;
          return [{ type: "text", text: item.text }];
        case "command_execution": {
          const failed = item.status === "failed" || (num(item.exit_code) ?? 0) !== 0;
          const output = item.aggregated_output;
          return [
            {
              type: "tool",
              name: "shell",
              input: { command: item.command },
              ...(failed
                ? { error: `exit code ${item.exit_code ?? "?"}: ${String(output ?? "")}`.trim() }
                : { output }),
            },
          ];
        }
        case "mcp_tool_call": {
          if (item.server === MCP_SERVER) return [];
          const error = isObject(item.error) ? item.error.message : item.error;
          return [
            {
              type: "tool",
              name: `${String(item.server)}.${String(item.tool)}`,
              ...(item.arguments !== undefined ? { input: item.arguments } : {}),
              ...(error || item.status === "failed"
                ? { error: String(error ?? "failed") }
                : { output: item.result }),
            },
          ];
        }
        case "file_change":
          return [{ type: "tool", name: "file_change", input: { changes: item.changes } }];
        case "web_search":
          return [{ type: "tool", name: "web_search", input: { query: item.query } }];
        default:
          return [];
      }
    }
    if (msg.type === "turn.completed") {
      // Codex counts cached tokens within input_tokens; the engine's inputTokens are net of them.
      const raw = isObject(msg.usage) ? { ...msg.usage } : undefined;
      if (
        raw &&
        typeof raw.input_tokens === "number" &&
        typeof raw.cached_input_tokens === "number"
      ) {
        raw.input_tokens -= raw.cached_input_tokens;
      }
      const usage = usageOf(raw);
      let outputs: Json | undefined;
      if (last !== undefined) outputs = parseJson(last.trim());
      return [
        ...(usage ? [{ type: "usage", usage } as const] : []),
        {
          type: "final",
          ...(outputs ? { outputs } : last ? { summary: last } : {}),
        },
      ];
    }
    if (msg.type === "turn.failed") {
      const error = isObject(msg.error) ? msg.error.message : msg.error;
      return [{ type: "final", error: String(error ?? "the turn failed") }];
    }
    return [];
  };
};

/** The presets: `cliAdapter("claude")`, `cliAdapter({ preset: "codex", … })`. */
export const PRESETS = {
  /**
   * Claude Code in print mode: the prompt on stdin, the call's MCP server only, the state's own
   * tools as the whole built-in set (`--tools`: the others do not exist for the agent, #307), the
   * call's tools allowed (`dontAsk` refuses anything else without asking), structured output by
   * the outputs' schema; the model and effort (`--model`, `--effort`) when the call has them, the
   * tiers' models from `CLAUDE_TIERS`.
   */
  claude: {
    cmd: [
      "claude",
      "-p",
      "--output-format",
      "stream-json",
      "--verbose",
      "--no-session-persistence",
      "--mcp-config",
      placeholder("mcpConfigFile"),
      "--strict-mcp-config",
      "--tools",
      placeholder("ownTools"),
      "--allowedTools",
      placeholder("allowedTools"),
      "--permission-mode",
      "dontAsk",
      ["--model", placeholder("model")],
      ["--effort", placeholder("effort")],
      ["--append-system-prompt", placeholder("system")],
      "--json-schema",
      placeholder("outputsSchema"),
    ],
    stdin: true,
    parser: claudeParser,
    env: { MCP_TOOL_TIMEOUT: String(TOOL_TIMEOUT_SECONDS * 1000) },
    tiers: CLAUDE_TIERS,
    session: {
      open: ["--session-id", placeholder("sessionId")],
      resume: ["--resume", placeholder("sessionId")],
      without: ["--no-session-persistence"],
      // `total_cost_usd` and `modelUsage` count from the conversation's start; `usage` is the call's
      cumulative: (key) => key === "costUsd" || key.includes("/"),
      gone: (stderr) => /no conversation found/i.test(stderr),
    },
  },
  /**
   * Codex non-interactive: the prompt on stdin (`-`), writes allowed in its directory only, the
   * call's MCP server by `-c` overrides (the token from its environment), the final message by
   * the outputs' schema; the effort as `model_reasoning_effort`. Codex has no tier models: a host
   * gives them (`tiers`).
   */
  codex: {
    cmd: [
      "codex",
      "exec",
      "--json",
      "--skip-git-repo-check",
      "--ephemeral",
      "--sandbox",
      "workspace-write",
      "-C",
      placeholder("dir"),
      ["-m", placeholder("model")],
      ["-c", `model_reasoning_effort="${placeholder("effort")}"`],
      "--output-schema",
      placeholder("outputsSchemaFile"),
      "-c",
      'approval_policy="never"',
      "-c",
      `mcp_servers.${MCP_SERVER}.url="${placeholder("mcpUrl")}"`,
      "-c",
      `mcp_servers.${MCP_SERVER}.bearer_token_env_var="${AGENT_ENV.mcpToken}"`,
      "-c",
      `mcp_servers.${MCP_SERVER}.tool_timeout_sec=${TOOL_TIMEOUT_SECONDS}`,
      "-c",
      // without it, `approval_policy="never"` refuses every MCP tool call
      `mcp_servers.${MCP_SERVER}.default_tools_approval_mode="approve"`,
      "-",
    ],
    stdin: true,
    parser: codexParser,
  },
} satisfies Record<string, Preset>;

export type PresetName = keyof typeof PRESETS;
