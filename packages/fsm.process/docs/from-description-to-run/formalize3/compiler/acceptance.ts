// The goal and the acceptance criteria of every stage: what the model says of its processes, phases, forms and agent
// steps, and what follows by itself for the steps code does. Each criterion names what proves it (`by`: a step, or one
// event of it); here that proof is looked up, told in words, and checked: it exists, it is more than an agent's word
// for its own work, and no route to a successful end goes round it.
import {
  type Criterion,
  edgesOf,
  endOf,
  entryStep,
  type Model,
  type Phase,
  type Process,
  type Step,
  stepOf,
} from "./model.ts";

export type Proof = {
  how:
    | "check"
    | "presence"
    | "word"
    | "judge"
    | "person"
    | "code"
    | "children"
    | "none"
    | "unknown";
  /** `Process/Step` or `Process/Step.event`. */
  at?: string;
  process?: Process;
  step?: Step;
  text: string;
};

/** The stages whose goal and criteria the model states; those of the other steps follow from what code does. */
export const states = (s: Step) => s.kind === "form" || (s.kind === "agent" && !s.code);

const BY = /^(?:([A-Z]\w*)\/)?([A-Z]\w*)(?:\.([a-z]\w*))?$/;

/** What proves a criterion of `owner` (a step, a phase or a process of `p`). */
export function proofOf(m: Model, p: Process, owner: string, c: Criterion): Proof {
  if (c.by === "none") return { how: "none", text: "nothing in the process proves it" };
  const [, proc, id, event] = BY.exec(c.by) ?? [];
  const process = proc ? m.processes.find((x) => x.name === proc) : p;
  const step = process && id ? stepOf(process, id) : undefined;
  if (!process || !step) return { how: "unknown", text: `no step ${c.by}` };
  const all = [...(step.outcomes ?? []), ...(step.answers ?? []), ...(step.branches ?? [])];
  const named = event ? all.filter((x) => x.event === event || x.as === event) : all;
  if (event && !named.length && !edgesOf(process, step).some((e) => e.event === event))
    return { how: "unknown", text: `${id} sends no ${event}` };
  const at = `${process.name}/${id}${event ? `.${event}` : ""}`;
  const made = (how: Proof["how"], text: string): Proof => ({ how, at, process, step, text });
  if (step.kind === "form")
    return made("person", `${[step.role, ...(step.also ?? [])].join(" or ")} decides it at ${id}`);
  if (step.kind === "spawn") return made("children", `every child accepted, joined at ${id}`);
  if (step.kind !== "agent" || step.code) return made("code", `code works it out at ${id}`);
  if (id !== owner) return made("judge", `${step.role} (an agent) judges it at ${id}`);
  const outcomes = event
    ? (step.outcomes ?? []).filter((o) => o.event === event || o.as === event)
    : (step.outcomes ?? []);
  if (outcomes.some((o) => o.check)) return made("check", `a check on what ${id} returns`);
  if (outcomes.some((o) => o.requires?.length))
    return made("presence", `${id} must hand it over; what it says is not checked`);
  return made("word", `only ${id}'s own word`);
}

/** The criteria of a step: the model's, or for a step code does, its outcome. */
export function criteriaOf(p: Process, s: Step): Criterion[] {
  if (s.acceptance?.length) return s.acceptance;
  return states(s) ? [] : [{ says: s.outcome, by: s.id }];
}

/** The goal and the criteria as a chart, a prompt and MAPPING.md show them. */
export function stageOf(m: Model, p: Process, x: Process | Phase | Step) {
  const id = "id" in x ? x.id : x.name;
  const own = "kind" in x ? criteriaOf(p, x) : (x.acceptance ?? []);
  return {
    goal: x.goal ?? x.outcome,
    acceptance: own.map((c) => {
      const proof = proofOf(m, p, id, c);
      return {
        says: c.says,
        provenBy: proof.at ?? "none",
        how: proof.text,
        ...(c.when ? { when: c.when } : {}),
        ...(c.src ? { src: c.src } : {}),
      };
    }),
  };
}

