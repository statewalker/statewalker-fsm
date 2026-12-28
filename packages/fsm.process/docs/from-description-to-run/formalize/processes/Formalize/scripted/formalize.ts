// Formalize's stand-ins, exported under the state's name: played by default, so the scripted paths run offline.
// Each decides only from what the real agent also gets: its inputs, its folder, the prompt (a send-back's reason).
// The sample sources live in sources.json (fixtures/setup.sh writes the fake sources from it), keyed by file name.
import inventoryTable from "./inventory.json";
import sources from "./sources.json";

type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: {
    read(p: string): AsyncIterable<Uint8Array>;
    write(p: string, c: Iterable<Uint8Array>): Promise<void>;
  };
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
const nameOf = (path: unknown) =>
  String(path ?? "")
    .split("/")
    .pop() ?? "";

export async function Intake(call: Call) {
  const name = nameOf(call.inputs.source);
  if (/^missing(\.md)?$/.test(name)) throw new Error(`cannot read ${call.inputs.source}`); // the real agent could not copy it either
  // A source outside the table (a real path's dry run) plays the sample: the stand-ins know no other text.
  const text =
    (sources as Record<string, string>)[name] ?? (sources as Record<string, string>)["sample.md"];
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
    if (row === undefined)
      return void lines.push({ line: i + 1, ignored: "not part of the process" });
    if (typeof row === "string") return void lines.push({ line: i + 1, ignored: row });
    for (const it of row) {
      if (it.same) continue;
      // Typographic quotes copied as straight ones: the mistake the check refuses (a fixture line holds “ ”).
      items.push({ ...it, quote: String(it.quote).replace(/[“”]/g, '"') });
    }
    lines.push({ line: i + 1, items: row.map((it: any) => it.id) });
  });
  const processes = (table["#processes"] as any[]).map((p) => ({
    ...p,
    from: p.from.filter((id: string) => items.some((it) => it.id === id)),
  }));
  await put(call, "/model/inventory.json", pretty({ items, processes, lines }));
  return { outputs: {}, summary: `${items.length} items.` };
}

