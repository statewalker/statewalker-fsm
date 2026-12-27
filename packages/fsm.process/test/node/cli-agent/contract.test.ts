// The names and shapes CLI agents depend on (decided on statewalker/statewalker-root#660): a change
// here changes what agent configurations and custom `cmd:` templates must use.
import { describe, expect, it } from "vitest";
import {
  AGENT_ENV,
  encodeMcpConfig,
  isServedTool,
  MCP_SERVER,
  mcpToolName,
  PLACEHOLDERS,
  SUBMIT_TOOL,
} from "../../../src/node/cli-agent/contract.ts";

describe("the CLI agent contract", () => {
  it("names the MCP server, the outputs tool and the environment", () => {
    expect(MCP_SERVER).toBe("fsm");
    expect(SUBMIT_TOOL).toBe("submit_outputs");
    expect(AGENT_ENV).toEqual({
      mcpUrl: "FSM_MCP_URL",
      mcpToken: "FSM_MCP_TOKEN",
      dir: "FSM_AGENT_DIR",
    });
    expect(mcpToolName("ask")).toBe("mcp__fsm__ask");
    expect(isServedTool("mcp__fsm__ask")).toBe(true);
    expect(isServedTool("mcp__other__ask")).toBe(false);
  });

  it("lists the cmd: placeholders", () => {
    expect(PLACEHOLDERS).toEqual([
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
    ]);
  });

  it("writes Claude Code's MCP configuration of the call's server", () => {
    expect(JSON.parse(encodeMcpConfig("http://127.0.0.1:1/mcp", "t"))).toEqual({
      mcpServers: {
        fsm: {
          type: "http",
          url: "http://127.0.0.1:1/mcp",
          headers: { Authorization: "Bearer t" },
        },
      },
    });
  });
});
