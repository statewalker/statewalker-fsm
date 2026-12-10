// The MCP endpoint of a CLI agent call: the call's tool set served over MCP's Streamable HTTP
// transport, JSON responses only (no SSE stream: the tools never call the client back), on
// 127.0.0.1 behind a random bearer token, for the length of the call. Hand-rolled: the agent CLIs
// need only initialize, ping, tools/list and tools/call, which spares a dependency.
import { randomBytes, randomUUID } from "node:crypto";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import type { AgentTool } from "../../agents/index.ts";
import { authorization } from "./contract.ts";

/** The protocol versions this endpoint speaks; the newest answers any other. */
const VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];

/** A tool call the endpoint served: its output, or the error it failed with. */
export type McpToolCall = { name: string; input: unknown; output?: unknown; error?: string };

export type McpEndpoint = {
  /** `http://127.0.0.1:<port>/mcp`. */
  url: string;
  /** The bearer token every request must carry (`Authorization: Bearer <token>`). */
  token: string;
  /** Aborts the running tool calls and stops listening. */
  close(): Promise<void>;
};

export type ServeMcpOptions = {
  /** Told of every tool call once it is done. */
  onCall?(call: McpToolCall): void;
  /** The server's name in `initialize` (`fsm-process`). */
  name?: string;
};

type Request = { jsonrpc: "2.0"; id?: string | number | null; method?: string; params?: unknown };
type Reply = { jsonrpc: "2.0"; id: string | number | null } & (
  | { result: unknown }
  | { error: { code: number; message: string } }
);

class RpcError extends Error {
  constructor(
    readonly code: number,
    message: string,
  ) {
    super(message);
  }
}

const textOf = (output: unknown) =>
  typeof output === "string" ? output : (JSON.stringify(output) ?? "null");

const messageOf = (error: unknown) => (error as Error)?.message ?? String(error);

/** Serves `tools` over MCP until `close()`. */
export async function serveMcp(
  tools: AgentTool[],
  options: ServeMcpOptions = {},
): Promise<McpEndpoint> {
  const token = randomBytes(24).toString("base64url");
  const byName = new Map(tools.map((t) => [t.name, t]));
  const closing = new AbortController();

  async function handle(request: Request): Promise<unknown> {
    const params = (request.params ?? {}) as Record<string, unknown>;
    switch (request.method) {
      case "initialize": {
        const asked = params.protocolVersion;
        return {
          protocolVersion:
            typeof asked === "string" && VERSIONS.includes(asked) ? asked : VERSIONS[0],
          capabilities: { tools: {} },
          serverInfo: { name: options.name ?? "fsm-process", version: "0.0.0" },
        };
      }
      case "ping":
        return {};
      case "tools/list":
        return {
          tools: tools.map((t) => ({
            name: t.name,
            description: t.description,
            inputSchema: t.inputSchema,
          })),
        };
      case "tools/call": {
        const name = params.name;
        const tool = typeof name === "string" ? byName.get(name) : undefined;
        if (!tool) throw new RpcError(-32602, `unknown tool: ${String(name)}`);
        const input = (params.arguments ?? {}) as Record<string, unknown>;
        try {
          const output = await tool.run(input, { signal: closing.signal });
          options.onCall?.({ name: tool.name, input, output });
          return { content: [{ type: "text", text: textOf(output) }] };
        } catch (error) {
          options.onCall?.({ name: tool.name, input, error: messageOf(error) });
          return { content: [{ type: "text", text: messageOf(error) }], isError: true };
        }
      }
      default:
        throw new RpcError(-32601, `method not found: ${String(request.method)}`);
    }
  }

  /** The reply to one message; none for a notification (no id) or a client's response. */
  async function reply(message: unknown): Promise<Reply | undefined> {
    const request = message as Request;
    if (!request || typeof request !== "object" || typeof request.method !== "string") {
      if (request && typeof request === "object" && "id" in request) return undefined;
      return { jsonrpc: "2.0", id: null, error: { code: -32600, message: "invalid request" } };
    }
    if (request.id === undefined) return undefined;
    try {
      return { jsonrpc: "2.0", id: request.id, result: await handle(request) };
    } catch (error) {
      const code = error instanceof RpcError ? error.code : -32603;
      return { jsonrpc: "2.0", id: request.id, error: { code, message: messageOf(error) } };
    }
  }

  const send = (res: ServerResponse, status: number, body?: unknown, extra = {}) => {
    const headers: Record<string, string> = { ...extra };
    if (body !== undefined) headers["content-type"] = "application/json";
    res.writeHead(status, headers);
    res.end(body === undefined ? undefined : JSON.stringify(body));
  };

  async function onRequest(req: IncomingMessage, res: ServerResponse) {
    if (req.url?.split("?")[0] !== "/mcp") return send(res, 404);
    if (req.headers.authorization !== authorization(token)) return send(res, 401);
    if (req.method === "DELETE") return send(res, 200);
    if (req.method !== "POST") return send(res, 405, undefined, { allow: "POST, DELETE" });
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(chunk as Buffer);
    let message: unknown;
    try {
      message = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    } catch {
      return send(res, 400, {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: "parse error" },
      });
    }
    const batch = Array.isArray(message);
    const messages: unknown[] = batch ? (message as unknown[]) : [message];
    const replies = (await Promise.all(messages.map(reply))).filter(
      (r): r is Reply => r !== undefined,
    );
    const initialize = messages.some((m) => (m as Request)?.method === "initialize");
    const headers = initialize ? { "mcp-session-id": randomUUID() } : {};
    if (!replies.length) return send(res, 202, undefined, headers);
    send(res, 200, batch ? replies : replies[0], headers);
  }

  const server = createServer((req, res) => {
    onRequest(req, res).catch(() => {
      if (!res.headersSent) send(res, 500);
      else res.destroy();
    });
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve());
  });
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}/mcp`,
    token,
    async close() {
      closing.abort(new Error("the agent call has ended"));
      await new Promise<void>((resolve) => {
        server.close(() => resolve());
        server.closeAllConnections();
      });
    },
  };
}
