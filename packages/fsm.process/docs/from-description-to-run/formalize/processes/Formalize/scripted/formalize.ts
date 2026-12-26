// Formalize's stand-ins, exported under the state's name: played by default, so the scripted paths run offline.
// Each decides only from what the real agent also gets: its inputs, its folder, the prompt (a send-back's reason).
// The sample sources live in sources.json (fixtures/setup.sh writes the fake sources from it), keyed by file name.
import inventoryTable from "./inventory.json";
import sources from "./sources.json";

type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const enc = (s: string) => [new TextEncoder().encode(s)];
const dec = new TextDecoder();
async function read(call: Call, p: string): Promise<string | undefined> {
  let out = "";
  let any = false;
  for await (const chunk of call.files.read(p)) {
    out += dec.decode(chunk, { stream: true });
    any = true;
  }
  return any ? out : undefined;
}
const readJson = async (call: Call, p: string) => {
  const t = await read(call, p);
  try {
    return t ? JSON.parse(t) : undefined;
  } catch {
    return undefined;
  }
};
const put = (call: Call, p: string, t: string) => call.files.write(p, enc(t));
const pretty = (v: unknown) => `${JSON.stringify(v, null, 2)}\n`;
const reasonOf = (call: Call) => /## How the previous visit ended\n\n(.*)/.exec(call.prompt)?.[1];
const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
const nameOf = (path: unknown) => String(path ?? "").split("/").pop() ?? "";

export async function Intake(call: Call) {
  const name = nameOf(call.inputs.source);
  if (/^missing(\.md)?$/.test(name)) throw new Error(`cannot read ${call.inputs.source}`); // the real agent could not copy it either
  // A source outside the table (a real path's dry run) plays the sample: the stand-ins know no other text.
  const text = (sources as Record<string, string>)[name] ?? (sources as Record<string, string>)["sample.md"];
  await put(call, "/source.md", text);
  return { outputs: {}, summary: "Copied the source." };
}

// One table row per line of the sample sources; a line it does not know is ignored with a reason.
export async function Inventory(call: Call) {
  const source = (await read(call, "/source.md")) ?? "";
  const table = inventoryTable as Record<string, any>;
  const items: any[] = [];
  const lines: any[] = [];
  source.split("\n").forEach((line, i) => {
    if (!line.trim()) return;
    const row = table[line];
    if (row === undefined) return void lines.push({ line: i + 1, ignored: "not part of the process" });
    if (typeof row === "string") return void lines.push({ line: i + 1, ignored: row });
    for (const it of row) {
      if (it.same) continue;
      // Typographic quotes copied as straight ones: the mistake the check refuses (a fixture line holds “ ”).
      items.push({ ...it, quote: String(it.quote).replace(/[“”]/g, '"') });
    }
    lines.push({ line: i + 1, items: row.map((it: any) => it.id) });
  });
  const processes = (table["#processes"] as any[]).map((p) => ({ ...p, from: p.from.filter((id: string) => items.some((it) => it.id === id)) }));
  await put(call, "/model/inventory.json", pretty({ items, processes, lines }));
  return { outputs: {}, summary: `${items.length} items.` };
}

// The owner answers each open question; nothing in the sample settles them, so each is an assumption with its reason.
export async function Owner(call: Call) {
  const qs = list((await readJson(call, "/model/questions.json"))?.questions);
  const answers = qs.map((q) => ({
    id: q.id,
    answer: /decline/.test(q.id) ? `assume: a decline at ${q.about} closes the request, as the lead's does` : `assume: ${q.options?.[0] ?? "the simplest reading of the source"}`,
    reason: "The source does not say; this keeps the process closest to its other rules.",
  }));
  await put(call, "/model/round-answers.json", pretty({ answers }));
  return { outputs: {}, summary: `${answers.length} answers.` };
}

// Events from the states' ways out. The first visit joins two facts in one (the check's lint refuses it); a revise fixes it.
const camel = (s: string) => {
  const words = s.toLowerCase().replace(/[^a-z ]/g, "").split(" ").filter(Boolean);
  return words.map((w, i) => (i ? w[0].toUpperCase() + w.slice(1) : w)).join("") || "done";
};
export async function Events(call: Call) {
  const model = (await readJson(call, "/model/model.json")) ?? {};
  const revised = !!reasonOf(call);
  const events: any[] = [];
  for (const s of list(model.states?.states)) {
    const declines = list(s.next).some((n) => /declin/.test(n.when));
    const ends = list(model.states?.ends).map((e) => String(e.name));
    const closing = list(model.states?.states).flatMap((x) => list(x.next)).find((n) => /declin/.test(n.when))?.to ?? ends[ends.length - 1];
    const next = s.kind === "person" && !declines ? [...list(s.next), { when: "declined", to: closing }] : list(s.next); // every form can be declined
    for (const n of next) {
      if (/days pass/.test(n.when)) {
        const measure = { of: "time since the request was submitted", threshold: "reviewWindowMs (2 days)" };
        events.push({ state: s.id, event: "expired", fact: "The clock passed the review window.", observedOn: "clock", measure, sender: "(clock)", to: n.to });
        continue;
      }
      const event = /declin/.test(n.when) ? "declined" : /sent back/.test(n.when) ? "sendBack" : /passed/.test(n.when) ? "written" : camel(n.when);
      const agent = s.kind === "agent";
      const fact = agent
        ? `The ${s.role}'s work for ${s.id} passed the check.`
        : event === "approved" && s.id === "Review" && !revised
          ? `The ${s.role} read the note and approved the request.`
          : `The ${s.role} ${event === "declined" ? "declined the form" : event === "sendBack" ? "sent the note back" : `${n.when} the request`}.`;
      events.push({ state: s.id, event, fact, observedOn: agent ? "entity" : "actor", sender: agent ? "(check)" : s.role, to: n.to });
    }
    if (s.kind === "agent") {
      events.push({ state: s.id, event: "revise", fact: `The check found the ${s.id} output failing its check.`, observedOn: "entity", sender: "(check)", to: s.id });
      events.push({ state: s.id, event: "failed", fact: "The work failed.", observedOn: "system", sender: "(check)", to: "failed" });
    }
  }
  await put(call, "/model/events.json", pretty({ events }));
  return { outputs: {}, summary: `${events.length} events.` };
}

