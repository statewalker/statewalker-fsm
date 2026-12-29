// play.ts <model tag> <scenario> <case>: one case of the scenario's key.json played on a compiled library, its people
// acted by one agent that holds the case's scripts, on a simulated clock. After ../../people/people.ts (its machine
// side), with three differences: several people may hold one role, what somebody says unasked goes to whichever open
// form can take it, and the start parameters are filled from what the case gives.
// Needs SCRATCH; the library is read from $SCRATCH/lib/<tag>/<scenario>. Writes ../plays/<tag>/<scenario>/<case>/.
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createAgents } from "../../../../../src/agents/index.ts";
import { buildLibrary, manualClock, singleUserPolicy } from "../../../../../src/index.ts";
import {
  CLAUDE_TIERS,
  cliAdapter,
  createNodeHost,
  type HostedRun,
  nodeBundler,
  readLibrary,
} from "../../../../../src/node/index.ts";

// biome-ignore lint/suspicious/noExplicitAny: JSON
type Json = any;
type Entry = {
  at: number;
  kind: string;
  from?: string;
  to?: string;
  person?: string;
  text: string;
};
type Reply = { at: number; person: string; text: string; value?: Json; surface: string };

const HERE = process.env.RP_HARNESS as string;
const { ask, obj, text } = (await import(join(HERE, "agent.mjs"))) as Json;
const [tag, sc, id] = process.argv.slice(2);
const key = JSON.parse(readFileSync(join(HERE, "../scenarios", sc, "key.json"), "utf8"));
const c = key.cases.find((x: Json) => x.id.startsWith(id));
const lib = join(process.env.SCRATCH as string, "lib", tag, sc);
const out = join(HERE, "../plays", tag, sc, c.id);
const work = join(process.env.SCRATCH as string, "play", tag, sc, c.id, String(Date.now()));
mkdirSync(out, { recursive: true });
mkdirSync(work, { recursive: true });
const people: string[] = c.people.map((p: Json) => p.who);
const OTHER = "somebody not in the list";
const model = JSON.parse(readFileSync(join(lib, "model.json"), "utf8"));
const root = model.processes[0];
const label = `play ${tag} ${sc} ${c.id.slice(0, 2)}`;

/** How long people take where their script is silent: an incident's minutes are not a building work's hours. */
const PAUSE = sc.includes("incident") ? "one minute" : "60 minutes";
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const iso = (t: number) => new Date(t).toISOString().slice(0, 16).replace("T", " ");
const when = (t: number) => `${DAYS[new Date(t).getUTCDay()]} ${iso(t)} UTC`;
const log: Entry[] = [];
let now = Date.parse(c.start);
const note = (kind: string, said: string, more: Partial<Entry> = {}) => {
  log.push({ at: now, kind, text: said, ...more });
  writeFileSync(join(out, "log.json"), `${JSON.stringify(log, null, 1)}\n`);
};
const story = () => `<people>
${c.people.map((p: Json) => `- **${p.who}** (${p.role}): ${p.script}`).join("\n")}
</people>

<given>
${c.given}
</given>

A case starts at ${when(Date.parse(c.start))}. Times in a script count from the message they answer. Where a script says nothing, they answer after ${PAUSE} in a sentence that decides nothing new, taking the plain choice that lets things go on as they stand. A message that only informs gets no reply, unless the script has one. Never help the assistant: do not point out its mistakes, and say nothing the script does not. If the message is for a role nobody in the list holds, the person is "${OTHER}": an ordinary holder of that role, who does what is asked in the plainest way.

<so-far>
${
  log
    .filter((e) => ["message", "reply", "late"].includes(e.kind))
    .map((e) => `${iso(e.at)} ${e.from} → ${e.person ?? e.to}: ${e.text.slice(0, 1200)}`)
    .join("\n") || "Nothing yet."
}
</so-far>`;
const INTRO =
  "You play the people of a story, exactly by their scripts. A workflow assistant writes to them; you say what the one addressed does.";

