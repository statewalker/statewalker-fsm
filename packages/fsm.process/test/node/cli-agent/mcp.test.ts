// The MCP endpoint a CLI agent call serves its tool set on: Streamable HTTP with JSON responses,
// on 127.0.0.1, behind a bearer token, for the length of the call.
import { afterEach, describe, expect, it } from "vitest";
import type { AgentTool } from "../../../src/agents/index.ts";
import { type McpEndpoint, serveMcp } from "../../../src/node/cli-agent/mcp.ts";

const echo: AgentTool = {
  name: "echo",
  description: "Returns its input.",
  inputSchema: { type: "object", properties: { text: { type: "string" } } },
  run: async (input) => input,
};
const fails: AgentTool = {
  name: "fails",
  description: "Always fails.",
  inputSchema: { type: "object" },
  run: async () => {
    throw new Error("no luck");
  },
};

let endpoint: McpEndpoint | undefined;
afterEach(async () => {
  await endpoint?.close();
  endpoint = undefined;
});

async function rpc(
  ep: McpEndpoint,
  body: unknown,
  headers: Record<string, string> = { authorization: `Bearer ${ep.token}` },
) {
  const res = await fetch(ep.url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      ...headers,
    },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, headers: res.headers, body: text ? JSON.parse(text) : undefined };
}

describe("serveMcp", () => {
  it("answers initialize with the tools capability and a session id", async () => {
    endpoint = await serveMcp([echo]);
    expect(endpoint.url).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/mcp$/);
    const res = await rpc(endpoint, {
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "t" } },
    });
    expect(res.status).toBe(200);
    expect(res.headers.get("mcp-session-id")).toBeTruthy();
    expect(res.body).toMatchObject({
      jsonrpc: "2.0",
      id: 1,
      result: { protocolVersion: "2025-03-26", capabilities: { tools: {} } },
    });
    expect(res.body.result.serverInfo.name).toBeTruthy();
  });

  it("answers an unknown protocol version with its own", async () => {
    endpoint = await serveMcp([]);
    const res = await rpc(endpoint, {
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "1999-01-01", capabilities: {} },
    });
    expect(res.body.result.protocolVersion).toBe("2025-06-18");
  });

  it("accepts notifications with 202 and no body", async () => {
    endpoint = await serveMcp([]);
    const res = await rpc(endpoint, { jsonrpc: "2.0", method: "notifications/initialized" });
    expect(res.status).toBe(202);
    expect(res.body).toBeUndefined();
  });

  it("lists the tools with their input schemas", async () => {
    endpoint = await serveMcp([echo, fails]);
    const res = await rpc(endpoint, { jsonrpc: "2.0", id: 2, method: "tools/list" });
    expect(res.body.result.tools).toEqual([
      { name: "echo", description: "Returns its input.", inputSchema: echo.inputSchema },
      { name: "fails", description: "Always fails.", inputSchema: { type: "object" } },
    ]);
  });

  it("calls a tool: its output as JSON text, a failure as an error result", async () => {
    const calls: unknown[] = [];
    endpoint = await serveMcp([echo, fails], {
      onCall: (call) => calls.push(call),
    });
    const ok = await rpc(endpoint, {
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: { name: "echo", arguments: { text: "hi" } },
    });
    expect(ok.body.result).toEqual({ content: [{ type: "text", text: '{"text":"hi"}' }] });
    const bad = await rpc(endpoint, {
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: { name: "fails", arguments: {} },
    });
    expect(bad.body.result).toEqual({
      content: [{ type: "text", text: "no luck" }],
      isError: true,
    });
    expect(calls).toEqual([
      { name: "echo", input: { text: "hi" }, output: { text: "hi" } },
      { name: "fails", input: {}, error: "no luck" },
    ]);
  });

  it("returns a string output as is", async () => {
    endpoint = await serveMcp([{ ...echo, run: async () => "plain" }]);
    const res = await rpc(endpoint, {
      jsonrpc: "2.0",
      id: 5,
      method: "tools/call",
      params: { name: "echo", arguments: {} },
    });
    expect(res.body.result.content).toEqual([{ type: "text", text: "plain" }]);
  });

  it("refuses an unknown tool and an unknown method", async () => {
    endpoint = await serveMcp([echo]);
    const tool = await rpc(endpoint, {
      jsonrpc: "2.0",
      id: 6,
      method: "tools/call",
      params: { name: "nope", arguments: {} },
    });
    expect(tool.body.error.code).toBe(-32602);
    const method = await rpc(endpoint, { jsonrpc: "2.0", id: 7, method: "resources/list" });
    expect(method.body.error.code).toBe(-32601);
    const ping = await rpc(endpoint, { jsonrpc: "2.0", id: 8, method: "ping" });
    expect(ping.body).toEqual({ jsonrpc: "2.0", id: 8, result: {} });
  });

  it("answers a batch with an array", async () => {
    endpoint = await serveMcp([echo]);
    const res = await rpc(endpoint, [
      { jsonrpc: "2.0", id: 1, method: "ping" },
      { jsonrpc: "2.0", method: "notifications/initialized" },
      { jsonrpc: "2.0", id: 2, method: "ping" },
    ]);
    expect(res.body).toEqual([
      { jsonrpc: "2.0", id: 1, result: {} },
      { jsonrpc: "2.0", id: 2, result: {} },
    ]);
  });

  it("refuses requests without the token, and GET", async () => {
    endpoint = await serveMcp([echo]);
    const res = await rpc(endpoint, { jsonrpc: "2.0", id: 1, method: "ping" }, {});
    expect(res.status).toBe(401);
    const wrong = await rpc(
      endpoint,
      { jsonrpc: "2.0", id: 1, method: "ping" },
      { authorization: "Bearer nope" },
    );
    expect(wrong.status).toBe(401);
    const get = await fetch(endpoint.url, {
      headers: { authorization: `Bearer ${endpoint.token}` },
    });
    expect(get.status).toBe(405);
  });

  it("answers malformed JSON with a parse error", async () => {
    endpoint = await serveMcp([echo]);
    const res = await fetch(endpoint.url, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${endpoint.token}` },
      body: "{",
    });
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe(-32700);
  });

  it("aborts running tools and stops listening when closed", async () => {
    let seen: AbortSignal | undefined;
    const slow: AgentTool = {
      ...echo,
      name: "slow",
      run: (_input, { signal }) => {
        seen = signal;
        return new Promise((_, reject) =>
          signal.addEventListener("abort", () => reject(signal.reason)),
        );
      },
    };
    const ep = await serveMcp([slow]);
    const pending = rpc(ep, {
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "slow", arguments: {} },
    }).catch(() => undefined);
    while (!seen) await new Promise((r) => setTimeout(r, 5));
    await ep.close();
    expect(seen.aborted).toBe(true);
    await pending;
    await expect(rpc(ep, { jsonrpc: "2.0", id: 2, method: "ping" })).rejects.toThrow();
  });
});