// A one-process chart; the validator's output as it reads before code (P1, A3) or after it (valid:).
// Under "A request of more than 1000 hours …" the first visit words an event with the parameter's default (the
// text check refuses it) and a revise names the parameter. A "texts only" reason rewords the description alone.
const HOURS = "A request of more than 1000 hours needs a second look.";
// A cross-collection rule (requests of one employee checked against each other): the one leaf a table cannot express.
const OVERLAP = "No two requests of one employee may overlap.";
// An outside world an agent drives (a coded stand-in, residue of kind standin): the player leaves that state out.
const WORLD = "The calendar is a service the assistant books through.";
export async function Chart(call: Call) {
  const model = (await readJson(call, "/model/model.json")) ?? {};
  const source = (await read(call, "/source.md")) ?? "";
  const states = list(model.states?.states);
  const reason = reasonOf(call);
  const hours = source.split("\n").includes(HOURS);
  const overlap = source.split("\n").includes(OVERLAP);
  const reworded = /^Check: texts only/.test(reason ?? "");
  const hoursEvent = reason ? "The check found the request within hoursLimit." : "The check found the request within 1000 hours.";
  // Every leaf a table (an agent's on its claimed event and output file, a person's on the form's answer), but the
  // overlap rule's leaf, which keeps a trigger (the residue).
  const leaf = (s: any, i: number) => {
    const residue = overlap && s.id === "Review";
    const events = residue
      ? { approved: "The check found no overlapping request." }
      : [
          ...(hours && i === 0 ? [{ event: "withinLimit", when: "vars.hours <= params.hoursLimit", description: hoursEvent }] : []),
          s.kind === "agent"
            ? { event: "done", when: 'outputs.event == "done" && size(outputs.items) > 0', description: "The check found the note naming a taker for each task.", message: "Name a taker for each open task in items." }
            : { event: "done", when: 'forms.review.status == "answered"', description: "The check found the form answered." },
        ];
    return {
      key: s.id,
      description: s.description,
      outcome: s.outcome,
      ...(s.kind === "agent"
        ? { agent: { tools: ["read_data", "Read", "Write"] }, outputs: { variables: [{ name: "event" }, { name: "items", schema: { type: "array", items: { type: "string" } } }] }, rounds: { max: 3, onExhausted: "checkFailed" } }
        : {}),
      events,
    };
  };
  const chart = {
    key: "Leave",
    description: `Take a request through its states.${reworded ? " (reworded)" : reason ? " (revised)" : ""}`,
    outcome: "The request ends as one of the model's ends.",
    constants: { calendar: "team" },
    transitions: [["", "*", states[0]?.id ?? "Start"]],
    states: states.map(leaf),
  };
  const properties = hours ? { hoursLimit: { type: "number", default: 1000 } } : {};
  await put(call, "/out/processes/Leave/process.fsm.json", pretty(chart));
  await put(call, "/out/processes/Leave/process.json", pretty({ name: "Leave", version: 1, description: chart.description, parameters: { type: "object", properties } }));
  for (const s of states.filter((s) => s.kind === "agent")) await put(call, `/out/processes/Leave/prompts/${s.id}.md`, `${s.description}\n\nDone when ${s.outcome}\n`);
  // The stand-in's blind spot: on its first visit the overlap rule's leaf is left without a table and unlisted
  // (the check sends Chart back, the reason naming residue.json).
  const residue = [
    ...(overlap && /residue\.json/.test(reason ?? "") ? [{ process: "Leave", state: "Review", kind: "rule", reason: "No two requests of one employee may overlap: every request of the employee is compared with every other, a check across the whole collection." }] : []),
    ...(source.split("\n").includes(WORLD) ? [{ process: "Leave", state: "Book", kind: "standin", reason: "The calendar is a whole service the assistant books through: its stand-in simulates the service's state." }] : []),
  ];
  await put(call, "/out/logs/residue.json", pretty({ states: residue }));
  const code = (await read(call, "/out/processes/Leave/triggers/leave.ts")) !== undefined;
  const validate = code || !overlap ? "valid: Leave\n" : 'error P1 Leave Leave/Review: leaf "Review" has no trigger in triggers/ and no events table\n';
  await put(call, "/out/logs/validate.txt", validate);
  return { outputs: { processes: ["Leave"] }, summary: "Charted Leave." };
}

