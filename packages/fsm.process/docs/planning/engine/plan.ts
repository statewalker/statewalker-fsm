// A plan written for one request (plan.schema.json), checked and turned into a process library the engine runs as it is.
// The library is data only: events tables, no trigger and no handler.
// biome-ignore lint/suspicious/noExplicitAny: JSON
type Json = any;
export type Part = { id: string; goal: string; done: string };
export type Step = {
  id: string;
  goal: string;
  done: string;
  check: string;
  needs: string[];
  ask: string;
  parts: Part[];
  next: string;
  fails: string;
};
export type Plan = { goal: string; steps: Step[] };

/** What is wrong with a plan, in words its writer can act on; empty when it can run. */
export function planProblems(plan: Plan): string[] {
  const out: string[] = [];
  const ids = plan.steps.map((s) => s.id);
  const known = new Set(ids);
  for (const s of plan.steps) {
    if (!/^[A-Z][A-Za-z0-9]{1,30}$/.test(s.id))
      out.push(`"${s.id}": an id is letters and digits and begins with a capital letter`);
    if (/(Check|Ask|Parts)$/.test(s.id) || ["Plan", "end", "replan"].includes(s.id))
      out.push(`"${s.id}": this id, or its ending, is taken`);
    if (ids.filter((i) => i === s.id).length > 1) out.push(`"${s.id}" is there twice`);
    if (!s.goal.trim() || !s.done.trim()) out.push(`"${s.id}" needs a goal and a done`);
    if (s.next !== "end" && !known.has(s.next))
      out.push(`"${s.id}": next "${s.next}" is no step and not "end"`);
    if (s.next === s.id) out.push(`"${s.id}" goes to itself`);
    if (s.fails !== "replan" && !known.has(s.fails))
      out.push(`"${s.id}": fails "${s.fails}" is no step and not "replan"`);
    for (const n of s.needs)
      if (!known.has(n) || n === s.id) out.push(`"${s.id}" needs "${n}", which is no other step`);
    if (s.parts.length === 1)
      out.push(`"${s.id}": one part alone is no part; put it into the step`);
    for (const p of s.parts)
      if (!/^[A-Za-z][A-Za-z0-9-]*$/.test(p.id))
        out.push(`"${s.id}": the part "${p.id}": an id is letters, digits and hyphens`);
    if (s.parts.length > 5) out.push(`"${s.id}": at most five parts`);
    if (new Set(s.parts.map((p) => p.id)).size < s.parts.length)
      out.push(`"${s.id}": two parts have one id`);
  }
  // every step is reached, and the good way comes to an end
  const byId = new Map(plan.steps.map((s) => [s.id, s]));
  const reached = new Set<string>();
  const go = (id: string) => {
    const s = byId.get(id);
    if (!s || reached.has(id)) return;
    reached.add(id);
    go(s.next);
    go(s.fails);
  };
  go(ids[0]);
  for (const id of ids) if (!reached.has(id)) out.push(`no step leads to "${id}"`);
  const way = new Set<string>();
  for (let id = ids[0]; id !== "end" && byId.has(id); id = byId.get(id)!.next) {
    if (way.has(id)) {
      out.push(`the steps go round and never end (at "${id}")`);
      break;
    }
    way.add(id);
  }
  return [...new Set(out)];
}

const text = { type: "string" };
/** Where a part leaves its notes for the plan, as an expression. */
const told = (p: Part) => JSON.stringify(`parts/${p.id}.md`);
const note = (id: string) => `notes_${id}`;
/** How often one step may fail before the plan itself is given up. */
const TRIES = 2;