/** A successful end some route reaches without `step`. */
function missedBy(p: Process, step: string): string | undefined {
  const seen = new Set<string>();
  const next = [entryStep(p, p.start ?? p.steps[0].id)!];
  while (next.length) {
    const id = next.pop()!;
    if (id === step || seen.has(id)) continue;
    seen.add(id);
    const s = stepOf(p, id);
    for (const e of s ? edgesOf(p, s) : []) {
      if (e.to) next.push(entryStep(p, e.to) ?? e.to);
      else {
        const end = endOf(p, e.end ?? e.event);
        if (end && end.success !== false) return end.event;
      }
    }
  }
  return undefined;
}

export type Gap = { rule: string; field: string; text: string; src?: string };

/** What is wrong with the goals and criteria of a process, for the writer. */
export function gapsOf(m: Model, p: Process): Gap[] {
  const out: Gap[] = [];
  const same = (a?: string, b?: string) =>
    !!a && a.trim().toLowerCase() === b?.trim().toLowerCase();
  const stages: { id: string; x: Process | Phase | Step }[] = [
    { id: p.name, x: p },
    ...(p.phases ?? []).map((x) => ({ id: x.id, x })),
    ...p.steps.filter((s) => states(s) && !/^\(engine\)/.test(s.src)).map((x) => ({ id: x.id, x })),
  ];
  const lacks = stages.filter(({ x }) => !x.goal || !x.acceptance?.length).map(({ id }) => id);
  if (lacks.length)
    out.push({
      rule: "no-acceptance",
      field: p.name,
      text: `these stages lack a goal or acceptance criteria: ${lacks.join(", ")}. Give each \`goal\` (what the next stage or the caller can then do) and \`acceptance\` (what must hold, each with the step that proves it)`,
    });
  for (const { id, x } of stages) {
    const field = id === p.name ? p.name : `${p.name}/${id}`;
    if (same(x.goal, x.description) || same(x.goal, x.outcome))
      out.push({
        rule: "goal-repeats",
        field,
        text: `${id}'s goal repeats its description or outcome: say what it is for`,
      });
    for (const [i, c] of (x.acceptance ?? []).entries()) {
      const at = `${field}.acceptance[${i}]`;
      const proof = proofOf(m, p, id, c);
      const say = `"${c.says}"`;
      if (proof.how === "unknown")
        out.push({
          rule: "acceptance-unknown",
          field: at,
          text: `${say} is said to be proven by ${c.by}, but ${proof.text}`,
          src: c.src,
        });
      else if (proof.how === "word")
        out.push({
          rule: "acceptance-word",
          field: at,
          text: `${say} rests on ${id}'s own word: give the outcome a \`check\`, name the step that judges it, or say \`by: "none"\` when nothing can`,
          src: c.src,
        });
      if (x !== p) continue;
      if (!c.src)
        out.push({
          rule: "acceptance-source",
          field: at,
          text: `${say} quotes no words of the source (\`src\`), or "(assumed) …"`,
        });
      const missed =
        !c.when && proof.step && proof.process === p ? missedBy(p, proof.step.id) : undefined;
      if (missed)
        out.push({
          rule: "acceptance-skipped",
          field: at,
          text: `a route reaches the end ${missed} without ${proof.step!.id}, which is to prove ${say}: route it through, or say in \`when\` the case it holds for`,
          src: c.src,
        });
    }
  }
  return out;
}

/** Every criterion nothing proves, for RESULT.md. */
export function unprovenOf(m: Model): string[] {
  return m.processes.flatMap((p) =>
    [p, ...(p.phases ?? []), ...p.steps.filter(states)].flatMap((x) => {
      const id = "id" in x ? x.id : x.name;
      return (x.acceptance ?? []).flatMap((c) => {
        const proof = proofOf(m, p, id, c);
        const at = x === p ? p.name : `${p.name}/${id}`;
        return proof.how === "none" ? [`\`${at}\`: ${c.says}`] : [];
      });
    }),
  );
}
