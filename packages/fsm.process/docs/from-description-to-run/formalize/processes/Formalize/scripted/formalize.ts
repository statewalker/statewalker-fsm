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
// fz7: the owner's answer decided Review's approval (the event names it): a path must take Review:approved.
const PROOF = "The owner settles how the lead approves.";
export async function Events(call: Call) {
  const model = (await readJson(call, "/model/model.json")) ?? {};
  const proof = ((await read(call, "/source.md")) ?? "").split("\n").includes(PROOF);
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
      // The rule drafted for Chart: an agent's claimed event, a form's answer or decline.
      const when = agent
        ? `outputs.event == "${event}"`
        : event === "declined"
          ? 'forms.review.status == "declined"'
          : `forms.review.status == "answered" && forms.review.value.decision == "${event}"`;
      const answer = proof && s.id === "Review" && event === "approved" ? { answer: "states:approve:Review" } : {};
      events.push({ state: s.id, event, fact, observedOn: agent ? "entity" : "actor", sender: agent ? "(check)" : s.role, to: n.to, when, ...answer });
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
// A form showing the run's data: the first visit lists it as residue code (a handler would open it), which the check
// refuses (${} and defaults do it); a revise words the form with ${} and lists no residue.
const SHOWS = "The lead's form shows the request and its coverage note.";
// A fan-out: one child per open task (spawn), each handing its line back (write, shared: true), composed into
// cover.md (write): no residue, so no Code child.
const FANOUT = "Each open task gets its own coverage line, written at the same time.";
// A set nobody reads: the first visit sets mood, which no rule, text, write, spawn, input or outcome reads.
const MOOD = "The lead's mood is noted.";
// fz6: a declined review closes the request (the paths' stage generates the decline paths) and a blank reason is asked
// again (the engine's re-ask, a path through it); a coverage line read back by a computed shared path (the lint).
const DECLINES = "A declined review closes the request, and a blank reason is asked again.";
const COMPUTED = "The note reads each task's line back by its name.";
// fz6 (hierarchy): the request's handling is one composite; the first visit gives it no description or outcome and
// has the agent's prompt read teamSize, which nothing declares as an input (ChartTexts' lint); the fix declares both.
const PHASE = "The request's handling is one phase, sized by the team.";
// fz6: the paths' stage finds the chart at fault once (a chartFault), and Chart's fix keeps every route.
const FAULT = "The paths' stage finds the chart wrong once.";
// fz6: two agent states write one list, required in both on the first visit (the lint: "declared outputs did not change").
const SHARED_OUTPUT = "Both assistants keep the same task list.";
// fz7 (tiers): the first chart pins the assistant to a vendor's model and sets no tier or effort (ChartTexts' lint);
// the fix puts a tier and an effort on the root, which the agent state inherits.
const MODEL = "The assistant runs on a named model.";
// fz7: the lead's form is pre-filled from the request (defaults vars.reason). Under INVENTED the first chart adds a
// condition the source does not state (the reason must differ from the one shown, fz6/s1), which the lint refuses;
// RESUBMIT draws it right at once (its paths' repeat is the test). PROOF names Review's approval approved.
const INVENTED = "The lead re-edits the reason before sending it on.";
const RESUBMIT = "The lead may resubmit the reason as it stands.";
export async function Chart(call: Call) {
  const model = (await readJson(call, "/model/model.json")) ?? {};
  const source = (await read(call, "/source.md")) ?? "";
  const states = list(model.states?.states);
  const reason = reasonOf(call);
  const hours = source.split("\n").includes(HOURS);
  const overlap = source.split("\n").includes(OVERLAP);
  const reworded = /^Check: texts only/.test(reason ?? "");
  const has = (line: string) => source.split("\n").includes(line);
  const showsAsResidue = has(SHOWS) && !/names nothing a table cannot do|a form shows the run's data/.test(reason ?? "");
  const fanout = has(FANOUT);
  const mood = has(MOOD) && !/sets mood, which no rule/.test(reason ?? "");
  const hoursEvent = reason ? "The check found the request within hoursLimit." : "The check found the request within 1000 hours.";
  // Every leaf a table (an agent's on its claimed event and output file, a person's on the form's answer), but the
  // overlap rule's leaf, which keeps a trigger (the residue).
  // Style code (fz6's experiment): the same leaves with events as { name: fact } and every leaf in the residue.
  const codeStyle = call.inputs.style === "code";
  const declines = has(DECLINES) && !codeStyle;
  const computed = has(COMPUTED) && !/by a computed path/.test(reason ?? "");
  const sharedRequired = has(SHARED_OUTPUT) && !/declared outputs did not change/.test(reason ?? "");
  const pinned = has(MODEL) && !/sets agent\.model|has no agent\.tier/.test(reason ?? "");
  const prefill = (has(INVENTED) || has(RESUBMIT)) && !codeStyle;
  const invented = has(INVENTED) && !/which the form's defaults pre-fill/.test(reason ?? "");
  const approvedEvent = has(PROOF) ? "approved" : "done";
  const leaf = (s: any, i: number) => {
    const residue = (overlap && s.id === "Review") || codeStyle;
    const events = codeStyle
      ? s.kind === "agent"
        ? { done: "The check found the note naming a taker for each task.", revise: "The check found a task without a taker.", checkFailed: "The check failed three times." }
        : { done: "The check found the form answered." }
      : residue
      ? { approved: "The check found no overlapping request." }
      : [
          ...(hours && i === 0 ? [{ event: "withinLimit", when: "vars.hours <= params.hoursLimit", description: hoursEvent }] : []),
          ...(s.kind === "agent"
            ? [{
                event: "done",
                when: 'outputs.event == "done" && size(outputs.items) > 0',
                description: "The check found the note naming a taker for each task.",
                message: "Name a taker for each open task in items.",
                ...(fanout || mood ? { set: { ...(fanout ? { tasks: "outputs.items" } : {}), ...(mood ? { mood: '"calm"' } : {}) } } : {}),
              }]
            : declines
              ? [
                  { event: "declined", when: 'forms.review.status == "declined"', description: "The check found the form declined." },
                  { event: "done", when: 'forms.review.status == "answered" && forms.review.value.reason.trim() != ""', description: "The check found the form answered with a reason.", message: "Give a reason that is not blank." },
                ]
              : prefill
                ? [{ event: "done", when: `forms.review.status == "answered"${invented ? " && forms.review.value.reason != vars.reason" : ""}`, description: "The check found the form answered.", ...(invented ? { message: "Change the reason." } : {}) }]
                : [{ event: approvedEvent, when: 'forms.review.status == "answered"', description: "The check found the form answered." }]),
          ...(computed && s.kind === "agent" ? [{ event: "done", when: 'shared["cover/" + vars.task + ".md"] != ""', description: "The check found the task's line." }] : []),
        ];
    // A person's form worded from the run's data: ${} in its message and a field's description, a default.
    const asks = prefill && s.kind === "person"
      ? { asks: { review: { kind: "questions", message: "Review the leave request.", schema: { type: "object", properties: { reason: { type: "string", description: "The reason, as the employee gave it." } } }, defaults: { reason: "vars.reason" } } } }
      : declines && s.kind === "person"
      ? { asks: { review: { kind: "questions", message: "Review the leave request.", schema: { type: "object", properties: { reason: { type: "string", description: "Why." } } } } } }
      : has(SHOWS) && s.kind === "person"
        ? {
            asks: {
              review: {
                kind: "questions",
                message: "Review the leave request (${vars.dates}): ${vars.reason}. The coverage note names ${size(vars.items)} takers.",
                schema: { type: "object", properties: { decision: { type: "string", enum: ["approve", "decline"], description: "Approve the leave of ${vars.dates}." } } },
                defaults: { decision: '"approve"' },
              },
            },
          }
        : {};
    return {
      key: s.id,
      description: s.description,
      outcome: s.outcome,
      ...(s.kind === "agent"
        ? { agent: { ...(pinned ? { model: "claude-sonnet-5-6" } : {}), tools: ["read_data", "Read", "Write"] }, outputs: { variables: [{ name: "event" }, { name: "items", ...(sharedRequired ? {} : { required: false }), schema: { type: "array", items: { type: "string" } } }] }, ...(codeStyle ? {} : { rounds: { max: 3, onExhausted: "checkFailed" } }) }
        : {}),
      ...asks,
      events,
    };
  };
  // The fan-out: Cover spawns one Task child per open task and joins them in its rules; Compose writes cover.md from
  // what the children handed back (shared data).
  const fanStates = fanout
    ? [
        {
          key: "Cover",
          description: "Start one Task child per open task and wait for them.",
          outcome: "Every task's line is in the shared data, cover/<task>.md.",
          inputs: { variables: [{ name: "tasks" }] },
          outputs: { variables: [{ name: "covered" }] },
          spawns: ["Task"],
          spawn: { forEach: "vars.tasks", key: '"task-" + slug(item) + "-v" + string(state.visit)', process: "Task", parameters: { task: "item" }, into: "covered" },
          events: [
            { event: "covered", when: 'children.all(c, c.status == "done" && c.end == "published")', description: "The join found every task's line published." },
            { event: "lost", when: 'children.exists(c, c.status != "pending" && c.end != "published")', description: "The join found a task ended without its line." },
          ],
        },
        {
          key: "Compose",
          description: "Compose cover.md from the tasks' lines.",
          outcome: "cover.md holds a line per task.",
          inputs: { variables: [{ name: "tasks" }] },
          outputs: { files: [{ path: "cover.md" }] },
          write: [{ path: '"cover.md"', content: '"# Coverage\\n\\n" + join(vars.tasks.map(t, shared["cover/" + slug(t) + ".md"]), "\\n")' }],
          events: [{ event: "composed", when: 'files["cover.md"] != ""', description: "The handler found cover.md written." }],
        },
      ]
    : [];
  const task = {
    key: "Task",
    description: "Write one task's coverage line and hand it back.",
    outcome: "cover/<task>.md in the run's shared data.",
    transitions: [["", "*", "Write"], ["Write", "drafted", "Publish"], ["Write", "dropped", ""], ["Publish", "published", ""]],
    states: [
      {
        key: "Write",
        description: "A colleague writes who takes the task.",
        outcome: "text names the taker.",
        outputs: { variables: [{ name: "text" }] },
        asks: { line: { kind: "questions", message: "Who takes ${params.task}?", schema: { type: "object", properties: { text: { type: "string", description: "The taker of ${params.task}." } } }, defaults: { text: '"Ana takes " + params.task + "."' } } },
        events: [
          { event: "drafted", when: 'forms.line.status == "answered"', description: "The colleague named the taker.", set: { text: "forms.line.value.text" } },
          { event: "dropped", when: 'forms.line.status in ["declined", "expired"]', description: "The colleague declined the form." },
        ],
      },
      {
        key: "Publish",
        description: "Hand the line back to the parent.",
        outcome: "cover/<task>.md holds the line.",
        inputs: { variables: [{ name: "text" }] },
        write: [{ path: '"cover/" + slug(params.task) + ".md"', content: "vars.text", shared: true }],
        events: [{ event: "published", when: "true", description: "The handler found the line handed back." }],
      },
    ],
  };
  const phase = has(PHASE);
  const phaseFixed = phase && /has no description and no outcome|which neither \w+ nor a state above it declares/.test(reason ?? "");
  const leafStates = [...states.map(leaf), ...fanStates];
  const handle = {
    key: "Handle",
    ...(phaseFixed
      ? {
          description: "Handle the request from its coverage note to the head's approval, for a team of teamSize.",
          outcome: "The request ends as one of the model's ends, its coverage note naming a taker per task.",
          inputs: { variables: [{ name: "teamSize" }] },
          outputs: { variables: [{ name: "items", required: false }] },
        }
      : {}),
    transitions: [["", "*", states[0]?.id ?? "Start"]],
    states: leafStates,
  };
  const chart = {
    key: "Leave",
    description: `Take a request through its states.${reworded ? " (reworded)" : reason ? " (revised)" : ""}`,
    outcome: "The request ends as one of the model's ends.",
    ...(pinned ? {} : { agent: { tier: "normal", effort: "medium" } }),
    constants: { calendar: "team" },
    transitions: [
      ["", "*", states[0]?.id ?? "Start"],
      // With declines, the route itself: each state's done to the next, the last's and each decline out of the run.
      ...(declines
        ? states.flatMap((s, i) => [
            [s.id, "done", states[i + 1]?.id ?? ""],
            ...(s.kind === "person" ? [[s.id, "declined", ""]] : []),
          ])
        : []),
    ],
    states: phase ? [handle] : leafStates,
  };
  if (phase) chart.transitions = [["", "*", "Handle"]];
  const properties = {
    ...(hours ? { hoursLimit: { type: "number", default: 1000 } } : {}),
    ...(phase ? { teamSize: { type: "integer", description: "The team's size." } } : {}),
    ...(prefill ? { reason: { type: "string", description: "The employee's reason." } } : {}),
  };
  await put(call, "/out/processes/Leave/process.fsm.json", pretty(chart));
  await put(call, "/out/processes/Leave/process.json", pretty({ name: "Leave", version: 1, description: chart.description, parameters: { type: "object", properties } }));
  for (const s of states.filter((s) => s.kind === "agent"))
    await put(call, `/out/processes/Leave/prompts/${s.id}.md`, `${s.description}${phase ? " With `read_data`, read `teamSize`." : ""}\n\nDone when ${s.outcome}\n`);
  if (fanout) {
    await put(call, "/out/processes/Task/process.fsm.json", pretty(task));
    const props = { task: { type: "string", description: "The open task." } };
    await put(call, "/out/processes/Task/process.json", pretty({ name: "Task", version: 1, description: task.description, parameters: { type: "object", properties: props, required: ["task"] } }));
  }
  // The stand-in's blind spot: on its first visit the overlap rule's leaf is left without a table and unlisted
  // (the check sends Chart back, the reason naming residue.json).
  const residue = [
    ...(overlap && /residue\.json/.test(reason ?? "") ? [{ process: "Leave", state: "Review", kind: "rule", reason: "No two requests of one employee may overlap: every request of the employee is compared with every other, a check across the whole collection." }] : []),
    ...(source.split("\n").includes(WORLD) ? [{ process: "Leave", state: "Book", kind: "standin", reason: "The calendar is a whole service the assistant books through: its stand-in simulates the service's state." }] : []),
    ...(showsAsResidue ? [{ process: "Leave", state: "Review", kind: "code", reason: "Its form shows the request and the coverage note the lead judges: a handler opens it with that message." }] : []),
    ...(codeStyle ? states.filter((s) => !(overlap && s.id === "Review")).map((s) => ({ process: "Leave", state: s.id, kind: "rule", reason: `Style code: its trigger decides ${s.kind === "agent" ? "done, revise or checkFailed from the note" : "done from the form"}.` })) : []),
  ];
  await put(call, "/out/logs/residue.json", pretty({ states: residue }));
  const code = (await read(call, "/out/processes/Leave/triggers/leave.ts")) !== undefined;
  const names = fanout ? ["Leave", "Task"] : ["Leave"];
  const validate = code || (!overlap && !codeStyle) ? `valid: ${names.join(", ")}\n` : 'error P1 Leave Leave/Review: leaf "Review" has no trigger in triggers/ and no events table\n';
  await put(call, "/out/logs/validate.txt", validate);
  return { outputs: { processes: names }, summary: `Charted ${names.join(", ")}.` };
}

// The check's run: its exit status and a summary the Verify stand-in replaces with the round's (it plays the outcome).
export async function Check(call: Call) {
  await put(call, "/out/logs/check/summary.txt", "validate: ok; build: ok\n");
  await put(call, "/out/logs/check/exit.txt", "0\n");
  return { outputs: {}, summary: "Checked." };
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
  // The traces check.sh writes beside each path's log: every leaf of the root on its first rule's event, a fan-out's
  // children in instances. "The check keeps no trace.": none (Measure fails the run).
  if (!source.split("\n").includes("The check keeps no trace.")) {
    const firstEvent = (st: any) => (Array.isArray(st?.events) ? st.events[0]?.event : Object.keys(st?.events ?? {})[0]);
    const stepsOf = (chart: any) => list(chart?.states).map((st) => ({ entered: [chart.key, st.key], event: firstEvent(st), from: [chart.key, st.key] }));
    const root = await readJson(call, "/out/processes/Leave/process.fsm.json");
    const task = await readJson(call, "/out/processes/Task/process.fsm.json");
    const trace = { end: ends[0], steps: stepsOf(root), instances: task ? { "root.1": stepsOf(task) } : {} };
    for (const e of ends) await put(call, `/out/logs/check/${e}.trace.json`, pretty({ ...trace, end: e }));
  }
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
    "## Code",
    "",
    `Style: ${(await readJson(call, "/out/logs/code-size.json"))?.style ?? "tables"}`,
    "",
  ].join("\n");
  await put(call, "/out/MAPPING.md", mapping);
  await put(call, "/out/RESULT.md", result);
  await put(call, "/out/logs/mapping.txt", "MAPPING.md: ok\n");
  return { outputs: { exportedTo: call.inputs.target }, summary: "Reported." };
}
