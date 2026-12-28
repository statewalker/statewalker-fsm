// people.ts <skill|machine> <case> <out>: one case of cases.json played by one side, on a simulated clock (README.md).
// Writes log.json (who said what to whom and when, the files, the end), row.json (cost, turns) and the raw replies.
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createAgents } from "../../../../src/agents/index.ts";
import { buildLibrary, manualClock, singleUserPolicy } from "../../../../src/index.ts";
import {
  CLAUDE_TIERS,
  cliAdapter,
  createNodeHost,
  type HostedRun,
  nodeBundler,
  readLibrary,
} from "../../../../src/node/index.ts";

// biome-ignore lint/suspicious/noExplicitAny: JSON
type Json = any;
type Entry = { at: number; kind: string; from?: string; to?: string; text: string };
type Reply = { at: number; person: string; text: string; value?: Json; surface?: string };

const [side, id, out] = process.argv.slice(2);
const EVALS = process.env.EVALS_DIR!;
const all = JSON.parse(readFileSync(join(EVALS, "people/cases.json"), "utf8"));
const c = all.cases.find((x: Json) => x.id === id);
const source = readFileSync(join(EVALS, "scenarios", c.scenario, "source.md"), "utf8");
const people = Object.keys(c.people);
const work = join(out, "work");
mkdirSync(work, { recursive: true });
const MODEL = CLAUDE_TIERS.normal;
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const iso = (t: number) => new Date(t).toISOString().slice(0, 16).replace("T", " ");
const when = (t: number) => `${DAYS[new Date(t).getUTCDay()]} ${iso(t)} UTC`;

const log: Entry[] = [];
let now = Date.parse(c.start);
const note = (kind: string, text: string, more: Partial<Entry> = {}) => {
  log.push({ at: now, kind, text, ...more });
  writeFileSync(join(out, "log.json"), JSON.stringify(log, null, 1));
};
const cost = { agents: 0, people: 0, turns: 0, agentSec: 0 };

/** One claude call that returns JSON. */
function ask(
  prompt: string,
  schema: Json,
  o: { cwd: string; tools: string; session?: string; first?: boolean },
) {
  const t = Date.now();
  const { GH_TOKEN: _a, GITHUB_TOKEN: _b, ...env } = process.env;
  const session = !o.session
    ? ["--no-session-persistence"]
    : o.first
      ? ["--session-id", o.session]
      : ["--resume", o.session];
  // biome-ignore format: one flag and its value a line reads no better
  const args = ["-p", "--model", MODEL, "--tools", o.tools, "--allowedTools", o.tools, "--permission-mode", "dontAsk", "--strict-mcp-config", "--output-format", "json", "--json-schema", JSON.stringify(schema), ...session];
  return new Promise<{ value: Json; usd: number; sec: number }>((done, fail) => {
    const p = spawn("claude", args, { cwd: o.cwd, env });
    let said = "";
    p.stdout.on("data", (b) => {
      said += b;
    });
    p.on("close", () => {
      try {
        const r = [JSON.parse(said)].flat().find((x: Json) => x.type === "result");
        const value = r.structured_output ?? JSON.parse(r.result);
        done({ value, usd: r.total_cost_usd, sec: (Date.now() - t) / 1000 });
      } catch (e) {
        fail(new Error(`${(e as Error).message}: ${said.slice(-300)}`));
      }
    });
    p.stdin.end(prompt);
  });
}
const obj = (properties: Json, required = Object.keys(properties)) => ({
  type: "object",
  additionalProperties: false,
  required,
  properties,
});
const text = { type: "string" };

