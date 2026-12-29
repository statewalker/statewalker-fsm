// try.mjs of the script's kit: the script on the example answers, with every call printed. No case is known here.
import { existsSync, readFileSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { withStandard } from "../../engine/standard.ts";
import { asJob, faults } from "../../frame/frame.ts";
import type { Json } from "../cases.ts";
import { iso } from "./side.ts";
import { durable } from "./steps.ts";

const opt: Record<string, string[]> = {};
for (let i = 2; i < process.argv.length; i += 2) {
  const name = process.argv[i].slice(2);
  opt[name] = [...(opt[name] ?? []), process.argv[i + 1] ?? ""];
}
const pairs = (k: string) =>
  Object.fromEntries(
    (opt[k] ?? []).map((x) => [x.slice(0, x.indexOf("=")), x.slice(x.indexOf("=") + 1)]),
  );
const [set, refuse, answer] = [pairs("set"), pairs("refuse"), pairs("answer")];
const once = { fail: [...(opt.fail ?? [])], lost: [...(opt.lost ?? [])] };
const connectors = JSON.parse(readFileSync("operations.json", "utf8"));
const event = JSON.parse(readFileSync("event.json", "utf8"));
let now = Date.parse("2026-03-02T09:00:00Z");
const say = (x: string) => console.log(`${iso(now)}  ${x}`);
const take = (l: string[], x: string) => (l.includes(x) ? !!l.splice(l.indexOf(x), 1) : false);
const transport = withStandard(
  async ({ operation }) => {
    const [s, id] = operation.split(".");
    const op = connectors.find((c: Json) => c.system === s)?.operations[id];
    if (!op)
      return {
        status: "refused",
        code: "no_operation",
        message: `there is no operation ${operation}`,
      };
    if (refuse[operation])
      return { status: "refused", code: refuse[operation], message: refuse[operation] };
    if (opt.down?.includes(operation) || take(once.fail, operation))
      throw new Error("connection refused");
    if (take(once.lost, operation)) throw new Error("timed out");
    return {
      status: "ok",
      output: set[operation] ? JSON.parse(set[operation]) : op.example.output,
    };
  },
  () => now,
);
const due: { type: string; payload: Json }[] = [];
let n = 0;
const env = {
  now: () => now,
  async call(operation: string, input: Json, more: { key?: string } = {}) {
    const a = await transport({
      operation,
      input: JSON.parse(JSON.stringify(input ?? {})),
      key: more.key ?? "",
      signal: new AbortController().signal,
    }).catch((e) => {
      say(`${operation} ${JSON.stringify(input)} → no answer`);
      throw Object.assign(new Error(e.message), { kind: "unknown" });
    });
    say(
      `${operation} ${JSON.stringify(input)} → ${JSON.stringify(a.status === "ok" ? a.output : a)}`,
    );
    if (a.status === "ok") return a.output;
    throw Object.assign(new Error((a as Json).message), { kind: a.status, ...a });
  },
  async ask(to: string, question: string) {
    const id = `ask-${++n}`;
    say(`asks ${to}: ${question}`);
    const x = answer[to];
    if (x)
      due.push({
        type: id,
        payload:
          x === "yes" || x === "no" ? { yes: x === "yes", text: "The reason." } : { text: x },
      });
    return id;
  },
  async ai({ prompt }: { prompt: string }) {
    say(`AI: ${prompt.slice(0, 200)}… → ${opt.ai?.[0] ?? "nothing: give --ai"}`);
    if (!opt.ai) throw new Error("give --ai <JSON> to say what the AI answers");
    return JSON.parse(opt.ai[0]);
  },
};
let run: Json;
if (existsSync("frame.json")) {
  const frame = JSON.parse(readFileSync("frame.json", "utf8"));
  const steps = await import(pathToFileURL(resolve("steps.mjs")).href);
  const wrong = faults(frame, Object.keys(steps));
  if (wrong.length) {
    console.log(`frame.json has faults:\n${wrong.map((x) => `- ${x}`).join("\n")}`);
    process.exit(1);
  }
  run = asJob(frame, steps);
} else run = (await import(pathToFileURL(resolve("automation.mjs")).href)).default;
rmSync(".journal.json", { force: true });
const d = durable({ run, event, env, file: ".journal.json", now: () => now });
for (let i = 0; i < 500 && !d.end(); i++) {
  await d.pass();
  if (d.end()) break;
  if (due.length) for (const e of due.splice(0)) (now += 3600_000), d.send(e.type, e.payload);
  else if (d.wake() !== undefined) now = Math.max(now, d.wake()!);
  else break;
}
say(d.end() ?? "it waits for ever");
process.exit(0);
