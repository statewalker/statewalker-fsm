// One call of the claude CLI: no tools but those given, no settings of this machine, no account of anybody.
import { spawn } from "node:child_process";
import type { Json } from "../cases.ts";
import type { Costs } from "./side.ts";

export function claude(
  prompt: string,
  o: {
    cwd: string;
    model: string;
    schema?: Json;
    args?: string[];
    costs: Costs;
    before?: { usd: number };
    signal?: AbortSignal;
  },
) {
  const { GH_TOKEN: _a, GITHUB_TOKEN: _b, ...env } = process.env;
  // biome-ignore format: a flag and its value on one line
  const args = ["-p", "--model", o.model, "--permission-mode", "dontAsk", "--strict-mcp-config", "--setting-sources", "", "--output-format", "json", ...(o.schema ? ["--json-schema", JSON.stringify(o.schema)] : []), ...(o.args ?? [])];
  return new Promise<{ value: Json; text: string }>((done, fail) => {
    const p = spawn("claude", args, { cwd: o.cwd, env });
    let said = "";
    let err = "";
    o.signal?.addEventListener("abort", () => p.kill("SIGKILL"));
    p.stdout.on("data", (b) => {
      said += b;
    });
    p.stderr.on("data", (b) => {
      err += b;
    });
    p.on("close", () => {
      if (o.signal?.aborted) return fail(new Error("stopped"));
      try {
        const r = [JSON.parse(said)].flat().find((x: Json) => x.type === "result");
        // a resumed session reports the cost of all its calls so far
        const before = o.before?.usd ?? 0;
        o.costs.usd += r.total_cost_usd >= before ? r.total_cost_usd - before : r.total_cost_usd;
        if (o.before) o.before.usd = r.total_cost_usd;
        o.costs.calls++;
        o.costs.input +=
          (r.usage?.input_tokens ?? 0) +
          (r.usage?.cache_read_input_tokens ?? 0) +
          (r.usage?.cache_creation_input_tokens ?? 0);
        o.costs.output += r.usage?.output_tokens ?? 0;
        if (r.is_error) throw new Error(`${r.subtype}: ${String(r.result).slice(0, 300)}`);
        done({ value: r.structured_output, text: r.result ?? "" });
      } catch (e) {
        fail(new Error(`${(e as Error).message}: ${said.slice(-300)} ${err.slice(-300)}`));
      }
    });
    p.stdin.end(prompt);
  });
}
