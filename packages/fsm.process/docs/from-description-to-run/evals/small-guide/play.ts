// play.ts <guide|plain|agent> <case folder> <run>: one case played by one side. Acted people, an acted lead who sees a draft and
// why it was written, a simulated clock; all of that is the same for both sides. The case folder holds case.json
// ({ start, given, people: [{ who, role, script }], events, facts }), cast.json and opening.json (made by prepare.ts).
import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { act, type Case, question, stateOf, talk, turned } from "../../plain-agent/core.ts";
import { check, read, when, whyText, write } from "../../small-guide/agents.ts";
import { ask, list, obj, spent, text } from "../../small-guide/ask.ts";
import { type Json, openGuide } from "../../small-guide/guide.ts";
import { planText } from "../../small-guide/plan.ts";
import { factOf, type Records } from "../../small-guide/shared/rules.ts";

const [side, folder, run] = process.argv.slice(2) as [string, string, string];
const at = resolve(folder);
const json = (...p: string[]) => JSON.parse(readFileSync(join(at, ...p), "utf8"));
const c = json("case.json");
const plan = json("../plan.json");
const answers = json("../answers.json");
const source = readFileSync(join(at, "../source.md"), "utf8");
/** Everybody who can be written to: the people of the case, and for a role nobody holds somebody who stands in. */
const cast: Record<string, { roles: string[] }> = json("cast.json");
const out = join(at, "plays", `${side}-${run}`);
mkdirSync(out, { recursive: true });

let now = Date.parse(c.start);
const log: Json[] = [];
const note = (kind: string, said: string, more: Json = {}) => {
  log.push({ at: now, kind, text: said, ...more });
  writeFileSync(join(out, "log.json"), `${JSON.stringify(log, null, 1)}\n`);
};
const parts = { people: 0, lead: 0, side: 0 };
/** What a call cost, by who made it. Calls run side by side, so the file of costs is what is exact; this is for the row. */
const paid = async <T>(who: keyof typeof parts, f: () => Promise<T>) => {
  const before = spent.usd;
  const x = await f();
  parts[who] += spent.usd - before;
  return x;
};
const label = (what: string) => `${side}-${run} ${at.split("/").slice(-2).join("/")} ${what}`;
const LIMIT = Number(process.env.LIMIT ?? 5);

// ---- the people

type Reply = { at: number; from: string; text: string };
const pending: Reply[] = [];
const PLAYER = `You play the people of a story, exactly by their scripts. A coordinator writes to them; you say what the one addressed does.

<people>
${c.people.map((p: Json) => `- **${p.who}** (${p.role}): ${p.script}`).join("\n")}
</people>

<given>
${c.given}
</given>

The case starts at ${when(Date.parse(c.start))}. People write back in their own words, as in an email, in one to four sentences. Times in a script count from the message they answer. Where a script is silent they answer after an hour, with the plain choice that lets things go on as they stand, and make up no new difficulty and no detail that matters. A message that only informs gets no reply, unless the script has one. Asked to do something that is done later, they answer when it is done, or twice if they would: once that they will, once when it is done. If the script has them do something on a certain day, they write about it to the coordinator only if they were asked for it or told to report it. Never help the coordinator: do not point out mistakes, and say nothing the script does not. Somebody who is not in the list is an ordinary holder of that role, who does what is asked in the plainest way.`;
const talkOf = () =>
  log
    .filter((e) => ["message", "reply"].includes(e.kind))
    .map((e) => `[${when(e.at)}] ${e.from} → ${e.to}: ${e.text.slice(0, 900)}`)
    .join("\n\n") || "Nothing yet.";
async function played(to: string, message: string) {
  const mine = pending.filter((p) => p.from === to);
  const r = await paid("people", () =>
    ask({
      label: label("people"),
      system: PLAYER,
      schema: obj({ replies: list(obj({ at: text, text })), dropPlanned: { type: "boolean" } }),
      prompt: `<so-far>\n${talkOf()}\n</so-far>
${mine.length ? `\n${to} is already going to write:\n${mine.map((m) => `- ${when(m.at)}: ${m.text}`).join("\n")}\nDo not repeat that. If the new message makes it pointless or untrue, set \`dropPlanned\` and give all replies anew.\n` : ""}
It is now ${when(now)}. To ${to} (${cast[to]?.roles.join(", ")}):

<message>
${message}
</message>

What does ${to} write back, and when? \`replies\`: none, one or more, each with \`at\` (ISO, UTC) and \`text\`.`,
    }),
  );
  if (r.dropPlanned) for (const m of mine) pending.splice(pending.indexOf(m), 1);
  for (const x of r.replies) {
    const t = Date.parse(/Z|[+-]\d\d:?\d\d$/.test(x.at) ? x.at : `${x.at.replace(" ", "T")}Z`);
    pending.push({
      at: Number.isNaN(t) ? now + 36e5 : Math.max(t, now + 6e4),
      from: to,
      text: x.text,
    });
  }
}
/** Messages that went out, and what comes of them. */
async function deliver(messages: { to: string; text: string }[]) {
  for (const m of messages) note("message", m.text, { from: "coordinator", to: m.to });
  await Promise.all(messages.map((m) => played(m.to, m.text)));
}

