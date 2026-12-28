// Detail's stand-in: one phase of the plan, as the old Events and Chart stand-ins wrote the whole library (fz7), now
// into the child's folder (phase.json, events.json, prompts/, children/, residue.json, logs/validate.txt). With one
// phase the phase is the Leave chart itself; with two (TWO in the source) each phase is a composite built from its
// slice of the model. Each decides only from what the real agent gets: its folder, its inputs, the prompt.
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
// The phase's lines of the source, numbered as in the whole ("  3| text"): the text alone.
const unnumbered = (t: string) =>
  t
    .split("\n")
    .map((l) => l.replace(/^\s*\d+\| ?/, ""))
    .join("\n");

// fz8: a declined review ends the request as abandoned: the decline event is named abandoned, its rule testing the
// form's status (the decline lint counts it whatever its name).
const ABANDONED = "A declined review ends the request as abandoned.";
// fz8 (fz6/s5): the first visit's root declares no outputs (the hierarchy lint), the fix declares the calendar entry.
const FLAT = "The request's result is the calendar entry.";
// fz8 (fz6/s5): the Task child's root does not declare its parameter as an input on the first visit (the lint).
const CHILD_INPUTS = "Each task's child is told its task.";
// fz8: two phases (Review: Draft and Review; Booking: the rest), SEAM makes Booking read dates no phase hands it on
// the first round (a seam fault sent back to Booking alone), FAILS makes Booking's detail fail (childFailed).
const TWO = "The review and the booking are two phases.";
const SEAM = "The booking reads the request's dates.";
const ANCESTOR = "The assistant drafts from the dates the request holds.";
const FAILS = "The booking's detail fails.";
// fz8: the review is a stage of the source (Draft and Review); the first visit leaves it flat (the merge's stage
// check sends it back), the fix groups the two in a composite ReviewStage.
const STAGES = "The review is its own stage.";
const STAGE_ALONE = "The review stage keeps nothing of its own.";
// v1.3: the first draft's agent rule accepts a claim no event of its table names (Detail's check refuses it once).
const CLAIM = "The assistant says it finished the note.";

// Events from the states' ways out. The first visit joins two facts in one (the check's lint refuses it); a revise fixes it.
const camel = (s: string) => {
  const words = s
    .toLowerCase()
    .replace(/[^a-z ]/g, "")
    .split(" ")
    .filter(Boolean);
  return words.map((w, i) => (i ? w[0].toUpperCase() + w.slice(1) : w)).join("") || "done";
};
// fz7: the owner's answer decided Review's approval (the event names it): a path must take Review:approved.
const PROOF = "The owner settles how the lead approves.";
async function eventsOf(call: Call, model: any, source: string, reason: string | undefined) {
  const proof = source.split("\n").includes(PROOF);
  const revised = !!reason;
  const abandoned = source.split("\n").includes(ABANDONED);
  const events: any[] = [];
  for (const s of list(model.states?.states)) {
    const declines = list(s.next).some((n) => /declin/.test(n.when));
    const ends = list(model.states?.ends).map((e) => String(e.name));
    const closing =
      list(model.states?.states)
        .flatMap((x) => list(x.next))
        .find((n) => /declin/.test(n.when))?.to ?? ends[ends.length - 1];
    const next =
      s.kind === "person" && !declines
        ? [...list(s.next), { when: "declined", to: closing }]
        : list(s.next); // every form can be declined
    for (const n of next) {
      if (/days pass/.test(n.when)) {
        const measure = {
          of: "time since the request was submitted",
          threshold: "reviewWindowMs (2 days)",
        };
        events.push({
          state: s.id,
          event: "expired",
          fact: "The clock passed the review window.",
          observedOn: "clock",
          measure,
          sender: "(clock)",
          to: n.to,
        });
        continue;
      }
      const event = /declin/.test(n.when)
        ? abandoned && s.kind === "person"
          ? "abandoned"
          : "declined"
        : /sent back/.test(n.when)
          ? "sendBack"
          : /passed/.test(n.when)
            ? "written"
            : camel(n.when);
      const agent = s.kind === "agent";
      const fact = agent
        ? `The ${s.role}'s work for ${s.id} passed the check.`
        : event === "approved" && s.id === "Review" && !revised
          ? `The ${s.role} read the note and approved the request.`
          : `The ${s.role} ${event === "declined" ? "declined the form" : event === "sendBack" ? "sent the note back" : `${n.when} the request`}.`;
      // The rule drafted for Chart: an agent's claimed event, a form's answer or decline.
      const when = agent
        ? `outputs.event == "${event}"`
        : event === "declined" || event === "abandoned"
          ? 'forms.review.status == "declined"'
          : `forms.review.status == "answered" && forms.review.value.decision == "${event}"`;
      const answer =
        proof && s.id === "Review" && event === "approved"
          ? { answer: "states:approve:Review" }
          : {};
      events.push({
        state: s.id,
        event,
        fact,
        observedOn: agent ? "entity" : "actor",
        sender: agent ? "(check)" : s.role,
        to: n.to,
        when,
        ...answer,
      });
    }
    if (s.kind === "agent") {
      events.push({
        state: s.id,
        event: "revise",
        fact: `The check found the ${s.id} output failing its check.`,
        observedOn: "entity",
        sender: "(check)",
        to: s.id,
      });
      events.push({
        state: s.id,
        event: "failed",
        fact: "The work failed.",
        observedOn: "system",
        sender: "(check)",
        to: "failed",
      });
    }
  }
  return events;
}