/** The process library of a checked plan: `Plan`, and `Part` when steps have parts. */
export function planLibrary(plan: Plan): Record<string, string> {
  const states: Json[] = [];
  const transitions: Json[] = [["", "*", entry(plan.steps[0])]];
  const prompts: Record<string, string> = {};
  function entry(s: Step | undefined) {
    return s ? (s.ask.trim() ? `${s.id}Ask` : s.id) : "";
  }
  const at = (id: string) => (id === "end" ? "" : entry(plan.steps.find((s) => s.id === id)));
  const constants: Json = {};
  for (const s of plan.steps) {
    const inputs = [
      ...s.needs.map((n) => ({
        name: note(n),
        required: false,
        description: `Notes of the step ${n}.`,
      })),
      { name: note(s.id), required: false, description: "Notes of this step's earlier visit." },
      { name: "answers", required: false, description: "What the user answered." },
    ];
    const tries = `tries_${s.id}`;
    // failing again and again is a fault of the plan
    const failed = (when: string, reason: string) => [
      { event: "replan", when: `(${when}) && vars.${tries} >= ${TRIES}`, reason },
      { event: "wrong", when, reason, set: { [tries]: `vars.${tries} + 1` } },
    ];
    const wrongTo = s.fails === "replan" ? "" : at(s.fails);
    const asks = (id: string, message: string, back: string) => {
      states.push({
        key: id,
        description: "Ask the user.",
        asks: {
          question: {
            kind: "questions",
            message,
            schema: { type: "object", properties: { answer: text }, required: ["answer"] },
          },
        },
        events: [
          {
            event: "answered",
            when: 'forms.question.status == "answered"',
            set: {
              answers: `vars.answers + [${JSON.stringify(`${message.split("$${").join("${")} -> `)} + forms.question.value.answer]`,
            },
          },
        ],
        outputs: { variables: [{ name: "answers", schema: { type: "array", items: text } }] },
      });
      transitions.push([id, "answered", back]);
    };
    if (s.ask.trim()) asks(`${s.id}Ask`, s.ask.split("${").join("$${"), s.id);
    const checked = s.check.trim() ? `${s.id}Check` : at(s.next);

    if (s.parts.length) {
      constants[s.id] = s.parts;
      states.push({
        key: s.id,
        description: s.goal,
        outcome: s.done,
        inputs: { variables: inputs.filter((v) => v.name !== note(s.id)) },
        spawns: ["Part"],
        spawn: {
          forEach: `constants.${s.id}`,
          key: '"part-" + item.id + "-v" + string(state.visit)',
          process: "Part",
          parameters: {
            id: "item.id",
            goal: "item.goal",
            done: "item.done",
            request: "params.request",
          },
        },
        events: [
          {
            event: "done",
            when: `children.size() > 0 && children.all(c, c.end == "told")${s.parts.map((p) => ` && ${told(p)} in shared`).join("")}`,
            set: { [note(s.id)]: s.parts.map((p) => `shared[${told(p)}]`).join(' + "\\n" + ') },
          },
          ...failed(
            'children.size() > 0 && children.all(c, c.status != "pending" && c.status != "running") && children.exists(c, c.end != "told")',
            '"a part was not done"',
          ),
        ],
      });
    } else {
      prompts[`Plan/prompts/${s.id}.md`] =
        "Do this step, and only this step. If it cannot be done, or what it takes for granted turns out wrong, say `wrong`: that is a result too, and the plan says where to go then.\n";
      states.push({
        key: s.id,
        description: s.goal,
        outcome: s.done,
        agent: { session: "main" },
        inputs: { variables: inputs },
        events: [
          ...failed('outputs.event == "wrong"', `outputs.${note(s.id)}`),
          { event: "done", when: 'outputs.event == "done"' },
        ],
        rounds: { max: 3, onExhausted: "replan" },
        outputs: {
          variables: [
            // not required: the engine takes a value equal to an earlier step's for "not given"
            {
              name: "event",
              required: false,
              description: "Always give it: done, or wrong; never replan.",
            },
            {
              name: note(s.id),
              schema: text,
              description:
                "What you found out or made, for those who go on: facts, numbers, what was ruled out. Short.",
            },
            {
              name: "answer",
              schema: text,
              required: false,
              description: "In the plan's last step: what the user is told, short and plain.",
            },
          ],
        },
      });
      transitions.push([s.id, "failed", s.id], [s.id, "revise", s.id]);
    }
    transitions.push([s.id, "done", checked], [s.id, "wrong", wrongTo], [s.id, "replan", ""]);
    if (s.check.trim()) {
      const id = `${s.id}Check`;
      states.push({
        key: id,
        description: `Run: ${s.check}`,
        agent: { adapter: "command", command: s.check },
        events: [
          { event: "done", when: "outputs.code == 0" },
          ...failed("outputs.code != 0", "outputs.said"),
        ],
        outputs: {
          variables: [
            { name: "code", schema: { type: "integer" }, required: false },
            { name: "said", schema: text, required: false },
          ],
        },
      });
      prompts[`Plan/prompts/${id}.md`] = "Run the command.\n";
      // a command says no: back to the step it belongs to, until its tries are used up
      transitions.push(
        [id, "done", at(s.next)],
        [id, "wrong", s.id],
        [id, "replan", ""],
        [id, "failed", id],
      );
    }
  }
  const tools = ["Read", "Write", "Edit", "Bash", "Glob", "Grep"];
  const chart = {
    key: "Plan",
    description: plan.goal,
    agent: { tier: "normal", tools },
    ...(Object.keys(constants).length ? { constants } : {}),
    inputs: {
      variables: [{ name: "request", description: "What the user asked for, in their words." }],
    },
    events: { changed: "The user changed the request." },
    transitions: [...transitions, ["*", "changed", ""]],
    states,
  };
  const integer = { type: "integer", default: 0 };
  const files: Record<string, string> = {
    "Plan/process.fsm.json": JSON.stringify(chart, null, 2),
    "Plan/process.json": JSON.stringify({
      name: "Plan",
      version: 1,
      description: plan.goal,
      parameters: {
        type: "object",
        properties: {
          request: text,
          answers: { type: "array", items: text, default: [] },
          ...Object.fromEntries(plan.steps.map((s) => [`tries_${s.id}`, integer])),
        },
        required: ["request"],
      },
    }),
    "Plan/prompts/_system.md": SYSTEM,
    ...prompts,
  };
  if (Object.keys(constants).length) Object.assign(files, partProcess(tools));
  return files;
}