// ---- the lead

const LEAD = `You are the lead of a running case. An assistant reads what people write, and drafts what they get; nothing goes out without you. You know the process and what its owner settled. You are sensible and quick: you let a good draft go as it is, change what is wrong in it, and drop what should not be sent. You know of the case only what you are shown; do not invent facts about it. What others have to decide by the process, you do not decide for them.

<process>
${source}
</process>

<settled-by-its-owner>
${answers.map((a: Json) => `- ${a.question}\n  ${a.answer}`).join("\n")}
</settled-by-its-owner>

<plan>
${planText(plan)}</plan>

<people>
${Object.entries(cast)
  .map(([p, x]) => `- ${p}: ${x.roles.join(", ")}`)
  .join("\n")}
</people>`;
async function leadSends(to: string, draft: string, why: string) {
  const r = await paid("lead", () =>
    ask({
      label: label("lead"),
      system: LEAD,
      schema: obj({ do: { type: "string", enum: ["send", "drop"] }, text, why: text }),
      prompt: `It is ${when(now)}. A draft to ${to}:\n\n<draft>\n${draft}\n</draft>\n\nWhy it was written:\n${why}\n\nSend it or drop it? \`text\`: "" to send it as it stands, else your wording. \`why\`: if you change or drop it, in a sentence; else "".`,
    }),
  );
  note("lead", `${r.do}${r.text ? ", changed" : ""}: ${r.why}`, {
    to,
    ...(r.text || r.do === "drop" ? { draft } : {}),
    changed: !!r.text,
    do: r.do,
  });
  return r;
}
async function leadCloses(why: string) {
  const r = await paid("lead", () =>
    ask({
      label: label("lead"),
      system: LEAD,
      schema: obj({ close: { type: "boolean" }, why: text }),
      prompt: `It is ${when(now)}. The assistant thinks that the case is over: ${why}\n\nWhat was said last:\n${talkOf().slice(-5000)}\n\nClose it? If not, say in \`why\` what is still to be done.`,
    }),
  );
  note("lead", `${r.close ? "closes the case" : "does not close it"}: ${r.why}`, {
    do: r.close ? "close" : "keep",
  });
  return r;
}

// ---- the two sides

const events = (c.events ?? []).map((e: Json) => ({ ...e, at: Date.parse(e.at) }));
for (const o of json("opening.json")) pending.push({ ...o, at: Date.parse(o.at) });
/** Goes on to the next moment something happens; what people write then. */
function onward(wake: number): Reply[] | undefined {
  const next = Math.min(...pending.map((p) => p.at), ...events.map((e: Json) => e.at), wake);
  if (next === Number.POSITIVE_INFINITY) return;
  now = Math.max(now, next);
  const got: Reply[] = [];
  for (const e of events.filter((x: Json) => x.at <= now)) {
    events.splice(events.indexOf(e), 1);
    got.push({ at: e.at, from: e.from, text: e.says.replace(/^To the committee:\s*/, "") });
  }
  for (const p of pending.filter((x) => x.at <= now)) {
    pending.splice(pending.indexOf(p), 1);
    got.push(p);
  }
  got.sort((a, b) => a.at - b.at);
  for (const x of got) note("reply", x.text, { from: x.from, to: "coordinator" });
  return got;
}
const over = () => spent.usd > LIMIT || log.filter((e) => e.kind === "message").length > 150;
const DAY = 864e5;

