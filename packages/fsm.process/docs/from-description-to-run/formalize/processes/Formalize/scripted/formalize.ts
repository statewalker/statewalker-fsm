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

// fz8 (top-down): the plan. One phase by default (the library is small): the Leave chart is that phase. Under UNDRIVEN
// the first plan lists the request's status as a lifecycle with no driver (the check refuses it), the fix marks it
// data. Under TWO, two phases: Review (Draft, Review) hands the note on to Booking (the rest).
const UNDRIVEN = "The request's status is kept in a ledger.";
const TRACKED = "The request's status is tracked in a variable.";
const TWO = "The review and the booking are two phases.";
const GAP = "The gap review finds the head's decline missing.";
// fz8 (fz6/s5): the source names the review as a stage of two states (Draft, Review): a composite of its own.
const STAGES = "The review is its own stage.";
export async function Plan(call: Call) {
  const model = (await readJson(call, "/model/model.json")) ?? {};
  const source = (await read(call, "/source.md")) ?? "";
  const has = (line: string) => source.split("\n").includes(line);
  const reason = reasonOf(call) ?? "";
  const states = list(model.states?.states);
  const ends = list(model.states?.ends);
  const roles = list(model.cast?.roles).map((r) => String(r.name));
  const lines = source.split("\n").length;
  // v1 final: "The request's status is tracked in a variable." A tracked lifecycle, first with no variable (the plan's
  // check refuses it), then tracked in status, which the merge checks a driving step writes.
  const lifecycles = has(TRACKED)
    ? [{ key: "RequestStatus", entity: "leave request", states: ["pending", "approved"], driver: "Leave", becomes: "tracked", ...(/names no variable/.test(reason) ? { variable: "status" } : {}), transitions: [{ from: "pending", to: "approved", drivenBy: { phase: "Leave", step: "the assistant drafts the note", event: "done" } }] }]
    : has(UNDRIVEN)
    ? [{ key: "RequestStatus", entity: "leave request", states: ["pending", "approved", "booked"], ...(/has no driver/.test(reason) ? { becomes: "data" } : { becomes: "tracked" }), transitions: [{ from: "pending", to: "approved" }] }]
    : [];
  const workflows = [{ key: "HandleRequest", purpose: "Take a leave request to its end.", entity: "leave request", driver: roles[0] ?? "employee", ends: ends.map((e) => String(e.name)), becomes: "root" }];
  const base = { process: "Leave", description: "Take a leave request through its approvals to the calendar.", outcome: "The request ends booked, closed or expired.", roles, agent: { tier: "normal", effort: "medium" }, workflows, lifecycles };
  let plan: any;
  if (has(TWO)) {
    const review = ["Draft", "Review"]; // the phase Approval (no key twice: a phase is no state of the model)
    const booking = states.map((s) => String(s.id)).filter((id) => !review.includes(id));
    plan = {
      ...base,
      outputs: { files: [{ path: "calendar-entry.md", required: false }] },
      phases: [
        { id: "Approval", kind: "composite", purpose: "Draft the coverage note and have the lead review it.", outcome: "The lead approved the request, its note naming a taker per task.", roles, sourceLines: [[1, Math.ceil(lines / 2)]], items: [], states: review, stages: [{ name: "Review", lines: [1, Math.ceil(lines / 2)], states: review }], inputs: [], outputs: ["note"], exits: [{ event: "approved", meaning: "the lead approved", to: "Booking" }, { event: "declined", meaning: "the lead declined", to: "" }, { event: "expired", meaning: "no review in the window", to: "" }] },
        { id: "Booking", kind: "composite", purpose: "Have the head approve and book the leave.", outcome: "The leave is on the calendar.", roles, sourceLines: [[Math.ceil(lines / 2) + 1, lines]], items: [], states: booking, stages: [], inputs: ["note"], outputs: [], exits: [{ event: "written", meaning: "the entry passed its check", to: "" }, { event: "declined", meaning: "the head declined", to: "" }] },
      ],
      contracts: { parameters: [], variables: [{ name: "note", schema: { type: "string" }, description: "The coverage note's takers.", producedBy: ["Approval"], usedBy: ["Booking"] }] },
      transitions: [["", "*", "Approval"], ["Approval", "approved", "Booking"], ["Approval", "declined", ""], ["Approval", "expired", ""], ["Booking", "written", ""], ["Booking", "declined", ""]],
      ends: [{ name: "written", requires: "the leave is booked" }, { name: "declined", requires: "a person declined" }, { name: "expired", requires: "no review" }],
      seams: [{ kind: "data", from: "Approval", to: "Booking", what: "Booking's assistant reads the note's takers", data: ["note"] }, { kind: "event", from: "Approval", to: "Booking", what: "the lead's approval starts the booking", event: "approved" }],
    };
  } else {
    const exits = ends.map((e) => ({ event: String(e.name), meaning: String(e.requires ?? ""), to: "" }));
    plan = {
      ...base,
      phases: [{ id: "Leave", kind: "composite", purpose: "Take the request through its states.", outcome: "The request ends as one of the model's ends.", roles, sourceLines: [[1, lines]], items: [], states: states.map((s) => String(s.id)), stages: has(STAGES) ? [{ name: "Review", lines: [5, 10], states: ["Draft", "Review"], shares: ["items"] }] : [], inputs: [], outputs: [], exits }],
      contracts: { parameters: [], variables: [] },
      transitions: [["", "*", "Leave"], ...exits.map((e) => ["Leave", e.event, ""])],
      ends: ends.map((e) => ({ name: String(e.name), requires: String(e.requires ?? "") })),
      seams: [],
    };
  }
  await put(call, "/model/plan.json", pretty(plan));
  return { outputs: {}, summary: `${plan.phases.length} phase(s).` };
}

