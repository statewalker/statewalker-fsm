// The fixed stand-in player: copied verbatim to <Name>/lib/standins.ts. It plays the rows of
// <Name>/scripted/standins.json for each agent state; <Name>/scripted/index.ts names the states
// (`export const Draft = play("Draft");`, one line each, since stand-ins are found by export name).
//
//   { "<State>": [ { "when"?, "attempt"?, "ask"?, "files"?, "outputs", "summary"?, "fail"? } ] }
// (the same shape in scripted/standins.gen.json, the generated paths' rows, tried before the hand rows)
//
// The first row that applies is played:
// - when: { <input variable>: <matcher>, "reason": <matcher>, "file:<path>": <matcher> }, every entry
//   holding. An input variable is the state's own or one an ancestor (a composite, the root) declares,
//   as the prompt's "Where this state sits" shows it to the agent. A matcher is a value (equal as JSON), { "contains": text }, { "matches": regex } or
//   { "absent": true }; "path" is the path check.sh runs (its file name, $CHECK_PATH). "reason" is how the previous visit ended (a check's send-back, a person's
//   comment), else why the state was entered; "file:<path>" a file of the run's folder; "instance" the
//   process instance the state runs in ("root", "root.2" for the root's second child).
// - attempt: the visit number (1 on the first visit, 2 after one send-back).
// - ask: questions put to a person through the agent's ask tool, in order ({ message, schema? });
//   the paths answer them as agent-ask-1, agent-ask-2…
// - files: { <path>: text } written; outputs: the variables returned (event included); fail: the
//   agent could not work (a resource missing): the call throws this text.
// Strings in files, outputs and ask may hold {{inputs.<name>…}}, {{ask.<n>.<field>…}} (the n-th
// answer, from 0: { action, value }), {{reason}} and {{visit}}; a string that is one {{…}} alone
// takes the value as it is (a list, a number).
// scripted/standins.gen.json: the rows `check.sh --static --paths` generates, each gated to the generated paths that
// play it (`"when": { "path": { "matches": "^(gen-…)$" } }`); kept apart so that a session rewriting standins.json
// never loses them (check.sh writes `{}` when there is none). Read after the hand rows, played first: no hand path
// matches their gate, and a generated path finds its own rows before a hand row that would also apply.
// Its key "$given" is no state: { <path>: { "<instance>/<State>#<visit>": { <input>: <value> } } }, what the agent must be
// given there (an input variable, "reason", "file:<path>"; a long value shortened as `brief` does). An input that
// arrives as anything else fails the run, so a value lost between two states is not played over.
import generated from "../scripted/standins.gen.json";
import rows from "../scripted/standins.json";

type Matcher = unknown;
type Given = Record<string, Record<string, Record<string, unknown>>>;
type Row = {
  when?: Record<string, Matcher>;
  attempt?: number;
  ask?: Record<string, unknown>[];
  files?: Record<string, string>;
  outputs?: Record<string, unknown>;
  summary?: string;
  fail?: string;
};
type Tool = {
  name: string;
  run(input: Record<string, unknown>, o: { signal: AbortSignal }): Promise<unknown>;
};
type Call = {
  prompt?: string;
  inputs: Record<string, unknown>;
  previousReason?: string;
  enteredReason?: string;
  source?: { visit?: number; instance?: string };
  tools: Tool[];
  files: {
    read(p: string): AsyncIterable<Uint8Array>;
    write(p: string, c: Iterable<Uint8Array>): Promise<void>;
  };
};

const hand = rows as unknown as Record<string, Row[]>;
const gen = (generated ?? {}) as unknown as Record<string, Row[]>;
const given = ((generated as Record<string, unknown>)?.$given ?? {}) as Given;
const table: Record<string, Row[]> = {};
for (const state of new Set([...Object.keys(hand), ...Object.keys(gen)])) {
  table[state] = [
    ...(Array.isArray(gen[state]) ? gen[state] : []),
    ...(Array.isArray(hand[state]) ? hand[state] : []),
  ];
}

async function readText(call: Call, path: string): Promise<string | undefined> {
  const dec = new TextDecoder();
  let out = "";
  let any = false;
  try {
    for await (const chunk of call.files.read(path.startsWith("/") ? path : `/${path}`)) {
      out += dec.decode(chunk, { stream: true });
      any = true;
    }
  } catch {
    return undefined;
  }
  return any ? out : undefined;
}

function holds(matcher: Matcher, value: unknown): boolean {
  if (matcher && typeof matcher === "object" && !Array.isArray(matcher)) {
    const m = matcher as Record<string, unknown>;
    const keys = Object.keys(m);
    if (keys.length === 1 && keys[0] === "absent")
      return (value === undefined || value === null || value === "") === Boolean(m.absent);
    if (keys.length === 1 && keys[0] === "contains")
      return typeof value === "string" && value.includes(String(m.contains));
    if (keys.length === 1 && keys[0] === "matches")
      return typeof value === "string" && new RegExp(String(m.matches)).test(value);
  }
  return JSON.stringify(matcher) === JSON.stringify(value);
}

function lookup(scope: Record<string, unknown>, path: string): unknown {
  let v: unknown = scope;
  for (const part of path.split("."))
    v = v && typeof v === "object" ? (v as Record<string, unknown>)[part] : undefined;
  return v;
}