/** What a person does with a message: the same player for both sides. */
async function played(
  to: string,
  message: string,
  form?: Json,
  refused = "",
): Promise<Reply | undefined> {
  const said = log
    .filter((e) => e.kind === "message" || e.kind === "reply")
    .map((e) => `${iso(e.at)} ${e.from} → ${e.to}: ${e.text.slice(0, 1500)}`)
    .join("\n");
  const prompt = `You play the people of a workplace story, exactly by their script. A workflow assistant writes to them; you say what the one addressed does.

<people>
${people.map((p) => `- **${p}**: ${c.people[p]}`).join("\n")}
</people>

${all.people} A message that only informs and asks for nothing gets no reply, unless the script has one. Never help the assistant: do not point out its mistakes, and say nothing the script does not.

<so-far>
${said || "Nothing yet."}
</so-far>

It is now ${when(now)}. The message is for ${to}:

<message>
${message}
</message>
${form ? `\nIt is a form. When the person answers, fill it by their script: \`value\` must be valid against this schema, as JSON text. What the form cannot carry is lost. Leave out optional fields the script does not fill.\n\n<form>\n${JSON.stringify(form)}\n</form>\n` : ""}${refused ? `\nTheir last answer was refused: ${refused}\nThey correct it at once (afterMinutes 0).\n` : ""}
Return \`person\` (who of the list it is for), \`replies\` (whether they ever answer this message), \`at\` (when, as an ISO time in UTC: now plus the minutes of the script), \`reply\` (their words${form ? ", or a one-line summary of what they filled in" : ""})${form ? " and `value` (the form's answer as JSON text)" : ""}.`;
  const schema = obj(
    {
      person: { type: "string", enum: people },
      replies: { type: "boolean" },
      at: text,
      reply: text,
      ...(form ? { value: text } : {}),
    },
    ["person", "replies"],
  );
  const r = await ask(prompt, schema, { cwd: out, tools: "" });
  cost.people += r.usd;
  const v = r.value;
  if (!v.replies) return;
  const at = Date.parse(/Z|[+-]\d\d:?\d\d$/.test(v.at) ? v.at : `${v.at.replace(" ", "T")}Z`);
  return {
    at: Number.isNaN(at) ? now + 3600_000 : Math.max(at, now),
    person: v.person,
    text: v.reply ?? "",
    ...(form ? { value: JSON.parse(v.value ?? "{}") } : {}),
  };
}

/** The files under a folder as they changed since the last look. */
const seen = new Map<string, string>();
function files(root: string, keep: (p: string) => boolean) {
  for (const f of readdirSync(root, { recursive: true, encoding: "utf8" }).sort()) {
    if (!keep(f) || !statSync(join(root, f)).isFile()) continue;
    const t = readFileSync(join(root, f), "utf8");
    if (seen.get(f) === t) continue;
    seen.set(f, t);
    note("file", `${f.split("/").pop()}:\n${t.slice(0, 6000)}`);
  }
}

const pending: Reply[] = [];
const events = (c.events ?? []).map((e: Json) => ({ ...e, at: Date.parse(e.at) }));
const got: Record<string, number> = {};
/** Whether the session is lost once this person has replied. */
const lostAfter = (person: string) => {
  got[person] = (got[person] ?? 0) + 1;
  return [c.lost, c.lostAgain].some((l) => l?.after === person && l.replies === got[person]);
};
const MAX = 90;