// The validator's output on the merged library: a leaf a first Detail left to code (residue kind rule or built, which
// v1 final refuses) reads as P1, no trigger and no table; no code is ever written, so only a departure clears it.
export async function Validate(call: Call) {
  const residue = list((await readJson(call, "/out/logs/residue.json"))?.states);
  const names = list(call.inputs.processes).map(String);
  const lines: string[] = [];
  for (const r of residue.filter((r) => ["rule", "built"].includes(String(r.kind)))) {
    const code = (await read(call, `/out/processes/${r.process}/triggers/${String(r.process).toLowerCase()}.ts`)) !== undefined;
    if (!code) lines.push(`error P1 ${r.process} ${r.process}/${r.state}: leaf "${r.state}" has no trigger in triggers/ and no events table`);
  }
  await put(call, "/out/logs/validate.txt", lines.length ? `${lines.join("\n")}\n` : `valid: ${names.join(", ")}\n`);
  // v1 final (layered verification): the layers' output, as check.sh --routes --cases --paths-needed prints it. Under
  // RULE_FAULT the first run finds Review's rule holding in no case (layer 2), sent back to its phase; the next is clean.
  const source = (await read(call, "/source.md")) ?? "";
  // once: the send-back that follows names it (the reason this visit's prompt shows)
  const fault = source.split("\n").includes(RULE_FAULT) && !/layers: RULE/.test(reasonOf(call) ?? "") && !/layers: RULE/.test(call.prompt);
  const layers = [
    ...(fault ? ['RULE  NO CASE     Leave/Review: approved: no case makes its rule hold (when forms.review.status == "answered" && forms.review.value.decision == "aprove")', 'RULE  ENUM        Leave/Review: forms.review.value.decision == "aprove", outside its enum (approve, decline)'] : []),
    `routes: ok (${names.map((n) => `${n} 9 pairs, 3 covering routes`).join("; ")}; 2 ms)`,
    fault ? "cases: 2 finding(s) (4 table leaves, 120 cases, 0 from cases.json; 9 ms)" : "cases: ok (4 table leaves, 120 cases, 0 from cases.json; 9 ms)",
    "  paths-needed: 1 crossings, 0 covered, 1 no path checks; keep 0 of 0 paths: ",
    "  NEEDED      Leave: var note (Draft → Review): no path checks it where it is used",
  ];
  if (!lines.length) {
    await put(call, "/out/logs/layers.txt", `${layers.join("\n")}\n`);
    // routes.json (the covering routes: one through every leaf of each chart) and paths-needed.json (the note handed
    // from Draft to Review, which no path checks yet), as layers.mjs writes them for Paths' brief.
    const processes: Record<string, any> = {};
    for (const n of names) {
      const chart = await readJson(call, `/out/processes/${n}/process.fsm.json`);
      const pairs = list(chart?.transitions).filter((t) => t[0] && t[1] && !["failed", "timedOut", "checkFailed", "childFailed"].includes(t[1])).map((t) => `${n}/${t[0]}:${t[1]}`);
      processes[n] = { pairs: pairs.length, reachablePairs: pairs.length, ends: [], routes: 1, cover: [pairs], cycles: [], traces: 0, unproved: pairs };
    }
    await put(call, "/out/logs/check/routes.json", pretty({ findings: [], traces: 0, processes }));
    const crossing = { proc: "Leave", kind: "var", name: "note", writers: ["Draft"], readers: ["Review"], coveredBy: [] };
    await put(call, "/out/logs/check/paths-needed.json", pretty({ crossings: [crossing], paths: [], keep: [], happy: {}, needed: [crossing] }));
  }
  return { outputs: {}, summary: "Validated." };
}
const RULE_FAULT = "The lead's rule has a typo.";