function fill(v: unknown, scope: Record<string, unknown>): unknown {
  if (typeof v === "string") {
    const whole = /^\{\{\s*([\w.]+)\s*\}\}$/.exec(v);
    if (whole) return lookup(scope, whole[1]);
    return v.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, p: string) => {
      const x = lookup(scope, p);
      return x === undefined ? "" : typeof x === "string" ? x : JSON.stringify(x);
    });
  }
  if (Array.isArray(v)) return v.map((x) => fill(x, scope));
  if (v && typeof v === "object")
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fill(x, scope)]));
  return v;
}

/** A value to compare: as it is, or a long one's first characters, its length and a hash. */
export function brief(v: unknown): unknown {
  const text = JSON.stringify(v) ?? "";
  if (text.length <= 160) return v;
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0;
  return `${text.slice(0, 80)}… (${text.length} characters, ${h.toString(36)})`;
}
/** A value with its objects' keys in order, and nothing told apart that JSON does not. */
function plain(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(plain);
  if (v && typeof v === "object")
    return Object.fromEntries(
      Object.entries(v)
        .filter(([, x]) => x !== undefined)
        .sort(([a], [b]) => (a < b ? -1 : 1))
        .map(([k, x]) => [k, plain(x)]),
    );
  return v;
}

// The inputs the ancestors declare, with their values, as the prompt's "Where this state sits" lists them
// ("  - variable `name` = <JSON>[ — description]"); the state's own inputs win.
function ancestorInputs(prompt: string | undefined): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const section = /## Where this state sits\n([\s\S]*?)(?:\n## |$)/.exec(prompt ?? "")?.[1] ?? "";
  for (const line of section.split("\n")) {
    const m = /^ {2}- variable `([^`]+)` = (.*)$/.exec(line);
    if (!m) continue;
    const rest = m[2];
    const ends = [...rest.matchAll(/ — /g)].map((x) => x.index as number).concat(rest.length);
    for (const at of ends)
      try {
        out[m[1]] = JSON.parse(rest.slice(0, at));
        break;
      } catch {
        // a " — " inside the value: try the next one
      }
  }
  return out;
}

export function play(state: string) {
  return async (
    call: Call,
    options: { signal: AbortSignal } = { signal: new AbortController().signal },
  ) => {
    const reason = call.previousReason ?? call.enteredReason ?? "";
    const visit = Number(call.source?.visit ?? 1);
    const inputs = { ...ancestorInputs(call.prompt), ...call.inputs };
    const path = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process
      ?.env?.CHECK_PATH;
    for (const [key, want] of Object.entries(
      given[path ?? ""]?.[`${call.source?.instance}/${state}#${visit}`] ?? {},
    )) {
      // an empty file reads as a missing one
      const got = brief(
        plain(
          key === "reason"
            ? reason
            : key.startsWith("file:")
              ? ((await readText(call, key.slice(5))) ?? "")
              : inputs[key],
        ),
      );
      if (JSON.stringify(got) !== JSON.stringify(want))
        throw new Error(
          `${state} (visit ${visit}) was not given what the run made: ${key} is ${JSON.stringify(got)?.slice(0, 200) ?? "missing"}, not ${JSON.stringify(want).slice(0, 200)}`,
        );
    }
    let row: Row | undefined;
    for (const r of table[state] ?? []) {
      if (r.attempt !== undefined && r.attempt !== visit) continue;
      let ok = true;
      for (const [key, matcher] of Object.entries(r.when ?? {})) {
        const value =
          key === "reason"
            ? reason
            : key === "instance"
              ? call.source?.instance
              : key === "path"
                ? (globalThis as { process?: { env?: Record<string, string | undefined> } }).process
                    ?.env?.CHECK_PATH
                : key.startsWith("file:")
                  ? await readText(call, key.slice(5))
                  : inputs[key];
        if (!holds(matcher, value)) {
          ok = false;
          break;
        }
      }
      if (ok) {
        row = r;
        break;
      }
    }
    // check.sh ends the path at once on this line (NO ROW), naming the state and the inputs the rows did not match.
    if (!row) {
      const shown = Object.entries(inputs)
        .map(([k, v]) => `${k}=${JSON.stringify(v)?.slice(0, 40)}`)
        .join(", ")
        .slice(0, 240);
      throw new Error(
        `standins.json has no row for ${state} (visit ${visit}, reason "${reason.slice(0, 80)}"; inputs ${shown || "none"})`,
      );
    }
    const scope: Record<string, unknown> = { inputs, reason, visit, ask: [] };
    if (row.fail) throw new Error(String(fill(row.fail, scope)));
    const ask = call.tools.find((t) => t.name === "ask");
    for (const q of row.ask ?? []) {
      if (!ask) throw new Error(`${state} has no ask tool`);
      (scope.ask as unknown[]).push(
        await ask.run(fill(q, scope) as Record<string, unknown>, options),
      );
    }
    for (const [path, text] of Object.entries(row.files ?? {}))
      await call.files.write(path.startsWith("/") ? path : `/${path}`, [
        new TextEncoder().encode(String(fill(text, scope))),
      ]);
    return {
      outputs: fill(row.outputs ?? {}, scope) as Record<string, unknown>,
      summary: row.summary ?? `${state}: standins.json row played.`,
    };
  };
}
