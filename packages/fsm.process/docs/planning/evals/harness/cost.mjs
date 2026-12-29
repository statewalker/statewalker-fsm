// What the calls of a run cost, from the streams the harness kept (calls/<n>.jsonl).
// A resumed conversation reports its cost from its beginning, so a call's own is the difference. A call that was killed
// reports nothing: its cost is counted from its messages' tokens, at the prices that the other calls' reports confirm.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

// dollars a million tokens: input, output, written to the cache (kept an hour), read from the cache
const PRICE = { small: [0.1, 0.5, 0.2, 0.01], normal: [2, 10, 4, 0.1], big: [5, 25, 10, 0.5] };

export function costOf(dir, tier) {
  const sessions = new Map();
  let usd = 0;
  let turns = 0;
  const each = [];
  const files = readdirSync(join(dir, "calls"))
    .filter((f) => f.endsWith(".jsonl"))
    .sort();
  for (const f of files) {
    const seen = new Map();
    const final = new Map();
    let open;
    let result;
    let session;
    for (const l of readFileSync(join(dir, "calls", f), "utf8").split("\n")) {
      let m;
      try {
        m = JSON.parse(l);
      } catch {
        continue;
      }
      session ??= m.session_id;
      if (m.type === "assistant" && m.message?.usage) seen.set(m.message.id, m.message.usage);
      // the stream's own events hold a message's final output tokens; a message itself only its first ones
      if (m.type === "stream_event" && m.event.type === "message_start") open = m.event.message;
      if (m.type === "stream_event" && m.event.type === "message_delta" && open)
        final.set(open.id, { ...open.usage, ...m.event.usage });
      if (m.type === "result") result = m;
    }
    const [i, o, w, r] = PRICE[tier];
    let counted = 0;
    for (const u of new Map([...seen, ...final]).values())
      counted +=
        (u.input_tokens * i +
          u.output_tokens * o +
          (u.cache_creation_input_tokens ?? 0) * w +
          (u.cache_read_input_tokens ?? 0) * r) /
        1e6;
    let own = counted;
    if (result) {
      const all = result.total_cost_usd;
      const had = sessions.get(session) ?? 0;
      own = all >= had ? all - had : all;
      sessions.set(session, all);
    }
    // a killed call of this conversation: whether the next report has it in it is not known, so it is not taken off
    usd += own;
    turns += seen.size;
    const meta = JSON.parse(readFileSync(join(dir, "calls", f.replace(".jsonl", ".json")), "utf8"));
    each.push({
      f,
      label: meta.label,
      usd: Math.round(own * 1e4) / 1e4,
      counted: Math.round(counted * 1e4) / 1e4,
      killed: !result,
      sec: Math.round(((meta.end ?? meta.start) - meta.start) / 1000),
      turns: seen.size,
      total: result?.total_cost_usd,
    });
  }
  return { usd: Math.round(usd * 1e4) / 1e4, calls: files.length, turns, each };
}
if (process.argv[1]?.endsWith("cost.mjs"))
  console.table(costOf(process.argv[2], process.argv[3] ?? "normal").each);