// A one-process chart; the validator's output as it reads before code (P1, A3) or after it (valid:).
// Under "A request of more than 1000 hours …" the first visit words an event with the parameter's default (the
// text check refuses it) and a revise names the parameter. A "texts only" reason rewords the description alone.
const HOURS = "A request of more than 1000 hours needs a second look.";
// v1 final (tables only): a cross-collection rule (requests of one employee checked against each other), which no table
// of the run can state. The first visit lists it as residue kind rule (code, as before v1 final), which the check
// refuses; the revise keeps Review's table and records a departure that changes the routes (asked in Gaps).
const OVERLAP = "No two requests of one employee may overlap.";
// An outside world an agent drives: v1 final plays it from rows like any agent state (no coded stand-in).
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
// the fix (v1.3) puts a tier and an effort on each agent state itself, never left inherited.
const MODEL = "The assistant runs on a named model.";
// fz7: the lead's form is pre-filled from the request (defaults vars.reason). Under INVENTED the first chart adds a
// condition the source does not state (the reason must differ from the one shown, fz6/s1), which the lint refuses;
// RESUBMIT draws it right at once (its paths' repeat is the test). PROOF names Review's approval approved.
const INVENTED = "The lead re-edits the reason before sending it on.";
const RESUBMIT = "The lead may resubmit the reason as it stands.";
// v1.1: the owner answered states:condition:Review with the stricter reading: Review alone keeps the comparison.
const STRICT = "The owner says the reason must change.";
const CONTEST = "The phase contests the pre-fill lint.";
async function onePhase(
  call: Call,
  model: any,
  source: string,
  reason: string | undefined,
  files: Record<string, string>,
) {
  const states = list(model.states?.states);
  const hours = source.split("\n").includes(HOURS);
  const overlap = source.split("\n").includes(OVERLAP);
  const reworded = /^Check: texts only/.test(reason ?? "");
  const has = (line: string) => source.split("\n").includes(line);
  const showsAsResidue =
    has(SHOWS) && !/names nothing a table cannot do|a form shows the run's data/.test(reason ?? "");
  const fanout = has(FANOUT);
  const mood = has(MOOD) && !/sets mood, which no rule/.test(reason ?? "");
  const hoursEvent = /hoursLimit/.test(reason ?? "")
    ? "The check found the request within hoursLimit."
    : "The check found the request within 1000 hours.";
  // Every leaf a table (an agent's on its claimed event and output file, a person's on the form's answer).
  const declines = has(DECLINES);
  const computed = has(COMPUTED) && !/by a computed path/.test(reason ?? "");
  const sharedRequired =
    has(SHARED_OUTPUT) && !/declared outputs did not change/.test(reason ?? "");
  const pinned = has(MODEL) && !/sets agent\.model|has no agent\.tier/.test(reason ?? "");
  const prefill = has(INVENTED) || has(RESUBMIT);
  // v1.1: CONTEST: the phase contests the lint (contested.json) and keeps the comparison.
  const invented =
    has(INVENTED) && (has(CONTEST) || !/which the form's defaults pre-fill/.test(reason ?? ""));
  if (has(CONTEST) && /which the form's defaults pre-fill/.test(reason ?? ""))
    files["contested.json"] = pretty({
      contested: [
        {
          check: "which the form's defaults pre-fill",
          reason: "The source says the lead re-edits the reason before sending it on.",
        },
      ],
    });
  const approvedEvent = has(PROOF) ? "approved" : "done";
  // v1.2: under STAGES the draft and the review share the count of takers (inside the stage), the items cross it to
  // the booking: a composite worth its D5. STAGE_ALONE drops the count: the stage shares nothing, so stays flat.
  const stageShares = has(STAGES) && !has(STAGE_ALONE);
  const leaf = (s: any, i: number) => {
    const events = [
      ...(hours && i === 0
        ? [
            {
              event: "withinLimit",
              when: "vars.hours <= params.hoursLimit",
              description: hoursEvent,
            },
          ]
        : []),
      ...(s.kind === "agent"
        ? [
            {
              event: "done",
              when: `outputs.event == "${has(CLAIM) && !/is no event of its table/.test(reason ?? "") ? "finished" : "done"}" && size(outputs.items) > 0`,
              description: "The check found the note naming a taker for each task.",
              message: "Name a taker for each open task in items.",
              ...(fanout || mood || (stageShares && s.id === "Draft")
                ? {
                    set: {
                      ...(fanout ? { tasks: "outputs.items" } : {}),
                      ...(mood ? { mood: '"calm"' } : {}),
                      ...(stageShares && s.id === "Draft" ? { takers: "size(outputs.items)" } : {}),
                    },
                  }
                : {}),
            },
          ]
        : declines
          ? [
              {
                event: "declined",
                when: 'forms.review.status == "declined"',
                description: "The check found the form declined.",
              },
              {
                event: "done",
                when: 'forms.review.status == "answered" && forms.review.value.reason.trim() != ""',
                description: "The check found the form answered with a reason.",
                message: "Give a reason that is not blank.",
              },
            ]
          : prefill
            ? [
                {
                  event: "done",
                  when: `forms.review.status == "answered"${invented && (!has(STRICT) || s.id === "Review") ? " && forms.review.value.reason != vars.reason" : ""}`,
                  description: "The check found the form answered.",
                  ...(invented && (!has(STRICT) || s.id === "Review")
                    ? { message: "Change the reason." }
                    : {}),
                },
              ]
            : [
                {
                  event: approvedEvent,
                  when: 'forms.review.status == "answered"',
                  description: "The check found the form answered.",
                },
              ]),
      ...(computed && s.kind === "agent"
        ? [
            {
              event: "done",
              when: 'shared["cover/" + vars.task + ".md"] != ""',
              description: "The check found the task's line.",
            },
          ]
        : []),
    ];
    // A person's form worded from the run's data: ${} in its message and a field's description, a default.
    const asks =
      prefill && s.kind === "person"
        ? {
            asks: {
              review: {
                kind: "questions",
                message: "Review the leave request.",
                schema: {
                  type: "object",
                  properties: {
                    reason: { type: "string", description: "The reason, as the employee gave it." },
                  },
                },
                defaults: { reason: "vars.reason" },
              },
            },
          }
        : declines && s.kind === "person"
          ? {
              asks: {
                review: {
                  kind: "questions",
                  message: "Review the leave request.",
                  schema: {
                    type: "object",
                    properties: { reason: { type: "string", description: "Why." } },
                  },
                },
              },
            }
          : stageShares && s.id === "Review"
            ? {
                asks: {
                  review: {
                    kind: "questions",
                    message: "Review the coverage note, which names ${vars.takers} takers.",
                    schema: {
                      type: "object",
                      properties: {
                        decision: {
                          type: "string",
                          enum: ["approve", "decline"],
                          description: "Approve or decline the request.",
                        },
                      },
                    },
                  },
                },
              }
            : has(SHOWS) && s.kind === "person"
              ? {
                  asks: {
                    review: {
                      kind: "questions",
                      message:
                        "Review the leave request (${vars.dates}): ${vars.reason}. The coverage note names ${size(vars.items)} takers.",
                      schema: {
                        type: "object",
                        properties: {
                          decision: {
                            type: "string",
                            enum: ["approve", "decline"],
                            description: "Approve the leave of ${vars.dates}.",
                          },
                        },
                      },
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
        ? {
            agent: {
              ...(pinned ? { model: "claude-sonnet-5-6" } : { tier: "normal", effort: "medium" }),
              tools: ["read_data", "Read", "Write"],
            },
            outputs: {
              variables: [
                { name: "event", ...(s.id === "Book" ? { required: false } : {}) },
                {
                  name: "items",
                  ...(sharedRequired ? {} : { required: false }),
                  schema: { type: "array", items: { type: "string" } },
                },
                ...(i === 0 && /tracked in status/.test(reason ?? "")
                  ? [{ name: "status", required: false, schema: { type: "string" } }]
                  : []),
              ],
            },
            rounds: { max: 3, onExhausted: "checkFailed" },
          }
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
          spawn: {
            forEach: "vars.tasks",
            key: '"task-" + slug(item) + "-v" + string(state.visit)',
            process: "Task",
            parameters: { task: "item" },
            into: "covered",
          },
          events: [
            {
              event: "covered",
              when: 'children.all(c, c.status == "done" && c.end == "published")',
              description: "The join found every task's line published.",
            },
            {
              event: "lost",
              when: 'children.exists(c, c.status != "pending" && c.end != "published")',
              description: "The join found a task ended without its line.",
            },
          ],
        },
        {
          key: "Compose",
          description: "Compose cover.md from the tasks' lines.",
          outcome: "cover.md holds a line per task.",
          inputs: { variables: [{ name: "tasks" }] },
          outputs: { files: [{ path: "cover.md" }] },
          write: [
            {
              path: '"cover.md"',
              content:
                '"# Coverage\\n\\n" + join(vars.tasks.map(t, shared["cover/" + slug(t) + ".md"]), "\\n")',
            },
          ],
          events: [
            {
              event: "composed",
              when: 'files["cover.md"] != ""',
              description: "The handler found cover.md written.",
            },
          ],
        },
      ]
    : [];
  const task = {
    key: "Task",
    description: "Write one task's coverage line and hand it back.",
    outcome: "cover/<task>.md in the run's shared data.",
    ...(has(CHILD_INPUTS) && !/does not declare/.test(reason ?? "")
      ? {}
      : {
          inputs: {
            variables: [{ name: "task", description: "The open task this child covers." }],
          },
        }),
    transitions: [
      ["", "*", "Write"],
      ["Write", "drafted", "Publish"],
      ["Write", "dropped", ""],
      ["Publish", "published", ""],
    ],
    states: [
      {
        key: "Write",
        description: "A colleague writes who takes the task.",
        outcome: "text names the taker.",
        outputs: { variables: [{ name: "text" }] },
        asks: {
          line: {
            kind: "questions",
            message: "Who takes ${params.task}?",
            schema: {
              type: "object",
              properties: { text: { type: "string", description: "The taker of ${params.task}." } },
            },
            defaults: { text: '"Ana takes " + params.task + "."' },
          },
        },
        events: [
          {
            event: "drafted",
            when: 'forms.line.status == "answered"',
            description: "The colleague named the taker.",
            set: { text: "forms.line.value.text" },
          },
          {
            event: "dropped",
            when: 'forms.line.status in ["declined", "expired"]',
            description: "The colleague declined the form.",
          },
        ],
      },
      {
        key: "Publish",
        description: "Hand the line back to the parent.",
        outcome: "cover/<task>.md holds the line.",
        inputs: { variables: [{ name: "text" }] },
        write: [
          { path: '"cover/" + slug(params.task) + ".md"', content: "vars.text", shared: true },
        ],
        events: [
          {
            event: "published",
            when: "true",
            description: "The handler found the line handed back.",
          },
        ],
      },
    ],
  };
  const phase = has(PHASE);
  const phaseFixed =
    phase &&
    /has no description and no outcome|which neither \w+ nor a state above it declares/.test(
      reason ?? "",
    );
  const leafStates = [...states.map(leaf), ...fanStates];
  const handle = {
    key: "Handle",
    ...(phaseFixed
      ? {
          description:
            "Handle the request from its coverage note to the head's approval, for a team of teamSize.",
          outcome:
            "The request ends as one of the model's ends, its coverage note naming a taker per task.",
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
    ...(has(FLAT) && !/declares no outputs/.test(reason ?? "")
      ? {}
      : { outputs: { files: [{ path: "calendar-entry.md", required: false }] } }),
    // fz8 (small fixes): under ANCESTOR the root declares dates, which the agent state Draft does not: the
    // player keys Draft's row on it all the same (the prompt's "Where this state sits" shows it).
    ...(has(ANCESTOR)
      ? { inputs: { variables: [{ name: "dates", description: "The leave's dates." }] } }
      : {}),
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
  if (has(STAGES) && /no composite of the phase groups|ReviewStage/.test(reason ?? "")) {
    const inStage = (st: any) => ["Draft", "Review"].includes(String(st?.key));
    const stage = {
      key: "ReviewStage",
      description: "Draft the coverage note and have the lead review it.",
      outcome: "The lead decided on the request and its note.",
      outputs: { variables: [{ name: "items", required: false }] },
      // v1.3: the D5 send-back's fix (Validate): the cells its children share, declared on the composite
      ...(/declare in ReviewStage's cells/.test(reason ?? "")
        ? {
            cells: {
              variables: [{ name: "note", description: "The coverage note the lead reviews." }],
            },
          }
        : {}),
      transitions: [["", "*", "Draft"]],
      states: leafStates.filter(inStage),
    };
    chart.states = [stage, ...leafStates.filter((st: any) => !inStage(st))];
    chart.transitions = [["", "*", "ReviewStage"]];
  }
  if (phase) chart.transitions = [["", "*", "Handle"]];
  const properties = {
    ...(hours ? { hoursLimit: { type: "number", default: 1000 } } : {}),
    ...(phase ? { teamSize: { type: "integer", description: "The team's size." } } : {}),
    ...(prefill ? { reason: { type: "string", description: "The employee's reason." } } : {}),
  };
  files["phase.json"] = pretty({ parameters: properties, state: chart });
  for (const s of states.filter((s) => s.kind === "agent"))
    files[`prompts/${s.id}.md`] =
      `${s.description}${phase ? " With `read_data`, read `teamSize`." : ""}\n\nDone when ${s.outcome}\n`;
  if (fanout) {
    files["children/Task/process.fsm.json"] = pretty(task);
    const props = { task: { type: "string", description: "The open task." } };
    files["children/Task/process.json"] = pretty({
      name: "Task",
      version: 1,
      description: task.description,
      parameters: { type: "object", properties: props, required: ["task"] },
      exports: {
        shared: [
          { path: "cover/*.md", description: "One coverage line per task, keyed by the task." },
        ],
      },
    });
  }
  // The stand-in's blind spot: on its first visit the overlap rule is listed as code (kind rule), which the check
  // refuses (tables only); the revise, and every visit once the owner answered it, records a departure.
  const departed =
    /tables only|departure/.test(reason ?? "") ||
    list(model.answers).some((a: any) => String(a?.id).startsWith("gap:departure:"));
  const overlapRule =
    "No two requests of one employee may overlap: comparing every request of the employee with every other needs the employee's other requests, which no state of the run reads, across the whole collection; Review's table approves on the lead's answer alone, so a request that overlaps another goes on as approved.";
  const residue = [
    ...(overlap
      ? [
          {
            process: "Leave",
            state: "Review",
            kind: departed ? "departure" : "rule",
            reason: overlapRule,
            ...(departed ? { routes: true } : {}),
          },
        ]
      : []),
    ...(showsAsResidue
      ? [
          {
            process: "Leave",
            state: "Review",
            kind: "code",
            reason:
              "Its form shows the request and the coverage note the lead judges: a handler opens it with that message.",
          },
        ]
      : []),
  ];
  files["residue.json"] = pretty({ states: residue });
  const names = fanout ? ["Leave", "Task"] : ["Leave"];
  // The harness's verdict: every leaf has its table.
  files["logs/validate.txt"] = `valid: ${names.join(", ")}\n`;
}

// Two phases: each a composite of its slice's states, an agent leaf on its claimed event, a person's on the form; an
// event to a state of the phase stays inside, any other leaves the phase on the event's own name (the plan's exits).
async function phaseOf(
  call: Call,
  model: any,
  ctx: any,
  source: string,
  reason: string | undefined,
  events: any[],
  files: Record<string, string>,
) {
  const p = ctx.phase;
  const states = list(model.states?.states);
  const ids = new Set(states.map((s: any) => String(s.id)));
  const seam =
    source.split("\n").includes(SEAM) &&
    p.id === "Booking" &&
    !/inputUnplanned|inputUnproduced/.test(reason ?? "");
  const transitions: any[] = [["", "*", states[0]?.id]];
  const leaves = states.map((s: any) => {
    const own = events.filter((e) => e.state === s.id);
    for (const e of own) {
      if (e.event === "revise") transitions.push([s.id, "revise", s.id]);
      else if (ids.has(String(e.to))) transitions.push([s.id, e.event, e.to]);
      else transitions.push([s.id, e.event, ""]);
    }
    const agent = s.kind === "agent";
    const table = own
      .filter(
        (e) => !["revise", "failed", "checkFailed"].includes(e.event) && e.observedOn !== "clock",
      )
      .map((e) => ({
        event: e.event,
        when: e.when ?? "true",
        description: e.fact,
        ...(agent && p.id === "Approval" ? { set: { note: 'join(outputs.items, ", ")' } } : {}),
      }));
    const clock = own.find((e) => e.observedOn === "clock");
    return {
      key: s.id,
      description: s.description,
      outcome: s.outcome,
      ...(agent
        ? {
            agent: {
              tier: /^Check[A-Z]/.test(String(s.id)) ? "small" : "normal",
              effort: /^Check[A-Z]/.test(String(s.id)) ? "low" : "medium",
              tools: ["read_data", "Read", "Write"],
            },
            outputs: {
              variables: [
                {
                  name: "event",
                  ...(s.id === "Book" || states.filter((x: any) => x.kind === "agent").length > 2
                    ? { required: false }
                    : {}),
                },
                {
                  name: "items",
                  required: false,
                  schema: { type: "array", items: { type: "string" } },
                },
              ],
              ...(s.id === "Book"
                ? { files: [{ path: "calendar-entry.md", required: false }] }
                : {}),
            },
            rounds: { max: 3, onExhausted: "checkFailed" },
            ...(p.id === "Booking"
              ? { inputs: { variables: [{ name: "note" }, ...(seam ? [{ name: "dates" }] : [])] } }
              : {}),
          }
        : {
            asks: {
              [s.id.charAt(0).toLowerCase() + s.id.slice(1)]: {
                kind: "questions",
                message: `${s.description}${seam ? " (${vars.dates})" : ""}`,
                schema: {
                  type: "object",
                  properties: { decision: { type: "string", description: "Your decision." } },
                },
              },
            },
          }),
      ...(clock ? { after: { reviewWindowMs: clock.event } } : {}),
      events: table.map((r) =>
        r.when === "true" && !agent
          ? {
              ...r,
              when: `forms.${s.id.charAt(0).toLowerCase() + s.id.slice(1)}.status == "answered"`,
            }
          : r,
      ),
    };
  });
  const state = {
    key: p.id,
    description: p.purpose,
    outcome: p.outcome,
    roles: list(p.roles),
    outputs: list(p.outputs).length
      ? { variables: list(p.outputs).map((n: string) => ({ name: n, required: false })) }
      : { files: [{ path: "calendar-entry.md", required: false }] },
    transitions,
    states: leaves,
  };
  files["phase.json"] = pretty({
    ...(p.id === "Approval"
      ? {
          parameters: {
            reviewWindowMs: {
              type: "integer",
              default: 172800000,
              description: "The review window.",
            },
          },
        }
      : {}),
    state,
  });
  for (const s of states.filter((s: any) => s.kind === "agent"))
    files[`prompts/${s.id}.md`] =
      `${s.description}${p.id === "Booking" ? " With `read_data`, read `note`." : ""}\n\nDone when ${s.outcome}\n`;
  files["residue.json"] = pretty({ states: [] });
  files["logs/validate.txt"] = `valid: ${p.id}Alone\n`;
}

export async function WritePhase(call: Call) {
  const ctx = (await readJson(call, "/context.json")) ?? {};
  const model = (await readJson(call, "/model/model.json")) ?? {};
  const source = unnumbered((await read(call, "/source.md")) ?? "");
  const lines = source.split("\n");
  if (lines.includes(FAILS) && ctx.phase?.id === "Booking")
    throw new Error("the booking's detail could not be written"); // a child that fails
  const reason =
    [call.inputs.reason, reasonOf(call)].filter((r) => r && String(r).trim()).join(" ") ||
    undefined;
  const events = await eventsOf(call, model, source, reason);
  const files: Record<string, string> = {};
  if (ctx.onePhase) await onePhase(call, model, source, reason, files);
  else await phaseOf(call, model, ctx, source, reason, events, files);
  files["events.json"] = pretty({ events });
  // v1.1: the reason this round's child was given, in its notes (the path stale-reason checks it is the latest one).
  // Kept across rounds (previous/notes.md is the last fragment's), one line per round.
  if (call.inputs.reason)
    files["notes.md"] =
      `${(await read(call, "/previous/notes.md")) ?? ""}Reason given: ${String(call.inputs.reason)}\n`;
  for (const [p, t] of Object.entries(files)) await put(call, `/${p}`, t);
  return {
    outputs: { written: Object.keys(files) },
    summary: `Detailed ${ctx.phase?.id ?? "the phase"}.`,
  };
}