async function guide() {
  const out_: { to: string; text: string }[] = [];
  const side_ = <T>(f: () => Promise<T>) => paid("side", f);
  const g = await openGuide({
    now: () => now,
    act: (op, x, r) => {
      if (op === "read") return side_(() => read(r, x.n, label("read")));
      if (op === "write") return side_(() => write(r, x.draft, now, label("write")));
      if (op === "check") return side_(() => check(r, x.draft, now, label("check")));
      out_.push({ to: r.drafts[x.draft].to, text: r.drafts[x.draft].text });
      return Promise.resolve({ at: now });
    },
  });
  const LINE = obj(
    {
      kind: { type: "string", enum: ["fact", "tell", "move", "wait"] },
      fact: text,
      value: text,
      of: text,
      to: text,
      what: text,
      line: text,
      stage: text,
      until: text,
    },
    ["kind"],
  );
  async function settles(r: Records, id: string) {
    const d = r.desk[id];
    if (d.kind === "close") {
      const x = await leadCloses(d.why);
      return { do: x.close ? "close" : "keep", desk: id, why: x.why, lines: [] };
    }
    const said = d.n && r.inbox[d.n]?.text;
    const l = d.line;
    const what =
      d.kind === "unclear"
        ? `${d.from} wrote:\n\n<message>\n${said}\n</message>\n\nThe words in question: "${l.sentence}"\nWhat the assistant takes them to mean: ${l.kind === "fact" ? `${l.fact} = ${l.value} (${factOf(plan, l.fact)?.says ?? "not in the plan"})` : (l.what ?? l.kind)}\nWhy it does not count by itself: ${d.why}`
        : d.kind === "late"
          ? `${d.who} owes this and does not answer: ${d.what}\n${d.why}. (What is owed: "${d.owed}")`
          : d.kind === "stuck"
            ? `${d.why} These storylines wait: ${d.waiting}. How does it go on?`
            : `${d.why} (storyline ${d.line}, stage ${d.stage}). How does it go on?`;
    const x = await paid("lead", () =>
      ask({
        label: label("lead"),
        system: LEAD,
        schema: obj({ lines: list(LINE), why: text }),
        prompt: `It is ${when(now)}. The assistant asks you.\n\n${what}\n\nWhere the case is: ${Object.entries<Json>(
          r.lines,
        )
          .map(
            ([k, v]) =>
              `${k}: ${v.is === "over" ? "over" : `${v.stage}${v.is === "waiting" ? " (not begun)" : ""}`}`,
          )
          .join("; ")}
Settled: ${
          Object.entries<Json>(r.facts)
            .filter(([, f]) => !f.gone)
            .map(([k, f]) => `${k} = ${String(f.value).slice(0, 160)}`)
            .join("; ") || "nothing"
        }

What follows? \`lines\`, none if nothing: {kind "fact", fact, value ("yes", an option, an ISO date or the words), of: the person, for a fact from each} settles a fact of the plan; {kind "tell", to: a person or a role, what} has something said or asked; {kind "move", line, stage} takes a storyline to a stage or to "over"; {kind "wait", until: ISO} waits longer for what is owed. \`why\`: in a sentence.`,
      }),
    );
    const lines = x.lines
      .map((y: Json) => (y.kind === "wait" ? { ...y, owed: d.owed } : y))
      // what the lead gets wrong in form does not go in, as a page would not take it
      .filter((y: Json) =>
        y.kind === "fact"
          ? factOf(plan, y.fact) &&
            (factOf(plan, y.fact).kind !== "date" || !Number.isNaN(Date.parse(y.value)))
          : y.kind === "move"
            ? plan.storylines.some(
                (s: Json) =>
                  s.id === y.line &&
                  (y.stage === "over" || s.stages.some((z: Json) => z.id === y.stage)),
              )
            : y.kind === "wait"
              ? y.owed && !Number.isNaN(Date.parse(y.until))
              : y.to && y.what,
      );
    note(
      "lead",
      `settles "${(l?.sentence ?? d.why).slice(0, 200)}": ${x.why} ${JSON.stringify(lines)}`,
      { do: "settle", asked: d.kind },
    );
    return { do: "settle", desk: id, why: x.why, lines };
  }
  async function calm() {
    for (let i = 0; i < 40 && !g.closed() && !over(); i++) {
      if (out_.length) await deliver(out_.splice(0));
      const r = await g.records();
      const drafts = Object.keys(r.drafts).filter((d) => r.drafts[d].ready && !r.drafts[d].is);
      const desk = Object.keys(r.desk).filter((d) => !r.desk[d].closed && !r.desk[d].quiet);
      if (!drafts.length && !desk.length) {
        if (g.wake() > now + 61_000) return;
        now = Math.max(now, g.wake());
        await g.tick();
        continue;
      }
      // First what is open, since it may change what is to be sent.
      const acts = desk.length
        ? await Promise.all(desk.map((d) => settles(r, d)))
        : await Promise.all(
            drafts.map(async (d) => {
              const x = await leadSends(r.drafts[d].to, r.drafts[d].text, whyText(r, d, now));
              return { do: x.do, draft: d, why: x.why, ...(x.text ? { text: x.text } : {}) };
            }),
          );
      for (const act of acts)
        if (!g.closed()) await g.handle({ kind: "lead", from: "the lead", act });
    }
  }
  await g.handle({ kind: "start", plan, cast });
  await calm();
  while (!g.closed() && !over()) {
    const got = onward(g.wake());
    if (!got) break;
    for (const x of got) await g.handle({ kind: "message", from: x.from, text: x.text });
    await g.tick();
    await calm();
  }
  const r = await g.records();
  writeFileSync(
    join(out, "records.json"),
    `${JSON.stringify({ ...r, plan: undefined }, null, 1)}\n`,
  );
  const end = g.closed()
    ? Object.values<Json>(r.desk)
        .filter((d) => d.kind === "close")
        .at(-1)?.end
    : over()
      ? "cut off"
      : "stopped: it waits for nothing";
  g.stop();
  return end;
}