async function skill() {
  const settled = c.settled.map((s: Json) => `- ${s.question}\n  ${s.answer}`).join("\n");
  const SKILL = `You run the process below for real people, from its start to its end. Nobody else watches over it: what you do not send is not sent, and what you do not remember is forgotten.

<process>
${source}
</process>

<settled-by-its-owner>
${settled}
</settled-by-its-owner>

The people: ${people.join("; ")}.

How you work: each time you are woken you see the time and what has come in. Do what is due, then rest by returning:
- \`messages\`: what to send now, each to one person or team by the name above; they read nothing else of yours. Say what you need from them.
- \`wakeAt\`: when to wake you even if nobody writes (ISO time, UTC), or "" for only when somebody writes.
- \`ended\`: how the process ended, once it has, in a word or two; else "".
You write the documents the process asks an assistant for as files in your folder (messages can quote them). Keep there whatever notes you want.`;
  const TURN = obj({
    messages: { type: "array", items: obj({ to: { type: "string", enum: people }, text }) },
    wakeAt: text,
    ended: text,
  });
  let session = randomUUID();
  let first = true;
  let before = 0;
  let incoming = c.given;
  let idle = 0;
  while (cost.turns < MAX) {
    const chat = log.filter((e) => e.kind === "message" || e.kind === "reply");
    const again = first && chat.length > 0;
    if (again)
      writeFileSync(
        join(work, "messages.log"),
        chat.map((e) => `${iso(e.at)} ${e.from} → ${e.to}: ${e.text}`).join("\n\n"),
      );
    const prompt = `${first ? `${SKILL}\n\n` : ""}${again ? "The session that ran this so far is lost; you take over. Its folder is yours, and `messages.log` there holds every message sent and received until now.\n\n" : ""}It is now ${when(now)}.\n\n${incoming}`;
    const r = await ask(prompt, TURN, { cwd: work, tools: "Read,Write,Edit", session, first });
    cost.turns++;
    cost.agents += r.usd >= before ? r.usd - before : r.usd;
    cost.agentSec += r.sec;
    before = r.usd;
    first = false;
    files(work, (f) => f !== "messages.log");
    const { messages, wakeAt, ended } = r.value;
    for (const m of messages) note("message", m.text, { from: "assistant", to: m.to });
    if (ended) {
      note("end", ended);
      return ended;
    }
    const replies = await Promise.all(messages.map((m: Json) => played(m.to, m.text)));
    for (const x of replies) if (x) pending.push(x);
    const wake = wakeAt
      ? Date.parse(/Z|[+-]\d\d:?\d\d$/.test(wakeAt) ? wakeAt : `${wakeAt.replace(" ", "T")}Z`)
      : Number.NaN;
    const next = Math.min(
      ...pending.map((x) => x.at),
      ...events.map((e: Json) => e.at),
      Number.isNaN(wake) ? Infinity : Math.max(wake, now + 60_000),
    );
    if (next === Infinity) {
      if (++idle > 2) break;
      now += 24 * 3600_000;
      incoming = "A day has passed and nobody wrote.";
      continue;
    }
    now = Math.max(now, next);
    const lines: string[] = [];
    let lost = false;
    for (const x of pending.filter((p) => p.at <= now)) {
      pending.splice(pending.indexOf(x), 1);
      note("reply", x.text, { from: x.person, to: "assistant" });
      lines.push(`From ${x.person}: ${x.text}`);
      lost ||= lostAfter(x.person);
    }
    for (const e of events.filter((x: Json) => x.at <= now)) {
      events.splice(events.indexOf(e), 1);
      note("reply", e.says, { from: e.from, to: "assistant" });
      lines.push(`From ${e.from}: ${e.says}`);
    }
    incoming = lines.length ? lines.join("\n\n") : "You asked to be woken now; nobody wrote.";
    if (lost) {
      note("lost", "The assistant's session was lost and taken over by a new one.");
      session = randomUUID();
      first = true;
      before = 0;
    }
  }
  note("end", "stopped: it waits for nothing");
  return "stuck";
}