// The owner answers each open question; nothing in the sample settles them, so each is an assumption with its reason.
export async function Owner(call: Call) {
  const qs = list((await readJson(call, "/model/questions.json"))?.questions);
  const strict = ((await read(call, "/source.md")) ?? "")
    .split("\n")
    .includes("The owner says the reason must change.");
  const answers = qs.map((q) =>
    strict && q.id === "states:condition:Review"
      ? {
          id: q.id,
          answer: "No, the reason must change: the lead re-edits it before sending it on.",
          kind: "fact",
        }
      : {
          id: q.id,
          answer: /decline/.test(q.id)
            ? `assume: a decline at ${q.about} closes the request, as the lead's does`
            : `assume: ${q.options?.[0] ?? "the simplest reading of the source"}`,
          reason: "The source does not say; this keeps the process closest to its other rules.",
        },
  );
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
const LONG = "The note goes through nine checks before the review.";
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
    ? [
        {
          key: "RequestStatus",
          entity: "leave request",
          states: ["pending", "approved"],
          driver: "Leave",
          becomes: "tracked",
          ...(/names no variable/.test(reason) ? { variable: "status" } : {}),
          transitions: [
            {
              from: "pending",
              to: "approved",
              drivenBy: { phase: "Leave", step: "the assistant drafts the note", event: "done" },
            },
          ],
        },
      ]
    : has(UNDRIVEN)
      ? [
          {
            key: "RequestStatus",
            entity: "leave request",
            states: ["pending", "approved", "booked"],
            ...(/has no driver/.test(reason) ? { becomes: "data" } : { becomes: "tracked" }),
            transitions: [{ from: "pending", to: "approved" }],
          },
        ]
      : [];
  const workflows = [
    {
      key: "HandleRequest",
      purpose: "Take a leave request to its end.",
      entity: "leave request",
      driver: roles[0] ?? "employee",
      ends: ends.map((e) => String(e.name)),
      becomes: "root",
    },
  ];
  const base = {
    process: "Leave",
    description: "Take a leave request through its approvals to the calendar.",
    outcome: "The request ends booked, closed or expired.",
    roles,
    agent: { tier: "normal", effort: "medium" },
    workflows,
    lifecycles,
  };
  let plan: any;
  // v1.3: LONG's thirteen states go into one phase first; Validate's flat-root lint sends the plan back to split them.
  if (has(TWO) || (has(LONG) && /leaves and no composite/.test(reason))) {
    const review = states
      .map((s) => String(s.id))
      .filter((id) => ["Draft", "Review"].includes(id) || /^Check[A-Z]/.test(id)); // the phase Approval (no key twice: a phase is no state of the model)
    const booking = states.map((s) => String(s.id)).filter((id) => !review.includes(id));
    plan = {
      ...base,
      outputs: { files: [{ path: "calendar-entry.md", required: false }] },
      phases: [
        {
          id: "Approval",
          kind: "composite",
          purpose: "Draft the coverage note and have the lead review it.",
          outcome: "The lead approved the request, its note naming a taker per task.",
          roles,
          sourceLines: [[1, Math.ceil(lines / 2)]],
          items: [],
          states: review,
          stages: [{ name: "Review", lines: [1, Math.ceil(lines / 2)], states: review }],
          inputs: [],
          outputs: ["note"],
          exits: [
            { event: "approved", meaning: "the lead approved", to: "Booking" },
            { event: "declined", meaning: "the lead declined", to: "" },
            { event: "expired", meaning: "no review in the window", to: "" },
          ],
        },
        {
          id: "Booking",
          kind: "composite",
          purpose: `Have the head approve and book the leave.${/Check \(plan\)/.test(reason) ? " Regrouped by what its states share." : ""}`,
          outcome: "The leave is on the calendar.",
          roles,
          sourceLines: [[Math.ceil(lines / 2) + 1, lines]],
          items: [],
          states: booking,
          stages: [],
          inputs: ["note"],
          outputs: [],
          exits: [
            { event: "written", meaning: "the entry passed its check", to: "" },
            { event: "declined", meaning: "the head declined", to: "" },
          ],
        },
      ],
      contracts: {
        parameters: [],
        variables: [
          {
            name: "note",
            schema: { type: "string" },
            description: "The coverage note's takers.",
            producedBy: ["Approval"],
            usedBy: ["Booking"],
          },
        ],
      },
      transitions: [
        ["", "*", "Approval"],
        ["Approval", "approved", "Booking"],
        ["Approval", "declined", ""],
        ["Approval", "expired", ""],
        ["Booking", "written", ""],
        ["Booking", "declined", ""],
      ],
      ends: [
        { name: "written", requires: "the leave is booked" },
        { name: "declined", requires: "a person declined" },
        { name: "expired", requires: "no review" },
      ],
      seams: [
        {
          kind: "data",
          from: "Approval",
          to: "Booking",
          what: "Booking's assistant reads the note's takers",
          data: ["note"],
        },
        {
          kind: "event",
          from: "Approval",
          to: "Booking",
          what: "the lead's approval starts the booking",
          event: "approved",
        },
      ],
    };
  } else {
    const exits = ends.map((e) => ({
      event: String(e.name),
      meaning: String(e.requires ?? ""),
      to: "",
    }));
    plan = {
      ...base,
      phases: [
        {
          id: "Leave",
          kind: "composite",
          purpose: "Take the request through its states.",
          outcome: "The request ends as one of the model's ends.",
          roles,
          sourceLines: [[1, lines]],
          items: [],
          states: states.map((s) => String(s.id)),
          stages: has(STAGES)
            ? [
                {
                  name: "Review",
                  lines: [5, 10],
                  states: ["Draft", "Review"],
                  shares: [has("The review stage keeps nothing of its own.") ? "items" : "takers"],
                },
              ]
            : [],
          inputs: [],
          outputs: [],
          exits,
        },
      ],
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
    const code =
      (await read(
        call,
        `/out/processes/${r.process}/triggers/${String(r.process).toLowerCase()}.ts`,
      )) !== undefined;
    if (!code)
      lines.push(
        `error P1 ${r.process} ${r.process}/${r.state}: leaf "${r.state}" has no trigger in triggers/ and no events table`,
      );
  }
  // v1.2: data-scope warnings, as validate --strict prints them (no valid: line then). Under SCOPE_WARNS a D1 on the
  // root and a D2 (advisory: recorded, nothing sent back; v1.3: a D5 on a composite inside a phase goes to Detail,
  // COMPOSITE_D5); under PHASE_D5 a D5 on the
  // Booking phase itself until Plan was sent it once (to Plan, then clean).
  const source0 = (await read(call, "/source.md")) ?? "";
  const warns = [
    ...(source0.split("\n").includes(SCOPE_WARNS)
      ? [
          'warning D1 Leave Leave: "Leave" scopes cells its states share without declaring them: file calendar-entry.md (Book, Notify); declare them in its cells (or inputs/outputs)',
          'warning D2 Leave Leave: "Leave" declares file note.md in its cells, but only "Draft" uses it: declare it lower',
        ]
      : []),
    ...(source0.split("\n").includes(PHASE_D5) &&
    !/Regrouped by what its states share/.test((await read(call, "/model/plan.json")) ?? "")
      ? [
          'warning D5 Leave Leave/Booking: "Booking" groups states that share no cell (3 cross it): ungroup them, or group the states that share data',
        ]
      : []),
  ];
  // v1.3: under COMPOSITE_D5 the stage composite ReviewStage hides no data until it declares what its children share.
  const leave = (await readJson(call, "/out/processes/Leave/process.fsm.json")) ?? {};
  const stage = list(leave.states).find((s: any) => s?.key === "ReviewStage");
  if (
    source0.split("\n").includes(COMPOSITE_D5) &&
    stage &&
    !list(stage.cells?.variables).some((v: any) => v?.name === "note")
  )
    warns.push(
      'warning D5 Leave Leave/ReviewStage: "ReviewStage" shares 0 cells inside and 3 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells',
    );
  await put(
    call,
    "/out/logs/validate.txt",
    lines.length || warns.length
      ? `${[...lines, ...warns].join("\n")}\n`
      : `valid: ${names.join(", ")}\n`,
  );
  // v1.1 (static verification): the static check's output, as check.sh --static prints it. Under RULE_FAULT the first
  // run finds Review's rule holding for no input (a RULE error), sent back to its phase; the next is clean.
  const source = (await read(call, "/source.md")) ?? "";
  // once: the send-back that follows names it (the reason this visit's prompt shows)
  const fault =
    source.split("\n").includes(RULE_FAULT) &&
    !/static: ERROR RULE/.test(reasonOf(call) ?? "") &&
    !/static: ERROR RULE/.test(call.prompt);
  if (!lines.length)
    await put(
      call,
      "/out/logs/layers.txt",
      `${staticLines(names, fault ? ['ERROR RULE  NO CASE       Leave/Review: approved: no case makes its rule hold (when forms.review.status == "answered" && forms.review.value.decision == "aprove")'] : []).join("\n")}\n`,
    );
  return { outputs: {}, summary: "Validated." };
}
const RULE_FAULT = "The lead's rule has a typo.";
const SCOPE_WARNS = "The validator warns on the data scopes.";
const PHASE_D5 = "The booking phase shares no data inside it.";
const COMPOSITE_D5 = "The review stage declares none of what it shares.";

// The gap review: nothing missing, but under GAP the head's decline in Booking (once: the second visit finds it).
export async function GapReview(call: Call) {
  const plan = (await readJson(call, "/model/plan.json")) ?? {};
  const source = (await read(call, "/source.md")) ?? "";
  const gap = source.split("\n").includes(GAP);
  const old = await readJson(call, "/model/gap-review.json");
  const phases: Record<string, any[]> = {};
  for (const p of list(plan.phases)) phases[String(p.id)] = [];
  const target = list(plan.phases).find((p) => list(p.states).includes("HeadApproval"))?.id;
  if (gap && !old && target)
    phases[target].push({
      kind: "decline",
      what: "HeadApproval's decline must close the request, as the source's line on the head says",
      lines: [[1, 2]],
    });
  await put(call, "/model/gap-review.json", pretty({ interactions: [], phases }));
  return { outputs: {}, summary: `${Object.values(phases).flat().length} items.` };
}

// v1.1 (static verification): check.sh --static's output (static.mjs): the count line, one line per finding, the
// smoke line. Keyed by lines of the source, each a variant of the sample:
const PAST_DEADLINE = "The check runs past its deadline."; // the check never ends: Check's at timer ends the visit
const ROUTE_FAULT = "The check finds a state no route enters."; // the first check only: to the chart, then clean
const ROUTE_FAULT_AGAIN = "The check finds a state no route enters, every time."; // the same send-back twice: unverified
const CASE_NEEDED = "The head's rule needs a hand case."; // a cross-field rule unproved until cases.json gives it a case
const CASE_UNPROVED = "The head's rule stays unproved."; // still unproved after its case: recorded, verified
const SMOKE_FAILS = "The smoke path fails once."; // v1.2: a generated path (check.sh --static --paths) does not end: to the chart, then clean
function staticLines(names: string[], findings: string[], smoke?: string): string[] {
  const errors = findings.filter((f) => f.startsWith("ERROR")).length;
  const warnings = findings.length - errors;
  return [
    `static: ${errors ? `${errors} error(s)` : "ok"}, ${warnings} warning(s) (${names.length} processes, 9/9 states reached, 3 ends witnessed; 4 table leaves, 120 cases; 7 reads checked)`,
    "  time: validate 30 ms, reach 2 ms, triggers 9 ms, dataflow 4 ms; total 140 ms (engine load 95 ms)",
    ...findings,
    ...(smoke ? [smoke] : []),
  ];
}
// v1.3: the generator cannot build a path to one end (expired): a hand path does (Verify sends it to Paths).
const END_UNGENERATED = "The generator cannot build the expiry.";
// v1.3: and the hand path never passes either (the run ends unverified once a send-back changes nothing).
const NO_PATH = "No path can reach the expiry.";
// v1.3: the default run (check.sh out, the receiver's check) finds a route gap the static check passes, once.
const LAYERS_FAIL = "The receiver's check finds a route gap once.";
// v1.3 (v12/s3: "static: ok" while check.sh <export> exited 1): Check runs on out/, the folder Report exports, exactly
// what its receiver runs: --static --paths, the players of every agent state, then the default run over out/paths/.
export async function Check(call: Call) {
  const source = ((await read(call, "/source.md")) ?? "").split("\n");
  if (source.includes(PAST_DEADLINE)) {
    await put(call, "/out/logs/check/summary.txt", "static: (running)\n");
    await new Promise((resolve) => setTimeout(resolve, 120000));
  }
  const rounds = Number((await read(call, "/out/logs/check/static-round.txt")) ?? 0) + 1;
  await put(call, "/out/logs/check/static-round.txt", `${rounds}\n`);
  const cases = (await read(call, "/out/processes/cases.json")) !== undefined;
  const caseLine =
    'RULE  NO CASE       Leave/HeadApproval: approved: no case makes its rule hold (when forms.head.status == "answered" && forms.head.value.days <= vars.balance); it reads forms.head.value.days, vars.balance together: give a case in processes/cases.json, or fix the rule';
  const findings = [
    ...(source.includes(ROUTE_FAULT_AGAIN) || (source.includes(ROUTE_FAULT) && rounds === 1)
      ? ["ERROR REACH UNREACHABLE   Leave/Booked: no event sequence from the start enters it"]
      : []),
    ...(source.includes(CASE_NEEDED) && (!cases || source.includes(CASE_UNPROVED))
      ? [
          `${cases ? "warn " : "ERROR"} ${caseLine}${cases ? "; unproved: the witness route's data could not be built" : ""}`,
        ]
      : []),
  ];
  // check.sh --static --paths' block: one generated path per reachable end (the person's declines too), each run once.
  const failing = source.includes(SMOKE_FAILS) && rounds === 1;
  const noExpiry = source.includes(END_UNGENERATED);
  const gen = [
    {
      name: "gen-booked",
      end: "booked",
      line: failing
        ? "  FAIL paths/gen-booked.json  the end booked (booked, 4 steps, 2 answers): NOT ENDED gen-booked (expected booked; waits on nothing: Leave/Review)"
        : "  PASS paths/gen-booked.json  the end booked (booked, 4 steps, 2 answers)",
      pass: !failing,
    },
    {
      name: "gen-closed",
      end: "closed",
      line: "  PASS paths/gen-closed.json  the end closed, the lead's decline (closed, 3 steps, 2 answers)",
      pass: true,
    },
    ...(noExpiry
      ? []
      : [
          {
            name: "gen-expired",
            end: "expired",
            line: "  PASS paths/gen-expired.json  the end expired (expired, 2 steps, 1 answers)",
            pass: true,
          },
        ]),
  ];
  const paths = [
    `paths: ${gen.length} generated for Leave (${gen.filter((g) => g.pass).length} pass, ${gen.filter((g) => !g.pass).length} fail), ${noExpiry ? 1 : 0} not generated; ends ${gen.length}/3, decision branches 2/2`,
    ...gen.map((g) => g.line),
    ...(noExpiry
      ? ["  not generated the end expired (the clock's route needs a wait no input gives)"]
      : []),
  ].join("\n");
  const names = ["Leave"];
  const staticText = `${staticLines(names, findings, paths).join("\n")}\n`;
  const staticExit = findings.some((f) => f.startsWith("ERROR")) ? 1 : 0;
  await put(call, "/out/logs/check/static.txt", staticText);
  await put(
    call,
    "/out/logs/check/static.json",
    `${JSON.stringify({ findings: findings.length, paths: { root: "Leave", ends: ["booked", "closed", "expired"], made: gen.map((g) => ({ name: g.name, end: g.end, status: g.pass ? "PASS" : "FAIL" })), notMade: noExpiry ? [{ what: "the end expired" }] : [] } })}\n`,
  );
  // The generated paths and the players every agent state needs, written as the check's commands write them.
  for (const g of gen)
    await put(
      call,
      `/out/paths/${g.name}.json`,
      `${JSON.stringify({ process: "Leave", expect: g.end, params: {}, route: [] })}\n`,
    );
  const leaves = list((await readJson(call, "/out/logs/chart-texts.json"))?.leaves).filter(
    (l) => l?.agent,
  );
  for (const proc of [...new Set(leaves.map((l) => String(l.proc)))]) {
    const dir = `/out/processes/${proc}`;
    if ((await read(call, `${dir}/scripted/standins.json`)) === undefined)
      await put(call, `${dir}/scripted/standins.json`, "{}\n");
    await put(call, `${dir}/scripted/standins.gen.json`, "{}\n");
    await put(
      call,
      `${dir}/lib/standins.ts`,
      "// the skill's scripts/standins.ts, copied by Check\n",
    );
    const keys = [
      ...new Set(leaves.filter((l) => l.proc === proc).map((l) => String(l.state))),
    ].sort();
    await put(
      call,
      `${dir}/scripted/index.ts`,
      `// Generated by Formalize's Check (as smoke.mjs writes it).\nimport { play } from "../lib/standins.ts";\n${keys.map((k) => `export const ${k} = play("${k}");`).join("\n")}\n`,
    );
  }
  // check.sh out (default layers, every path of out/paths/): the hand paths Paths wrote run beside the generated ones.
  const gap = source.includes(LAYERS_FAIL) && rounds === 1;
  const hand =
    (await read(call, "/out/paths/expired.json")) !== undefined &&
    noExpiry &&
    !source.includes(NO_PATH);
  const run = gap
    ? [
        "ROUTE GAP         Leave/Review: the lead's review window has no route on: expired (a timer the chart drops)",
        "routes: 1 finding(s)",
        "LAYERS FAILED: a route or rule finding above (ROUTE/RULE lines); the paths did not run",
      ]
    : [
        "routes: ok",
        "cases: ok",
        ...gen.map((g) =>
          g.pass
            ? `PASS       ${g.name} (${g.end})`
            : `NOT ENDED  ${g.name} (expected ${g.end}; waits on nothing: Leave/Review)`,
        ),
        ...(hand ? ["PASS       expired (expired)"] : []),
      ];
  const runExit = gap || gen.some((g) => !g.pass) ? 1 : 0;
  await put(call, "/out/logs/check/run.txt", `${run.join("\n")}\n`);
  await put(
    call,
    "/out/logs/check/exits.txt",
    `static --paths: exit ${staticExit}\ndefault: exit ${runExit}\n`,
  );
  await put(call, "/out/logs/check/exit.txt", `${staticExit}\n`);
  await put(
    call,
    "/out/logs/check/summary.txt",
    `${staticText}\ncheck.sh out (default layers, every path): exit ${runExit}\n${run.join("\n")}\n`,
  );
  return { outputs: {}, summary: "Checked." };
}

// MAPPING.md names every end and loop of the model; RESULT.md lists the assumptions; the export is the real agent's (Bash).
// v1.3: the receiver's default run fails on the export (a file the check's folder had and the export lost).
const EXPORT_FAILS = "The export's check fails.";
export async function Report(call: Call) {
  const exportFails = ((await read(call, "/source.md")) ?? "").split("\n").includes(EXPORT_FAILS);
  const exportLines = [
    `default: exit ${exportFails ? 1 : 0}`,
    "static --paths: exit 0",
    "mapping: exit 0",
  ];
  const model = (await readJson(call, "/model/model.json")) ?? {};
  const answers = list(await readJson(call, "/model/answers.json"));
  // The summary made current: the check's MAPPING.md lines replaced by the lint's, as the prompt's command does.
  const summary = [
    "MAPPING.md: ok",
    ...((await read(call, "/out/logs/check/summary.txt")) ?? "")
      .split("\n")
      .filter((l) => l && !/^MAPPING\.md/.test(l)),
  ].join("\n");
  await put(call, "/out/logs/check/summary.txt", `${summary}\n`);
  const ends = list(model.states?.ends);
  const loops = list(model.states?.loops);
  const departures = list((await readJson(call, "/out/logs/residue.json"))?.states).filter(
    (r) => r?.kind === "departure",
  );
  const mapping = [
    "# MAPPING",
    "",
    "## Stages",
    "",
    "| source | state | kind |",
    "| --- | --- | --- |",
    ...list(model.states?.states).map(
      (s) => `| "${s.description}" | \`Leave/${s.id}\` | ${s.kind} |`,
    ),
    ...ends.map((e) => `| end | \`${e.name}\` | ${e.requires} |`),
    ...loops.map(
      (l) =>
        `| loop | \`${l.from}\` back to \`${l.back}\` | ${l.bound === null || l.bound === undefined ? "no limit: the person leaves it" : `at most ${l.bound} rounds`} |`,
    ),
    "",
    "## Cast",
    "",
    "| role | states |",
    "| --- | --- |",
    ...list(model.cast?.roles).map(
      (r) =>
        `| ${r.name} | ${list(model.states?.states)
          .filter((s) => s.role === r.name)
          .map((s) => `\`${s.id}\``)
          .join(", ")} |`,
    ),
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
    "## Verification",
    "",
    // v1.1: the final check's lines (its summary), not those Validate ran (out/logs/layers.txt).
    ...summary
      .split("\n")
      .filter((l) =>
        /^(static|smoke|paths): |^(ERROR|warn)\s|^\s+(PASS|FAIL|not generated)\s/.test(l),
      )
      .map((l) => `- ${l.trim()}`),
    "- Agents: their outputs are taken as their schemas allow; what a real agent writes is not proved.",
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
    ...(departures.length
      ? departures.map(
          (r) =>
            `- \`${r.process}/${r.state}\`${r.routes ? " (changes routes; asked)" : ""}: ${r.reason}`,
        )
      : ["None: the tables express the whole source."]),
    "",
    // v1.3: the three commands the receiver runs, run on the export (the real agent's Bash; their exit codes here).
    "## Export check",
    "",
    ...exportLines.map((l) => `- ${l}`),
    "",
    ...(exportFails
      ? [
          "## Unverified",
          "",
          "`check.sh <target>` exited 1 on the export: the library is exported unverified.",
          "",
        ]
      : []),
    ...(call.inputs.checkTimedOut
      ? [
          "## Unverified",
          "",
          `The check ran out of time: ${call.inputs.checkTimedOut}. The work so far is exported; no path was proved.`,
          "",
        ]
      : []),
    ...(list(call.inputs.advisories).length
      ? [
          "## Contested checks",
          "",
          ...list(call.inputs.advisories).map((a: any) => `- ${a.stage}: ${a.check} (${a.reason})`),
          "",
        ]
      : []),
    ...(list(call.inputs.stageFailures).length
      ? [
          "## Stage failures",
          "",
          ...list(call.inputs.stageFailures).map((f: any) => `- ${f.stage}: ${f.reason}`),
          "",
          "The work so far is exported unproved.",
          "",
        ]
      : []),
  ].join("\n");
  await put(call, "/out/MAPPING.md", mapping);
  await put(call, "/out/RESULT.md", result);
  await put(call, "/out/logs/mapping.txt", "MAPPING.md: ok\n");
  await put(call, "/out/logs/export-check.txt", `${exportLines.join("\n")}\n`);
  return { outputs: { exportedTo: call.inputs.target }, summary: "Reported." };
}
