// What a CLI agent sees of the engine: the one definition of every name and shape agent
// programs, presets and `cmd:` templates depend on (decided on statewalker/statewalker-root#660).
// Everything else imports them from here.
import type { JsonSchema } from "../../core/index.ts";

/** The MCP server the call's tools are served as. */
export const MCP_SERVER = "fsm";

/** The tool the agent gives its outputs with. */
export const SUBMIT_TOOL = "submit_outputs";

/** The environment variables the agent gets. */
export const AGENT_ENV = {
  /** The MCP endpoint's URL. */
  mcpUrl: "FSM_MCP_URL",
  /** The bearer token every MCP request carries. */
  mcpToken: "FSM_MCP_TOKEN",
  /** The agent's working directory. */
  dir: "FSM_AGENT_DIR",
} as const;

/** The placeholders of a `cmd:` template. */
export const PLACEHOLDERS = [
  "prompt",
  "promptFile",
  "system",
  "systemFile",
  "model",
  "effort",
  "dir",
  "mcpUrl",
  "mcpConfigFile",
  "outputsSchema",
  "outputsSchemaFile",
  "allowedTools",
  "ownTools",
  "sessionId",
] as const;
export type Placeholder = (typeof PLACEHOLDERS)[number];

export const isPlaceholder = (name: string): name is Placeholder =>
  (PLACEHOLDERS as readonly string[]).includes(name);

/** A placeholder as a template writes it: `{name}`. */
export const placeholder = (name: Placeholder) => `{${name}}`;

/** Finds the placeholders in a template argument (group 1: the name). */
export const placeholderPattern = () => /\{([A-Za-z]+)\}/g;

/** A served tool's name as Claude Code lists it: `mcp__fsm__<tool>`. */
export const mcpToolName = (tool: string) => `mcp__${MCP_SERVER}__${tool}`;

/** Whether a Claude Code tool name is one of the call's served tools. */
export const isServedTool = (name: string) => name.startsWith(mcpToolName(""));

/** The `Authorization` header every request to the MCP endpoint carries. */
export const authorization = (token: string) => `Bearer ${token}`;

/** The `{mcpConfigFile}` content: Claude Code's MCP configuration of the call's server. */
export function encodeMcpConfig(url: string, token: string): string {
  return JSON.stringify({
    mcpServers: {
      [MCP_SERVER]: { type: "http", url, headers: { Authorization: authorization(token) } },
    },
  });
}

/** The `{outputsSchema}` and `{outputsSchemaFile}` content: the outputs' JSON Schema. */
export const encodeOutputsSchema = (schema: JsonSchema, options: { pretty?: boolean } = {}) =>
  JSON.stringify(schema, null, options.pretty ? 2 : undefined);
