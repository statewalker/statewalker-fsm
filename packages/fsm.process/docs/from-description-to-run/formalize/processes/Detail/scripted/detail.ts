// Detail's stand-in: one phase of the plan, as the old Events and Chart stand-ins wrote the whole library (fz7), now
// into the child's folder (phase.json, events.json, prompts/, children/, residue.json, logs/validate.txt). With one
// phase the phase is the Leave chart itself; with two (TWO in the source) each phase is a composite built from its
// slice of the model. Each decides only from what the real agent gets: its folder, its inputs, the prompt.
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
// The phase's lines of the source, numbered as in the whole ("  3| text"): the text alone.
const unnumbered = (t: string) => t.split("\n").map((l) => l.replace(/^\s*\d+\| ?/, "")).join("\n");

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

// Events from the states' ways out. The first visit joins two facts in one (the check's lint refuses it); a revise fixes it.
const camel = (s: string) => {
  const words = s.toLowerCase().replace(/[^a-z ]/g, "").split(" ").filter(Boolean);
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
    const closing = list(model.states?.states).flatMap((x) => list(x.next)).find((n) => /declin/.test(n.when))?.to ?? ends[ends.length - 1];
    const next = s.kind === "person" && !declines ? [...list(s.next), { when: "declined", to: closing }] : list(s.next); // every form can be declined
    for (const n of next) {
      if (/days pass/.test(n.when)) {
        const measure = { of: "time since the request was submitted", threshold: "reviewWindowMs (2 days)" };
        events.push({ state: s.id, event: "expired", fact: "The clock passed the review window.", observedOn: "clock", measure, sender: "(clock)", to: n.to });
        continue;
      }
      const event = /declin/.test(n.when) ? (abandoned && s.kind === "person" ? "abandoned" : "declined") : /sent back/.test(n.when) ? "sendBack" : /passed/.test(n.when) ? "written" : camel(n.when);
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
      const answer = proof && s.id === "Review" && event === "approved" ? { answer: "states:approve:Review" } : {};
      events.push({ state: s.id, event, fact, observedOn: agent ? "entity" : "actor", sender: agent ? "(check)" : s.role, to: n.to, when, ...answer });
    }
    if (s.kind === "agent") {
      events.push({ state: s.id, event: "revise", fact: `The check found the ${s.id} output failing its check.`, observedOn: "entity", sender: "(check)", to: s.id });
      events.push({ state: s.id, event: "failed", fact: "The work failed.", observedOn: "system", sender: "(check)", to: "failed" });
    }
  }
  return events;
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
async function onePhase(call: Call, model: any, source: string, reason: string | undefined, files: Record<string, string>) {
  const states = list(model.states?.states);
  const hours = source.split("\n").includes(HOURS);
  const overlap = source.split("\n").includes(OVERLAP);
  const reworded = /^Check: texts only/.test(reason ?? "");
  const has = (line: string) => source.split("\n").includes(line);
  const showsAsResidue = has(SHOWS) && !/names nothing a table cannot do|a form shows the run's data/.test(reason ?? "");
  const fanout = has(FANOUT);
  const mood = has(MOOD) && !/sets mood, which no rule/.test(reason ?? "");
  const hoursEvent = /hoursLimit/.test(reason ?? "") ? "The check found the request within hoursLimit." : "The check found the request within 1000 hours.";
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
    ...(has(CHILD_INPUTS) && !/does not declare/.test(reason ?? "") ? {} : { inputs: { variables: [{ name: "task", description: "The open task this child covers." }] } }),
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
    ...(has(FLAT) && !/declares no outputs/.test(reason ?? "") ? {} : { outputs: { files: [{ path: "calendar-entry.md", required: false }] } }),
    ...(pinned ? {} : { agent: { tier: "normal", effort: "medium" } }),
    // fz8 (small fixes): under ANCESTOR the root declares dates, which the agent state Draft does not: the
    // player keys Draft's row on it all the same (the prompt's "Where this state sits" shows it).
    ...(has(ANCESTOR) ? { inputs: { variables: [{ name: "dates", description: "The leave's dates." }] } } : {}),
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
  // fz8 (grouping "deep"): the review is grouped as a stage at once; the first visit gives the group no inputs, so
  // the deep lint refuses the variables it reads from outside, and the fix declares them.
  const deep = call.inputs.grouping === "deep";
  if ((has(STAGES) && /no composite of the phase groups/.test(reason ?? "")) || deep) {
    const inStage = (st: any) => ["Draft", "Review"].includes(String(st?.key));
    const stage = {
      key: "ReviewStage",
      description: "Draft the coverage note and have the lead review it.",
      outcome: "The lead decided on the request and its note.",
      outputs: { variables: [{ name: "items", required: false }] },
      transitions: [["", "*", "Draft"]],
      states: leafStates.filter(inStage),
    };
    chart.states = [stage, ...leafStates.filter((st: any) => !inStage(st))];
    chart.transitions = [["", "*", "ReviewStage"]];
    if (deep) {
      // The head's approval and the booking as a second group; the head's rule reads the note's items (coverNote), set in
      // ReviewStage: the group's input, which the first visit leaves undeclared.
      const inBooking = (st: any) => ["HeadApproval", "Book"].includes(String(st?.key));
      const booking: any = {
        key: "BookingStage",
        description: "Have the head approve the request and book the leave.",
        outcome: "The leave is booked, or the head declined it.",
        ...(/a group has a contract/.test(reason ?? "") ? { inputs: { variables: [{ name: "coverNote" }] } } : {}),
        outputs: { files: [{ path: "calendar-entry.md", required: false }] },
        transitions: [["", "*", "HeadApproval"]],
        states: leafStates.filter(inBooking).map((st: any) =>
          st.key === "HeadApproval" ? { ...st, events: list(st.events).map((e: any) => ({ ...e, when: `${e.when} && size(vars.coverNote) >= 0` })) } : st,
        ),
      };
      // Draft hands the note's items on as coverNote (ReviewStage's output).
      stage.states = stage.states.map((st: any) => (st.key === "Draft" ? { ...st, events: list(st.events).map((e: any) => ({ ...e, set: { ...(e.set ?? {}), coverNote: "outputs.items" } })) } : st));
      (stage.outputs.variables as any[]).push({ name: "coverNote", required: false });
      chart.states = [stage, booking, ...leafStates.filter((st: any) => !inStage(st) && !inBooking(st))];
    }
  }
  if (phase) chart.transitions = [["", "*", "Handle"]];
  const properties = {
    ...(hours ? { hoursLimit: { type: "number", default: 1000 } } : {}),
    ...(phase ? { teamSize: { type: "integer", description: "The team's size." } } : {}),
    ...(prefill ? { reason: { type: "string", description: "The employee's reason." } } : {}),
  };
  files["phase.json"] = pretty({ parameters: properties, state: chart });
  for (const s of states.filter((s) => s.kind === "agent"))
    files[`prompts/${s.id}.md`] = `${s.description}${phase ? " With `read_data`, read `teamSize`." : ""}\n\nDone when ${s.outcome}\n`;
  if (fanout) {
    files["children/Task/process.fsm.json"] = pretty(task);
    const props = { task: { type: "string", description: "The open task." } };
    files["children/Task/process.json"] = pretty({ name: "Task", version: 1, description: task.description, parameters: { type: "object", properties: props, required: ["task"] } });
  }
  // The stand-in's blind spot: on its first visit the overlap rule's leaf is left without a table and unlisted
  // (the check sends Chart back, the reason naming residue.json).
  const residue = [
    ...(overlap && /residue\.json/.test(reason ?? "") ? [{ process: "Leave", state: "Review", kind: "rule", reason: "No two requests of one employee may overlap: every request of the employee is compared with every other, a check across the whole collection." }] : []),
    ...(source.split("\n").includes(WORLD) ? [{ process: "Leave", state: "Book", kind: "standin", reason: "The calendar is a whole service the assistant books through: its stand-in simulates the service's state." }] : []),
    ...(showsAsResidue ? [{ process: "Leave", state: "Review", kind: "code", reason: "Its form shows the request and the coverage note the lead judges: a handler opens it with that message." }] : []),
    ...(codeStyle ? states.filter((s) => !(overlap && s.id === "Review")).map((s) => ({ process: "Leave", state: s.id, kind: "rule", reason: `Style code: its trigger decides ${s.kind === "agent" ? "done, revise or checkFailed from the note" : "done from the form"}.` })) : []),
  ];
  files["residue.json"] = pretty({ states: residue });
  const names = fanout ? ["Leave", "Task"] : ["Leave"];
  // The harness's verdict before code: a rule leaf has no trigger (P1).
  files["logs/validate.txt"] = !overlap && !codeStyle ? `valid: ${names.join(", ")}\n` : 'error P1 Leave Leave/Review: leaf "Review" has no trigger in triggers/ and no events table\n';
}