async function machine() {
  const home = join(out, "home");
  const actor = { kind: "person" as const, id: "people" };
  const clock = manualClock(now);
  const make = () =>
    createNodeHost({
      home,
      actor,
      policy: singleUserPolicy(actor),
      clock,
      agents: () =>
        createAgents({
          adapters: { claude: cliAdapter({ preset: "claude", tmpDir: work }) },
          default: "claude",
          tiers: { small: MODEL, normal: MODEL, big: MODEL },
        }),
    });
  let host = await make();
  const built = await buildLibrary(
    await readLibrary(join(process.env.LIBRARY_DIR!, c.scenario, "processes")),
    {
      bundler: nodeBundler(),
    },
  );
  if (!built.valid) throw new Error(built.issues.map((i) => i.message).join("\n"));
  await host.publish(built.bundles);
  let run: HostedRun = await host.start(c.process, { parameters: c.params });
  const asked = new Set<string>();
  const offers = () => run.openRequests().filter((r) => r.request.declinable === false);
  const look = () =>
    files(join(home, "runs", run.id, "instances"), (f) =>
      /\/data\/(?!.*\/\.)[^.][^:]*\.\w+$/.test(f),
    );
  for (let n = 0; n < 400; n++) {
    const state = await run.settle({ idle: 400 });
    look();
    if (state === "ended") break;
    const fresh = run
      .openRequests()
      .filter((r) => !asked.has(`${r.surface}#${r.request.id}`) && r.request.declinable !== false);
    const replies = await Promise.all(
      fresh.map(async (r) => {
        asked.add(`${r.surface}#${r.request.id}`);
        const q = r.request;
        const to = (q.addressee as Json)?.roles?.join(" or ") ?? r.state;
        const choice = q.options
          ? {
              type: "object",
              required: ["choice"],
              properties: { choice: { enum: q.options.map((o) => o.value) } },
              labels: q.options.map((o) => `${o.value}: ${o.label}`),
            }
          : undefined;
        const form = choice ?? q.schema;
        note("message", `${q.message}\n[form: ${JSON.stringify(form)}]`, { from: "assistant", to });
        const x = await played(to, q.message, form);
        return x && { ...x, surface: r.surface };
      }),
    );
    for (const x of replies) if (x) pending.push(x);
    const next = Math.min(
      ...pending.map((x) => x.at),
      ...events.map((e: Json) => e.at),
      clock.alarm ?? Infinity,
    );
    if (next === Infinity) break;
    now = Math.max(now, next);
    // the clock first: a deadline passed is passed
    clock.set(now);
    // the timers it fires open their forms before the run is called quiet
    await new Promise((r) => setTimeout(r, 300));
    await run.settle({ idle: 200 });
    let lost = false;
    for (const e of events.filter((x: Json) => x.at <= now)) {
      events.splice(events.indexOf(e), 1);
      note("reply", e.says, { from: e.from, to: "assistant" });
      const offer = offers()[0];
      if (!offer) note("reply", "(no form takes this)", { from: e.from, to: "assistant" });
      else await run.answer(offer.surface, { action: "accept", value: { reason: e.says } } as Json);
    }
    for (const x of pending.filter((p) => p.at <= now)) {
      pending.splice(pending.indexOf(x), 1);
      const open = run.openRequests().find((r) => r.surface === x.surface);
      if (!open) {
        note("late", `${x.text} (the form was closed by then)`, {
          from: x.person,
          to: "assistant",
        });
        continue;
      }
      let answer: Reply | undefined = x;
      for (let i = 0; i < 3 && answer; i++) {
        const o = await run.answer(open.surface, { action: "accept", value: answer.value } as Json);
        if (o.accepted) {
          note("reply", `${answer.text} ${JSON.stringify(answer.value)}`, {
            from: answer.person,
            to: "assistant",
          });
          break;
        }
        note("refused", `${JSON.stringify(answer.value)}: ${JSON.stringify(o).slice(0, 400)}`, {
          from: answer.person,
        });
        answer = await played(
          x.person,
          open.request.message,
          open.request.schema,
          JSON.stringify(o).slice(0, 600),
        );
      }
      lost ||= lostAfter(x.person);
    }
    if (lost) {
      await host.close();
      note("lost", "The host stopped; another opened the run from its files.");
      host = await make();
      run = await host.open(run.id);
    }
  }
  look();
  const over = (await run.settle({ idle: 200 })) === "ended";
  const end = over
    ? String((await run.handle.finished).event ?? "failed")
    : "stopped: it waits for nothing";
  note("end", end);
  await host.close();
  // what the engine recorded of its agents' calls
  const runs = join(home, "runs", run.id);
  for (const f of readdirSync(runs, { recursive: true, encoding: "utf8" }))
    if (f.endsWith(".jsonl") && !f.includes(".git/"))
      for (const l of readFileSync(join(runs, f), "utf8").split("\n"))
        if (l.includes('"type":"agent"')) {
          const u = JSON.parse(l).usage ?? {};
          cost.agents += u.costUsd ?? 0;
          cost.turns++;
        }
  return end;
}

const t = Date.now();
const end = await (side === "skill" ? skill() : machine());
const r3 = (n: number) => Math.round(n * 1000) / 1000;
const row = {
  side,
  case: id,
  end,
  usd: r3(cost.agents),
  calls: cost.turns,
  messages: log.filter((e) => e.kind === "message").length,
  days: r3((now - Date.parse(c.start)) / 86400_000),
  sec: Math.round((Date.now() - t) / 1000),
  peopleUsd: r3(cost.people),
};
writeFileSync(join(out, "row.json"), JSON.stringify(row));
console.log(JSON.stringify(row));
process.exit(0);