// The check's summary, as check.sh prints it. Keyed by a line of the source: "Check the coverage note twice" fails the
// first round on the code; "The calendar may be offline" fails every round (chart, then paths, then code).
export async function Verify(call: Call) {
  const source = (await read(call, "/source.md")) ?? "";
  const model = (await readJson(call, "/model/model.json")) ?? {};
  const round = Number((await readJson(call, "/model/verify.json"))?.round ?? 0) + 1;
  const ends = list(model.states?.ends).map((e) => String(e.name));
  const failing =
    /The calendar may be offline/.test(source) ? (["chart", "paths", "code"][round - 1] ?? "code") : /Check the coverage note twice/.test(source) && round === 1 ? "code" : "none";
  // "Every note names its author.": every path passes on round 1, a lint line names a chart text (texts only).
  const texts = /Every note names its author\./.test(source) && round === 1;
  const lines = ["validate: ok; build: ok", ...ends.map((e) => `PASS       ${e} (${e})`)];
  if (failing !== "none") lines.push(`FAIL       ${ends[0]}-sendback (expected ${ends[0]}, got failed)`);
  if (texts) lines.push('processes/Leave/process.fsm.json: Review.approved "The team lead read the note and approved the request." joins two facts ("and approved"): one event per fact');
  // As check.sh prints it before MAPPING.md exists: the lint's MAPPING.md lines first (Report replaces them).
  await put(call, "/out/logs/check/summary.txt", `MAPPING.md: missing or empty\n${lines.slice(1).join("\n")}\n`);
  const verdict = texts
    ? { round, fault: "chart", failing: [], reason: "Reword Review.approved in Leave's chart as one fact." }
    : failing === "none"
      ? { round, fault: "none", failing: [], reason: "" }
      : { round, fault: failing, failing: [{ path: `${ends[0]}-sendback`, line: lines[lines.length - 1], cause: `the ${failing} is at fault` }], reason: `Fix the ${failing} for the send-back path.` };
  await put(call, "/model/verify.json", pretty(verdict));
  return { outputs: {}, summary: `Round ${round}: ${failing}.` };
}

// MAPPING.md names every end and loop of the model; RESULT.md lists the assumptions; the export is the real agent's (Bash).
export async function Report(call: Call) {
  const model = (await readJson(call, "/model/model.json")) ?? {};
  const answers = list(await readJson(call, "/model/answers.json"));
  // The summary made current: the check's MAPPING.md lines replaced by the lint's, as the prompt's command does.
  const summary = ["MAPPING.md: ok", ...((await read(call, "/out/logs/check/summary.txt")) ?? "").split("\n").filter((l) => l && !/^MAPPING\.md/.test(l))].join("\n");
  await put(call, "/out/logs/check/summary.txt", `${summary}\n`);
  const ends = list(model.states?.ends);
  const loops = list(model.states?.loops);
  const mapping = [
    "# MAPPING",
    "",
    "## Stages",
    "",
    "| source | state | kind |",
    "| --- | --- | --- |",
    ...list(model.states?.states).map((s) => `| "${s.description}" | \`Leave/${s.id}\` | ${s.kind} |`),
    ...ends.map((e) => `| end | \`${e.name}\` | ${e.requires} |`),
    ...loops.map((l) => `| loop | \`${l.from}\` back to \`${l.back}\` | ${l.bound === null || l.bound === undefined ? "no limit: the person leaves it" : `at most ${l.bound} rounds`} |`),
    "",
    "## Cast",
    "",
    "| role | states |",
    "| --- | --- |",
    ...list(model.cast?.roles).map((r) => `| ${r.name} | ${list(model.states?.states).filter((s) => s.role === r.name).map((s) => `\`${s.id}\``).join(", ")} |`),
    "",
    "## Goals",
    "",
    `- \`Leave\` ends on ${ends.map((e) => `\`${e.name}\``).join(", ")}.`,
    "",
  ].join("\n");
  const result = [
    "# RESULT",
    "",
    "```",
    summary.trim(),
    "```",
    "",
    "## Questions",
    "",
    "| id | answer | kind | answered by |",
    "| --- | --- | --- | --- |",
    ...answers.map((a) => `| ${a.id} | ${a.answer} | ${a.kind} | ${a.by === "expert" ? "expert" : "owner agent"} |`),
    "",
  ].join("\n");
  await put(call, "/out/MAPPING.md", mapping);
  await put(call, "/out/RESULT.md", result);
  await put(call, "/out/logs/mapping.txt", "MAPPING.md: ok\n");
  return { outputs: { exportedTo: call.inputs.target }, summary: "Reported." };
}