async function plain() {
  const system = `You coordinate one case of the process below with real people, from its start to its end. Nobody else watches over it: what you do not send is not sent, and what you forget is forgotten.

<process>
${source}
</process>

<settled-by-its-owner>
${answers.map((a: Json) => `- ${a.question}\n  ${a.answer}`).join("\n")}
</settled-by-its-owner>

<plan>
This plan was made from the text and those answers. It is there to help you; the text counts.
${planText(plan)}</plan>

<people>
${Object.entries(cast)
  .map(([p, x]) => `- ${p}: ${x.roles.join(", ")}`)
  .join("\n")}
</people>

How you work: each time you are woken you see the time and what has come in. Do what is due, then rest by returning:
- \`messages\`: what to send now, each \`to\` one of the people by the name above, with its \`text\`, and \`why\` you send it, for the lead. They read nothing else of yours. The lead of the case looks at each message before it goes out and may change or drop it; you hear of that.
- \`askLead\`: what you want the lead to settle, or "".
- \`wakeAt\`: when to wake you even if nobody writes (ISO, UTC), or "" for only when somebody writes.
- \`ended\`: how the case ended, once it has, in a sentence; else "".
Write short and friendly, give times in UTC, and make up nothing.`;
  const TURN = obj({
    messages: list(obj({ to: { type: "string", enum: Object.keys(cast) }, text, why: text })),
    askLead: text,
    wakeAt: text,
    ended: text,
  });
  const session = randomUUID();
  let first = true;
  let incoming = "The case begins.";
  let idle = 0;
  while (!over()) {
    const r = await paid("side", () =>
      ask({
        label: label("plain"),
        system,
        schema: TURN,
        session,
        first,
        cwd: join(process.env.SCRATCH ?? "/tmp", "plain"),
        prompt: `It is now ${when(now)}.\n\n${incoming}`,
      }),
    );
    first = false;
    const told: string[] = [];
    const sent: { to: string; text: string }[] = [];
    const [answer] = await Promise.all([
      r.askLead
        ? paid("lead", () =>
            ask({
              label: label("lead"),
              system: LEAD,
              schema: obj({ answer: text }),
              prompt: `It is ${when(now)}. The assistant asks you: ${r.askLead}\n\nWhat was said last:\n${talkOf().slice(-3000)}\n\nAnswer in one or two sentences.`,
            }),
          )
        : undefined,
      ...r.messages.map(async (m: Json) => {
        const x = await leadSends(m.to, m.text, m.why);
        if (x.do === "send") sent.push({ to: m.to, text: x.text || m.text });
        if (x.do === "drop") told.push(`The lead did not send your message to ${m.to}: ${x.why}`);
        else if (x.text)
          told.push(
            `The lead changed your message to ${m.to} (${x.why}). It went out as: ${x.text}`,
          );
      }),
    ]);
    if (answer) {
      note("lead", `asked "${r.askLead.slice(0, 300)}": ${answer.answer}`, {
        do: "settle",
        asked: "plain",
      });
      told.push(`The lead answers: ${answer.answer}`);
    }
    await deliver(sent);
    if (r.ended) {
      const x = await leadCloses(r.ended);
      if (x.close) return r.ended;
      told.push(`The lead does not close the case: ${x.why}`);
    }
    if (told.length && (answer || r.ended || told.some((t) => t.includes("did not send")))) {
      incoming = told.join("\n\n");
      if (++idle < 4) continue;
    }
    const t = r.wakeAt
      ? Date.parse(/Z|[+-]\d\d:?\d\d$/.test(r.wakeAt) ? r.wakeAt : `${r.wakeAt.replace(" ", "T")}Z`)
      : Number.NaN;
    let got = onward(Number.isNaN(t) ? Number.POSITIVE_INFINITY : Math.max(t, now + 6e4));
    if (!got) {
      if (++idle > 6) break;
      now += DAY;
      got = [];
    } else idle = 0;
    incoming = [
      ...told,
      got.length
        ? got.map((x) => `From ${x.from}: ${x.text}`).join("\n\n")
        : "Nobody wrote; you are woken because the time has come.",
    ].join("\n\n");
  }
  return over() ? "cut off" : "stopped: it waits for nothing";
}