const SYSTEM =
  "You do one step of the work on a user's request, by a plan. The user does not see you work. There is no network. Later steps know only what you return and what is in the folder. Keep what you return short.\n";

/** One part of a step: an agent of its own. */
function partProcess(tools: string[]): Record<string, string> {
  return {
    "Part/process.json": JSON.stringify({
      name: "Part",
      version: 1,
      description: "One part of a step; others work on the other parts at the same time.",
      parameters: {
        type: "object",
        properties: { id: text, goal: text, done: text, request: text },
        required: ["id", "goal", "done", "request"],
      },
    }),
    "Part/process.fsm.json": JSON.stringify({
      key: "Part",
      description: "One part of a step; others work on the other parts at the same time.",
      agent: { tier: "normal", tools },
      transitions: [
        ["", "*", "Do"],
        ["Do", "done", "Tell"],
        ["Tell", "told", ""],
        ["Do", "wrong", ""],
        ["Do", "failed", "Do"],
      ],
      states: [
        {
          key: "Do",
          description: "Do this part.",
          inputs: {
            variables: [
              { name: "request", description: "What the user asked for, in their words." },
              { name: "goal", description: "What this part is for." },
              { name: "done", description: "How we know it is done." },
            ],
          },
          events: [
            { event: "done", when: 'outputs.event == "done"' },
            { event: "wrong", when: 'outputs.event == "wrong"' },
          ],
          outputs: {
            variables: [
              {
                name: "event",
                required: false,
                description: "Always give it: done, or wrong: it cannot be done.",
              },
              { name: "notes", schema: text, description: "What you made, short." },
            ],
          },
        },
        {
          key: "Tell",
          description: "Leave the notes for the plan.",
          inputs: { variables: [{ name: "notes" }] },
          write: [{ path: '"parts/" + params.id + ".md"', content: "vars.notes", shared: true }],
          events: [{ event: "told", when: "true" }],
        },
      ],
    }),
    "Part/prompts/_system.md": SYSTEM,
    "Part/prompts/Do.md": "Do this part and nothing else. Touch no file of another part.\n",
  };
}
