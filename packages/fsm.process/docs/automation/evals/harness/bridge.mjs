// The operations as tools of an MCP server over stdio, for the agent's side: each call goes to the run's own fakes.
import { createInterface } from "node:readline";

const url = process.env.WORLD_URL;
const connectors = JSON.parse(process.env.OPERATIONS);
const tools = connectors.flatMap((c) =>
  Object.entries(c.operations).map(([id, op]) => {
    const keyed = op.repeat === "key";
    return {
      name: `${c.system}_${id}`,
      description: `${c.description} ${op.description}${
        op.errors
          ? ` Refusals: ${Object.entries(op.errors)
              .map(([k, v]) => `${k} (${v})`)
              .join("; ")}`
          : ""
      }`,
      inputSchema: keyed
        ? {
            ...op.input,
            properties: {
              ...op.input.properties,
              key: {
                type: "string",
                description:
                  "A key of your own for this call: the same key again does nothing twice.",
              },
            },
          }
        : op.input,
    };
  }),
);
tools.push({
  name: "people_ask",
  description:
    "Sends a question to a person, by their first name in small letters. It returns at once: rest, and you are woken when they answer. People answer only what they are asked with this tool.",
  inputSchema: {
    type: "object",
    required: ["to", "question"],
    properties: { to: { type: "string" }, question: { type: "string" } },
  },
});
const send = (m) => process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", ...m })}\n`);
createInterface({ input: process.stdin }).on("line", async (line) => {
  const m = JSON.parse(line);
  if (m.method === "initialize")
    return send({
      id: m.id,
      result: {
        protocolVersion: m.params.protocolVersion,
        capabilities: { tools: {} },
        serverInfo: { name: "work", version: "1" },
      },
    });
  if (m.method === "tools/list") return send({ id: m.id, result: { tools } });
  if (m.method === "ping") return send({ id: m.id, result: {} });
  if (m.method !== "tools/call") return;
  const { name, arguments: given = {} } = m.params;
  const { key, ...input } = given;
  const isKeyed = !!connectors.find((c) => name.startsWith(`${c.system}_`))?.operations[
    name.slice(name.indexOf("_") + 1)
  ];
  const body = JSON.stringify({
    operation: name.replace("_", "."),
    input: isKeyed ? input : given,
    key,
  });
  const r = await fetch(url, { method: "POST", body }).then(
    (x) => x.json(),
    (e) => ({ error: String(e) }),
  );
  send({
    id: m.id,
    result: {
      content: [{ type: "text", text: JSON.stringify(r) }],
      isError: !!r.error || r.status === "refused",
    },
  });
});