// Two phases: each a composite of its slice's states, an agent leaf on its claimed event, a person's on the form; an
// event to a state of the phase stays inside, any other leaves the phase on the event's own name (the plan's exits).
async function phaseOf(call: Call, model: any, ctx: any, source: string, reason: string | undefined, events: any[], files: Record<string, string>) {
  const p = ctx.phase;
  const states = list(model.states?.states);
  const ids = new Set(states.map((s: any) => String(s.id)));
  const seam = source.split("\n").includes(SEAM) && p.id === "Booking" && !/inputUnplanned|inputUnproduced/.test(reason ?? "");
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
      .filter((e) => !["revise", "failed", "checkFailed"].includes(e.event) && e.observedOn !== "clock")
      .map((e) => ({ event: e.event, when: e.when ?? "true", description: e.fact, ...(agent && p.id === "Approval" ? { set: { note: 'join(outputs.items, ", ")' } } : {}) }));
    const clock = own.find((e) => e.observedOn === "clock");
    return {
      key: s.id,
      description: s.description,
      outcome: s.outcome,
      ...(agent
        ? {
            agent: { tools: ["read_data", "Read", "Write"] },
            outputs: { variables: [{ name: "event" }, { name: "items", required: false, schema: { type: "array", items: { type: "string" } } }], ...(s.id === "Book" ? { files: [{ path: "calendar-entry.md", required: false }] } : {}) },
            rounds: { max: 3, onExhausted: "checkFailed" },
            ...(p.id === "Booking" ? { inputs: { variables: [{ name: "note" }, ...(seam ? [{ name: "dates" }] : [])] } } : {}),
          }
        : {
            asks: { [s.id.charAt(0).toLowerCase() + s.id.slice(1)]: { kind: "questions", message: `${s.description}${seam ? " (${vars.dates})" : ""}`, schema: { type: "object", properties: { decision: { type: "string", description: "Your decision." } } } } },
          }),
      ...(clock ? { after: { reviewWindowMs: clock.event } } : {}),
      events: table.map((r) => (r.when === "true" && !agent ? { ...r, when: `forms.${s.id.charAt(0).toLowerCase() + s.id.slice(1)}.status == "answered"` } : r)),
    };
  });
  const state = {
    key: p.id,
    description: p.purpose,
    outcome: p.outcome,
    roles: list(p.roles),
    outputs: list(p.outputs).length ? { variables: list(p.outputs).map((n: string) => ({ name: n, required: false })) } : { files: [{ path: "calendar-entry.md", required: false }] },
    transitions,
    states: leaves,
  };
  files["phase.json"] = pretty({ ...(p.id === "Approval" ? { parameters: { reviewWindowMs: { type: "integer", default: 172800000, description: "The review window." } } } : {}), state });
  for (const s of states.filter((s: any) => s.kind === "agent")) files[`prompts/${s.id}.md`] = `${s.description}${p.id === "Booking" ? " With `read_data`, read `note`." : ""}\n\nDone when ${s.outcome}\n`;
  files["residue.json"] = pretty({ states: [] });
  files["logs/validate.txt"] = `valid: ${p.id}Alone\n`;
}

export async function WritePhase(call: Call) {
  const ctx = (await readJson(call, "/context.json")) ?? {};
  const model = (await readJson(call, "/model/model.json")) ?? {};
  const source = unnumbered((await read(call, "/source.md")) ?? "");
  const lines = source.split("\n");
  if (lines.includes(FAILS) && ctx.phase?.id === "Booking") throw new Error("the booking's detail could not be written"); // a child that fails
  const reason = [call.inputs.reason, reasonOf(call)].filter((r) => r && String(r).trim()).join(" ") || undefined;
  const events = await eventsOf(call, model, source, reason);
  const files: Record<string, string> = {};
  if (ctx.onePhase) await onePhase(call, model, source, reason, files);
  else await phaseOf(call, model, ctx, source, reason, events, files);
  files["events.json"] = pretty({ events });
  for (const [p, t] of Object.entries(files)) await put(call, `/${p}`, t);
  return { outputs: { written: Object.keys(files) }, summary: `Detailed ${ctx.phase?.id ?? "the phase"}.` };
}