// The gap review: nothing missing, but under GAP the head's decline in Booking (once: the second visit finds it).
export async function GapReview(call: Call) {
  const plan = (await readJson(call, "/model/plan.json")) ?? {};
  const source = (await read(call, "/source.md")) ?? "";
  const gap = source.split("\n").includes(GAP);
  const old = await readJson(call, "/model/gap-review.json");
  const phases: Record<string, any[]> = {};
  for (const p of list(plan.phases)) phases[String(p.id)] = [];
  const target = list(plan.phases).find((p) => list(p.states).includes("HeadApproval"))?.id;
  if (gap && !old && target) phases[target].push({ kind: "decline", what: "HeadApproval's decline must close the request, as the source's line on the head says", lines: [[1, 2]] });
  await put(call, "/model/gap-review.json", pretty({ interactions: [], phases }));
  return { outputs: {}, summary: `${Object.values(phases).flat().length} items.` };
}

// The check's run: its exit status and a summary the Verify stand-in replaces with the round's (it plays the outcome).
// v1 final: "The check runs past its deadline." The check never ends (the caller's checkDeadline passes, and Check's
// at timer ends the visit): the stand-in writes a partial summary and waits until it is cancelled.
const PAST_DEADLINE = "The check runs past its deadline.";
// v1 final (layered verification): check.sh's layers stop it before any path (LAYERS FAILED, exit 1). ROUTE_FAULT: the
// first check finds a state no route enters (to the chart, then clean); ROUTE_FAULT_AGAIN: every check finds it (the
// same send-back over an unchanged library: unverified); CASE_NEEDED: the first check finds a rule that needs a hand
// case (to the paths, which write cases.json, then clean).
const ROUTE_FAULT = "The check finds a state no route enters.";
const ROUTE_FAULT_AGAIN = "The check finds a state no route enters, every time.";
const CASE_NEEDED = "The head's rule needs a hand case.";
export async function Check(call: Call) {
  const source = ((await read(call, "/source.md")) ?? "").split("\n");
  if (source.includes(PAST_DEADLINE)) {
    await put(call, "/out/logs/check/summary.txt", "validate: ok; build: ok\n");
    await new Promise((resolve) => setTimeout(resolve, 120000));
  }
  const rounds = Number((await read(call, "/out/logs/check/layers-round.txt")) ?? 0) + 1;
  await put(call, "/out/logs/check/layers-round.txt", `${rounds}\n`);
  const layer = source.includes(ROUTE_FAULT_AGAIN) || (source.includes(ROUTE_FAULT) && rounds === 1)
    ? "ROUTE UNREACHABLE  Leave/Booked: no route from the start enters it"
    : source.includes(CASE_NEEDED) && rounds === 1 && (await read(call, "/out/processes/cases.json")) === undefined
      ? 'RULE  NO CASE     Leave/HeadApproval: approved: no case makes its rule hold (when forms.head.status == "answered" && forms.head.value.days <= vars.balance); it reads forms.head.value.days, vars.balance together: give a case in processes/cases.json, or fix the rule'
      : "";
  if (layer) {
    const cases = layer.startsWith("RULE") ? "cases: 1 finding(s) (4 table leaves, 120 cases, 0 from cases.json; 9 ms)" : "cases: ok (4 table leaves, 120 cases, 0 from cases.json; 9 ms)";
    const routes = layer.startsWith("ROUTE") ? "routes: 1 finding(s) (Leave 9 pairs, 3 covering routes; 2 ms)" : "routes: ok (Leave 9 pairs, 3 covering routes; 2 ms)";
    await put(call, "/out/logs/check/summary.txt", `validate: ok; build: ok\nMAPPING.md: missing or empty\n${layer}\n${routes}\n${cases}\nLAYERS FAILED: a route or rule finding above (ROUTE/RULE lines); the paths did not run\n`);
    await put(call, "/out/logs/check/exit.txt", "1\n");
    return { outputs: {}, summary: "Checked: the layers failed." };
  }
  await put(call, "/out/logs/check/summary.txt", "validate: ok; build: ok\n");
  await put(call, "/out/logs/check/exit.txt", "0\n");
  return { outputs: {}, summary: "Checked." };
}

