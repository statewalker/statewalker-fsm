// What code may call: the operations of outside systems, as data (a connector), and two readers that make them from
// what a system already publishes: an OpenAPI document, or an MCP server's list of tools. No secret is ever here: the
// host adds keys in its transport.
import { validateSchema } from "../../from-description-to-run/formalize3/compiler/schema-check.ts";

// biome-ignore lint/suspicious/noExplicitAny: JSON of any shape
type Json = any;

/**
 * What may be done when nobody knows whether a call arrived (it timed out, or the host stopped in the middle):
 * - `safe`: call again, a second call changes nothing;
 * - `key`: call again with the same key, by which the system knows the call;
 * - `find`: ask another operation whether it happened, and call again only when it did not;
 * - `never`: nobody can tell: the step sends `unsure`.
 */
export type Repeat = "safe" | "key" | "find" | "never";

export type Operation = {
  description: string;
  input: Json;
  output: Json;
  effect: "read" | "write";
  /** Default: `safe` for a read, `never` for a write. */
  repeat?: Repeat;
  /** For `repeat: "find"`: expressions over `input` and `result`; `found` tells whether it happened, `output` what it gave. */
  find?: { operation: string; input: Record<string, string>; found: string; output: string };
  /** The refusals the system names, each code with what it means. */
  errors?: Record<string, string>;
  /** A call and its answer: the stand-ins of the tests play the answer. */
  example?: { input?: Json; output: Json };
};

export type Connector = {
  system: string;
  description?: string;
  /** The pace the system allows, for a step that calls it once for each item. */
  limits?: { perSecond?: number; atOnce?: number };
  operations: Record<string, Operation>;
};

export type Operations = {
  connectors: Connector[];
  /** An operation by its full name, `<system>.<operation>`. */
  get(name: string): (Operation & { name: string; system: string; repeat: Repeat }) | undefined;
  names(): string[];
};

export const repeatOf = (o: Operation): Repeat =>
  o.repeat ?? (o.effect === "read" ? "safe" : "never");

export function operationsOf(connectors: Connector[]): Operations {
  const all = new Map<string, NonNullable<ReturnType<Operations["get"]>>>(
    connectors.flatMap((c) =>
      Object.entries(c.operations).map(
        ([id, o]) =>
          [
            `${c.system}.${id}`,
            { ...o, name: `${c.system}.${id}`, system: c.system, repeat: repeatOf(o) },
          ] as const,
      ),
    ),
  );
  return { connectors, get: (name) => all.get(name), names: () => [...all.keys()] };
}

/** What is wrong with connectors, one line each. */
export function connectorProblems(connectors: Connector[]): string[] {
  const out: string[] = [];
  const ops = operationsOf(connectors);
  for (const name of ops.names()) {
    const o = ops.get(name)!;
    if (!["read", "write"].includes(o.effect)) out.push(`${name}: effect is read or write`);
    if (o.input?.type !== "object") out.push(`${name}: the input is an object`);
    if (o.repeat === "find" && !o.find) out.push(`${name}: repeat "find" needs find`);
    if (o.find && ops.get(o.find.operation)?.effect !== "read")
      out.push(`${name}: find asks ${o.find.operation}, which is no operation that reads`);
    if (o.example) out.push(...misfit(o.output, o.example.output, `${name}: example.output`));
  }
  return out;
}

/** Where a value does not fit a schema, one line each. */
export function misfit(schema: Json, value: unknown, at: string): string[] {
  if (!schema) return [];
  return validateSchema(schema, value).map((x) => x.replace(/^model/, at));
}

/** `$ref`s of a document written out, so that a schema stands alone. */
function inline(doc: Json, s: Json, depth = 0): Json {
  if (!s || typeof s !== "object" || depth > 12) return s;
  if (Array.isArray(s)) return s.map((x) => inline(doc, x, depth + 1));
  if (typeof s.$ref === "string") {
    const at = s.$ref
      .replace(/^#\//, "")
      .split("/")
      .reduce((x: Json, k: string) => x?.[k], doc);
    return inline(doc, at, depth + 1);
  }
  return Object.fromEntries(Object.entries(s).map(([k, v]) => [k, inline(doc, v, depth + 1)]));
}

const jsonOf = (x: Json) => x?.content?.["application/json"]?.schema;

/**
 * The operations of an OpenAPI 3 document: parameters and an object body become one input, the first good JSON answer
 * the output. What a system says of repeating is not in OpenAPI, so it is guessed from the method (PUT and DELETE:
 * `safe`; POST with an `Idempotency-Key` header: `key`; any other write: `never`), and `x-automation` corrects it.
 */
export function fromOpenApi(system: string, doc: Json): Connector {
  const operations: Record<string, Operation> = {};
  for (const [path, item] of Object.entries<Json>(doc.paths ?? {}))
    for (const method of ["get", "put", "post", "delete", "patch"]) {
      const op = item[method];
      if (!op) continue;
      const properties: Json = {};
      const required: string[] = [];
      let keyed = false;
      for (const p of inline(doc, [...(item.parameters ?? []), ...(op.parameters ?? [])])) {
        if (p.in === "header") {
          keyed ||= /^idempotency-key$/i.test(p.name);
          continue;
        }
        properties[p.name] = {
          ...p.schema,
          ...(p.description ? { description: p.description } : {}),
        };
        if (p.required) required.push(p.name);
      }
      const body = inline(doc, jsonOf(inline(doc, op.requestBody)));
      if (body?.type === "object") {
        Object.assign(properties, body.properties);
        required.push(...(body.required ?? []));
      }
      const good = Object.keys(op.responses ?? {}).find((c) => /^2/.test(c));
      const errors: Record<string, string> = {};
      for (const [code, r] of Object.entries<Json>(op.responses ?? {}))
        if (/^4/.test(code)) errors[`http_${code}`] = inline(doc, r)?.description ?? code;
      const read = method === "get";
      const id = (op.operationId ?? `${method}${path}`).replace(/[^A-Za-z0-9]+/g, "_");
      operations[id] = {
        description: op.summary ?? op.description ?? id,
        input: { type: "object", ...(required.length ? { required } : {}), properties },
        output: (good && inline(doc, jsonOf(inline(doc, op.responses[good])))) ?? {
          type: "object",
        },
        effect: read ? "read" : "write",
        repeat: read || method === "put" || method === "delete" ? "safe" : keyed ? "key" : "never",
        ...(Object.keys(errors).length ? { errors } : {}),
        ...op["x-automation"],
      };
    }
  return { system, description: doc.info?.title, operations };
}

/** The operations of an MCP server's tools: its hints say what reads and what may be repeated (hints, so check them). */
export function fromMcp(system: string, tools: Json[]): Connector {
  const operations: Record<string, Operation> = {};
  for (const t of tools) {
    const read = t.annotations?.readOnlyHint === true;
    operations[t.name.replace(/[^A-Za-z0-9]+/g, "_")] = {
      description: t.description ?? t.title ?? t.name,
      input: t.inputSchema,
      output: t.outputSchema ?? { type: "object" },
      effect: read ? "read" : "write",
      repeat: read || t.annotations?.idempotentHint === true ? "safe" : "never",
    };
  }
  return { system, operations };
}