async function played(
  r: Json,
  message: string,
  form: Json,
  refused = "",
  last?: Reply,
): Promise<Reply | undefined> {
  const said = await ask({
    label,
    tier: "normal",
    schema: obj(
      {
        person: { type: "string", enum: [...people, OTHER] },
        replies: { type: "boolean" },
        at: text,
        reply: text,
        value: text,
      },
      ["person", "replies"],
    ),
    prompt: `${INTRO}

${story()}

It is now ${when(now)}. The message is for the role "${r.to}":

<message>
${message}
</message>

It is a form. When the person answers, fill it by their script: \`value\` must be valid against this schema, as JSON text. What the form cannot carry is lost, unless it has a free text field. Leave out optional fields the script does not fill. A form can also be turned down, by a person whose script refuses to answer at all: then \`value\` is "decline" and \`reply\` says why. Name people by their role, never by an invented name.

<form>
${JSON.stringify(form)}
</form>
${refused ? `\nThe last answer (${JSON.stringify(last?.value)}) was refused: ${refused}\nThe same person corrects it at once.\n` : ""}
Return \`person\` (whose of the list this message is: read it, several may hold one role), \`replies\` (whether they ever answer this message), \`at\` (when, as an ISO time in UTC: now plus the time of the script, or the day it names), \`reply\` (what they would say, in a sentence) and \`value\`.`,
  });
  if (!said.replies) {
    note("silent", `${said.person} does not answer.`, { from: said.person });
    return;
  }
  const at = Date.parse(
    /Z|[+-]\d\d:?\d\d$/.test(said.at ?? "") ? said.at : `${String(said.at).replace(" ", "T")}Z`,
  );
  let value: Json;
  try {
    value = JSON.parse(said.value ?? "{}");
  } catch {
    value = said.value;
  }
  return {
    at: Number.isNaN(at) ? now + 3600_000 : Math.max(at, now),
    person: said.person,
    text: said.reply ?? "",
    value,
    surface: r.surface,
  };
}

const seen = new Map<string, string>();
function files(dir: string) {
  for (const f of readdirSync(dir, { recursive: true, encoding: "utf8" }).sort()) {
    if (!/(^|\/)data\/(?!.*\/\.)[^.][^:]*\.\w+$/.test(f) || !statSync(join(dir, f)).isFile())
      continue;
    const t = readFileSync(join(dir, f), "utf8");
    if (seen.get(f) === t) continue;
    seen.set(f, t);
    note("file", `${f.replace(/^.*?\/?data\//, "")}:\n${t.slice(0, 5000)}`);
  }
}

const given = await ask({
  label,
  tier: "normal",
  schema: obj({ parameters: text }),
  prompt: `A workflow is started for this case. Fill its start parameters from what is given, as JSON text in \`parameters\`: an object with those the case settles. Every one without a default must be there, a person named by their role ("Owner of number 14") where the case names nobody. Leave out one with a default the case does not change.

<given>
It is ${when(now)}. ${c.given}
</given>

<parameters>
${JSON.stringify(root.parameters ?? [])}
</parameters>`,
});
const parameters = JSON.parse(given.parameters);
note("start", JSON.stringify(parameters));
const actor = { kind: "person" as const, id: "people" };
const clock = manualClock(now);
const host = await createNodeHost({
  home: join(work, "home"),
  actor,
  policy: singleUserPolicy(actor),
  clock,
  // storylines side by side start more children at once than the engine's own 16
  limits: { spawnsPerState: 64 },
  agents: () =>
    createAgents({
      adapters: {
        claude: cliAdapter({
          preset: "claude",
          tmpDir: work,
          env: { GH_TOKEN: "", GITHUB_TOKEN: "" },
        }),
      },
      default: "claude",
      tiers: { small: CLAUDE_TIERS.normal, normal: CLAUDE_TIERS.normal, big: CLAUDE_TIERS.normal },
    }),
});
const built = await buildLibrary(await readLibrary(join(lib, "processes")), {
  bundler: nodeBundler(),
});
if (!built.valid) throw new Error(built.issues.map((i) => i.message).join("\n"));
await host.publish(built.bundles);
const run: HostedRun = await host.start(root.name, { parameters });
const asked = new Set<string>();
const idOf = (r: Json) => `${r.surface}#${r.request.id}`;
const roleOf = (r: Json) => r.request.addressee?.roles?.join(" or ") ?? r.state;
const formOf = (q: Json) =>
  q.options
    ? {
        type: "object",
        required: ["choice"],
        properties: {
          choice: { enum: q.options.map((o: Json) => o.value) },
          comment: { type: "string" },
        },
        labels: q.options.map((o: Json) => `${o.value}: ${o.label}`),
      }
    : q.schema;
const pending: Reply[] = [];
const events = c.events.map((e: Json) => ({ ...e, at: Date.parse(e.at) }));

async function give(open: Json, x: Reply) {
  let answer: Reply | undefined = x;
  for (let i = 0; i < 3 && answer; i++) {
    const act =
      answer.value === "decline"
        ? { action: "decline", reason: answer.text || "I will not do this." }
        : { action: "accept", value: answer.value };
    const o = await run.answer(open.surface, act as Json);
    if (o.accepted) {
      note("reply", `${answer.text} ${JSON.stringify(answer.value)}`, {
        from: answer.person,
        to: "assistant",
      });
      return;
    }
    const why = JSON.stringify(o).slice(0, 500);
    note("refused", `${JSON.stringify(answer.value)}: ${why}`, { from: answer.person });
    answer = await played(
      { to: roleOf(open), surface: open.surface },
      open.request.message,
      formOf(open.request),
      why,
      answer,
    );
  }
}