/** The plain agent as it is made for a real case (../../plain-agent): the same core, and a lead who sees what its page shows. */
async function agent() {
  const people = Object.fromEntries(
    Object.entries(cast).map(([p, x]) => [p, x.roles.join(", ") || p]),
  );
  const k: Case = { source, answers, plan, log: [{ at: now, kind: "start", text: "", people }] };
  const add = (x: Json) => k.log.push(act(k.log, now, x));
  let turns = 0; // at one moment
  while (!over()) {
    let s = stateOf(k.log);
    if (s.unseen || (s.wakeAt ?? Number.POSITIVE_INFINITY) <= now) {
      if (++turns > 6) return "stopped: it does not come to rest";
      const r = await paid("side", () => ask({ label: label("agent"), ...question(k, now) }));
      k.log.push(turned(k, r, now));
      s = stateOf(k.log);
      const sent: { to: string; text: string }[] = [];
      for (const q of s.questions) {
        const a = await paid("lead", () =>
          ask({
            label: label("lead"),
            system: LEAD,
            schema: obj({ answer: text }),
            prompt: `It is ${when(now)}. The assistant asks you: ${q.text}\n\nWhat was said so far:\n${talk(k.log).slice(-6000)}\n\nAnswer in one or two sentences.`,
          }),
        );
        note("lead", `asked "${q.text.slice(0, 300)}": ${a.answer}`, {
          do: "settle",
          asked: "agent",
        });
        add({ kind: "answer", question: q.id, text: a.answer });
      }
      await Promise.all(
        s.drafts.map(async (d) => {
          // The lead has the whole page before them: what somebody else said often is what a draft rests on.
          const x = await leadSends(
            d.to,
            d.text,
            `${d.why}\n\nEverything said so far, with everybody:\n${talk(k.log)}`,
          );
          add({ kind: x.do, draft: d.id, text: x.text, why: x.why });
          if (x.do === "send") sent.push({ to: d.to, text: x.text || d.text });
        }),
      );
      await deliver(sent);
      if (s.ended) {
        const x = await leadCloses(s.ended.text);
        if (x.close) return s.ended.text;
        add({ kind: "keep", text: x.why });
      }
      writeFileSync(join(out, "case.json"), `${JSON.stringify(k.log, null, 1)}\n`);
      continue;
    }
    const got = onward(s.wakeAt ?? Number.POSITIVE_INFINITY);
    if (!got) return "stopped: it waits for nothing";
    turns = 0;
    for (const x of got) add({ kind: "from", from: x.from, text: x.text });
  }
  return "cut off";
}

const began = Date.now();
note("start", c.given);
const end = await (side === "guide" ? guide() : side === "agent" ? agent() : plain());
note("end", end);
const leads = log.filter((e) => e.kind === "lead");
const row = {
  side,
  run,
  end,
  messages: log.filter((e) => e.kind === "message").length,
  replies: log.filter((e) => e.kind === "reply").length,
  days: Math.round(((now - Date.parse(c.start)) / DAY) * 10) / 10,
  lead: {
    drafts: leads.filter((e) => ["send", "drop"].includes(e.do)).length,
    changed: leads.filter((e) => e.changed).length,
    dropped: leads.filter((e) => e.do === "drop").length,
    questions: leads.filter((e) => e.do === "settle").length,
  },
  usd: Math.round(spent.usd * 1000) / 1000,
  sec: Math.round((Date.now() - began) / 1000),
};
writeFileSync(join(out, "row.json"), `${JSON.stringify(row)}\n`);
console.log(JSON.stringify(row));
process.exit(0);