// The check's summary, as check.sh prints it. Keyed by a line of the source: "Check the coverage note twice" fails the
// first round on the code; "The calendar may be offline" fails every round (chart, then paths, then code).
// v1 final: "The lead's form never opens." Round 1: every path stops in Review, waiting on nothing (check.sh's line);
// the stand-in first calls it no defect in the chart (fault paths), which the check refuses (a structural fault), then
// names the chart. "The check finds the same fault twice.": the paths are sent back, change nothing, and the same
// verdict comes again (unverified).
const NEVER_OPENS = "The lead's form never opens.";
const SAME_TWICE = "The check finds the same fault twice.";
export async function Verify(call: Call) {
  const source = (await read(call, "/source.md")) ?? "";
  const model = (await readJson(call, "/model/model.json")) ?? {};
  // A send-back of this verdict by its own check (not a later round's reason): the same round, written again.
  const revising = /model\/verify\.json|every path is NOT ENDED in the same state/.test(reasonOf(call) ?? "");
  const last = await readJson(call, "/model/verify.json");
  const round = Number(last?.round ?? 0) + (revising && last ? 0 : 1);
  const ends = list(model.states?.ends).map((e) => String(e.name));
  if (source.split("\n").includes(NEVER_OPENS) && round === 1) {
    const lines = ends.flatMap((e) => [`NOT ENDED  ${e} (expected ${e}; waits on nothing: Leave/Review)`, "    status: running", "    root: Leave/Review (running, Leave)"]);
    await put(call, "/out/logs/check/summary.txt", `MAPPING.md: missing or empty\n${lines.join("\n")}\n`);
    const verdict = revising
      ? { round, fault: "chart", failing: ends.map((e) => ({ path: e, line: `NOT ENDED  ${e}`, cause: "Review opens no form" })), reason: "Review declares its form but no rule reads it, so the form never opens: give Review its events table on the form's answer." }
      : { round, fault: "paths", failing: [], reason: "No defect found in the chart; run the paths again." };
    await put(call, "/model/verify.json", pretty(verdict));
    return { outputs: {}, summary: `Round ${round}: ${verdict.fault}.` };
  }
  const failing =
    /The calendar may be offline/.test(source) ? (["chart", "paths", "paths"][round - 1] ?? "paths") : (/Check the coverage note twice/.test(source) && round === 1) || source.split("\n").includes(SAME_TWICE) ? "paths" : "none";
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
  const departures = list((await readJson(call, "/out/logs/residue.json"))?.states).filter((r) => r?.kind === "departure");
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
    // a merged duplicate is listed once, in its kept question's row (Report.md)
    ...answers
      .filter((a) => !a.mergedWith)
      .map((a) => {
        const also = answers.filter((x) => x.mergedWith === a.id).map((x) => x.id);
        return `| ${a.id}${also.length ? ` (also ${also.join(", ")})` : ""} | ${a.answer} | ${a.kind} | ${a.by === "expert" ? "expert" : "owner agent"} |`;
      }),
    "",
    "## Verification layers",
    "",
    ...((await read(call, "/out/logs/layers.txt")) ?? "").split("\n").filter((l) => /^(routes|cases): |^ +paths-needed: |^ +NEEDED /.test(l)).map((l) => `- ${l.trim().replace(/ {2,}/g, " ")}`),
    "- Agents: measured only by real-* runs.",
    "",
    "## Sequence",
    "",
    "```mermaid",
    "sequenceDiagram",
    "  participant Leave as Leave",
    "  actor Person",
    "  Leave->>Person: Review: asks review",
    "  Person-->>Leave: answers review",
    "```",
    "",
    "## Library",
    "",
    `Tables only: ${(await readJson(call, "/out/logs/size.json"))?.tableLeaves ?? 0} table leaves, ${(await readJson(call, "/out/logs/size.json"))?.rules ?? 0} rules, no code.`,
    "",
    "## Departures",
    "",
    ...(departures.length ? departures.map((r) => `- \`${r.process}/${r.state}\`${r.routes ? " (changes routes; asked)" : ""}: ${r.reason}`) : ["None: the tables express the whole source."]),
    "",
    ...(call.inputs.checkTimedOut ? ["## Unverified", "", `The check ran out of time: ${call.inputs.checkTimedOut}. The work so far is exported; no path was proved.`, ""] : []),
  ].join("\n");
  await put(call, "/out/MAPPING.md", mapping);
  await put(call, "/out/RESULT.md", result);
  await put(call, "/out/logs/mapping.txt", "MAPPING.md: ok\n");
  return { outputs: { exportedTo: call.inputs.target }, summary: "Reported." };
}