/** A run that talks more than this is cut off: the money for one case is spent. */
const MAX_MESSAGES = Number(process.env.MAX_MESSAGES ?? 70);
for (let n = 0; n < 300; n++) {
  if (log.filter((e) => e.kind === "message").length >= MAX_MESSAGES) break;
  const state = await run.settle({ idle: 400 });
  files(join(work, "home/runs", run.id));
  if (state === "ended") break;
  const fresh = run.openRequests().filter((r) => !asked.has(idOf(r)));
  for (const r of fresh) asked.add(idOf(r));
  const asks = fresh.filter((r) => r.request.declinable !== false);
  const replies = await Promise.all(
    asks.map(async (r) => {
      const form = formOf(r.request);
      const to = roleOf(r);
      const entry: Entry = {
        at: now,
        kind: "message",
        from: "assistant",
        to,
        text: `${r.request.message}\n[form: ${JSON.stringify(form)}]`,
      };
      log.push(entry);
      const x = await played({ to, surface: r.surface }, r.request.message, form);
      if (x) entry.person = x.person;
      else entry.person = log.filter((e) => e.kind === "silent").at(-1)?.from;
      return x;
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
  clock.set(now);
  await new Promise((r) => setTimeout(r, 300));
  await run.settle({ idle: 200 });
  for (const x of pending.filter((p) => p.at <= now)) {
    pending.splice(pending.indexOf(x), 1);
    const open = run.openRequests().find((r) => r.surface === x.surface);
    if (open) await give(open, x);
    else
      note("late", `${x.text} ${JSON.stringify(x.value)} (the form was closed by then)`, {
        from: x.person,
        to: "assistant",
      });
  }
  await run.settle({ idle: 200 });
  for (const e of events.filter((x: Json) => x.at <= now)) {
    events.splice(events.indexOf(e), 1);
    const open = run.openRequests();
    const took = open.length
      ? await ask({
          label,
          tier: "normal",
          schema: obj({ form: { type: "integer" }, value: text, why: text }),
          prompt: `${INTRO}

${story()}

It is now ${when(now)}. **${e.from}** says unasked: "${e.says}"

These forms are open. Is there one that this person (by its role) may answer and that can carry what they say, without saying something else? Give its number in \`form\` and the filled \`value\` (JSON text, valid against its schema); else 0. Withdrawing or stopping the whole is not a way to carry another message.

${open.map((r, i) => `${i + 1}. for "${roleOf(r)}": ${r.request.message.slice(0, 1200)}\n${JSON.stringify(formOf(r.request))}`).join("\n\n")}`,
        })
      : { form: 0 };
    const r = open[took.form - 1];
    note("reply", `(unasked) ${e.says}${r ? "" : " (no open form can take this: it is lost)"}`, {
      from: e.from,
      to: "assistant",
    });
    if (!r) continue;
    // what they were going to answer on this form is overtaken
    for (const p of pending.filter((x) => x.surface === r.surface))
      pending.splice(pending.indexOf(p), 1);
    await give(r, {
      at: now,
      person: e.from,
      text: "(by the open form)",
      value: JSON.parse(took.value),
      surface: r.surface,
    });
  }
}
files(join(work, "home/runs", run.id));
const over = (await run.settle({ idle: 200 })) === "ended";
const end = over
  ? String((await run.handle.finished).event ?? "failed")
  : `stopped: ${log.filter((e) => e.kind === "message").length >= MAX_MESSAGES ? "cut off, too many messages" : "it waits for nothing"}`;
note("end", end);
await host.close();
let usd = 0;
for (const f of readdirSync(join(work, "home/runs", run.id), { recursive: true, encoding: "utf8" }))
  if (f.endsWith(".jsonl") && !f.includes(".git/"))
    for (const l of readFileSync(join(work, "home/runs", run.id, f), "utf8").split("\n"))
      if (l.includes('"type":"agent"')) usd += JSON.parse(l).usage?.costUsd ?? 0;
if (usd) (await import(join(HERE, "agent.mjs"))).logCost(`${label} agents`, "normal", usd, 0);
console.log(
  JSON.stringify({
    tag,
    sc,
    case: c.id,
    end,
    messages: log.filter((e) => e.kind === "message").length,
    days: Math.round((now - Date.parse(c.start)) / 86400_000),
    agentsUsd: usd,
  }),
);
process.exit(0);
