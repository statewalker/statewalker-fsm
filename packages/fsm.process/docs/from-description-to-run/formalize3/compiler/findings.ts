// findings.ts <model.json> <work> [--json | --writer | --questions]: what every check found, in one format, each
// finding addressed to the one who can act on it:
//   writer    the model is wrong: it goes back to the session that wrote it (--writer: only these, one per line)
//   owner     the source leaves it open: it becomes a question (--questions: a round's ten at most), never the writer's
//   compiler  the library does not build, or the engine and the checks disagree: no model change repairs it
//   note      advice: kept for RESULT.md, sent to nobody
// Reads what check.sh left in <work>/logs. Exit 1 while a finding for the writer or the compiler is open.
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { holdsLoop } from "./chart.ts";
import { completeness, type Item } from "./completeness.ts";
import { type Json, type Model, phaseOf } from "./model.ts";
import { weave } from "./weave.ts";

export type Finding = {
  /** `<rule>:<where>`: the same finding keeps it from one round to the next, so a departure can name it. */
  id: string;
  to: "writer" | "owner" | "compiler" | "note";
  rule: string;
  where: string;
  text: string;
  /** The source's words it is about. */
  src?: string;
  /** How many steps it touches (a question's rank). */
  affects?: number;
  /** Why the writer judges it wrong (its departure). */
  contested?: string;
  /** A branch no generated path or case tests, given up after `TRIES` checks. */
  untested?: boolean;
};

/** The texts check.sh leaves: logs/compile.json, validate-strict.txt, data.txt's fixture line, check/summary.txt. */
export type Logs = {
  compile: string;
  strict: string;
  setup: string;
  summary: string;
  /** What a path's run said went wrong, by the path's name (check/<path>.trace.json `errors`). */
  causes?: Record<string, string>;
  /** How many times the writer has checked its model, copies included. */
  tries?: number;
};

export type Question = {
  id: string;
  question: string;
  options?: string[];
  default?: string;
  src?: string;
};

/** The most questions one round puts to the owner. */
export const PER_ROUND = 10;

const ADVICE = /^(PHASE|EVENT)$/;
/** True of the model, but no field of it can say otherwise: an agent's second visit may leave its evidence as it was. */
const NOT_FIXABLE = new Set(["stale-evidence"]);
/** What follows a failure: a question of its own, whatever words of the source stand by it. */
const FAILURE = new Set(["agent-failure", "child-failure", "system-failure"]);
/**
 * How many checks tell the writer of a branch the generator finds no path or no case for. The model may be right and
 * the generator too weak: past them the branch is listed as untested, or the writer would go on trying variants.
 */
export const TRIES = 3;
/** How many branches one finding speaks for: itself, and those the same cause stops. */
const speaksFor = (f: Finding) => 1 + Number(/The same stops (\d+) more/.exec(f.text)?.[1] ?? 0);
/** One example that stops this many branches leaves most of the process unproven: that is never given up. */
const MANY = 6;
const untestedRule = (f: Finding) =>
  f.rule === "rule-no-case" ||
  // an end of a process no path reaches is not given up: `Talk`, where a branch is `Talk/Review`
  (f.rule === "cover" && f.where.includes("/") && speaksFor(f) < MANY);
const slug = (x: string) => x.trim().toLowerCase().replace(/\s+/g, "-");

export function findingsOf(m: Model, logs: Logs, items: Item[] = completeness(m)): Finding[] {
  const out: Finding[] = [];
  const add = (to: Finding["to"], rule: string, where: string, text: string, more = {}) =>
    out.push({ id: `${rule}:${where}`, to, rule, where, text: text.trim(), ...more });
  const compiled: Json = JSON.parse(logs.compile || "{}");
  const why = new Map<string, string>((compiled.routes ?? []).map((r: Json) => [r.name, r.why]));

  // cli validate --strict: `error T1 Talk Talk/Edit: message` (the process, then the path inside it)
  for (const l of logs.strict.split("\n")) {
    const x = /^(?:error|warning) (\S+) (\S+)(?: (\S+))?: (.*)$/.exec(l);
    if (x) add("writer", x[1], x[3] ?? x[2], x[4]);
  }
  // the compiler's own: `DATA    Talk/Edit: text`
  for (const l of compiled.data ?? []) {
    const x = /^([A-Z]+) +([^:]+): ([\s\S]*)$/.exec(l);
    if (x) add(ADVICE.test(x[1]) ? "note" : "writer", slug(x[1]), x[2], x[3]);
  }
  for (const l of logs.setup.split("\n")) {
    const x = /^(FIXTURE|TIMER) (\S+) (.*)$/.exec(l);
    if (x) add(x[1] === "TIMER" ? "compiler" : "writer", slug(x[1]), x[2], x[3]);
  }
  // the skill's check: layers (`RULE  NO CASE     Talk/Edit: text`), then the paths (`FAIL       name (text)`)
  if (!logs.summary.trim())
    add("compiler", "no-run", "check.sh", "the checks left no summary: nothing ran");
  for (const l of logs.summary.split("\n")) {
    let x = /^(RULE|ROUTE) +(\S+(?: \S+)*?) {2,}([^:]+): (.*)$/.exec(l);
    if (x) {
      add("writer", `${slug(x[1])}-${slug(x[2])}`, x[3], x[4]);
      continue;
    }
    x = /^(FAIL|NOT ENDED|REFUSED) +(\S+) \((.*)\)\s*$/.exec(l);
    if (x) {
      const about = why.get(x[2]);
      const cause = logs.causes?.[x[2]];
      add(
        "writer",
        "path",
        x[2],
        `${x[3]}${cause ? `, because ${cause}` : ""}${about ? ` (this path: ${about})` : ""}`,
      );
      continue;
    }
    x = /^(REPLAY|BUILD FAILED|VALIDATE FAILED|MISSING PROMPT|STALE PLAYER)\b\s*(.*)$/.exec(l);
    // what validate says is in the strict list already
    if (x && !(x[1] === "VALIDATE FAILED" && out.length))
      add("compiler", slug(x[1]), "library", x[2]);
    if (x) continue;
    x = /^(?: {2}(unreached|NEEDED|BRANCH|unproved)|(AMBIGUOUS)) +([^:]+): (.*)$/.exec(l);
    if (x) add("note", slug(x[1] ?? x[2]), x[3], x[4]);
    else if (/^MAPPING\.md (line|lacks)/.test(l)) add("note", "mapping", "MAPPING.md", l.slice(11));
  }
  // what the compiler wrote itself is not the writer's to mend
  const ours = new Set(
    m.processes.flatMap((p) => [
      ...(p.generated ? [p.name] : []),
      ...p.steps.filter((s) => s.own).map((s) => `${p.name}/${s.id}`),
    ]),
  );
  for (const i of items.filter(
    (x) => !m.weave || (x.rule !== "cancel-anytime" && !isOurs(ours, x.field)),
  ))
    add(
      i.kind === "ask" ? "owner" : NOT_FIXABLE.has(i.rule) ? "note" : "writer",
      i.rule,
      i.field,
      i.text,
      {
        ...(i.src ? { src: i.src } : {}),
        affects: i.affects,
      },
    );

  // a state that waits to hear leaves its rules unmet until then, and a door that stays open is never declined
  if (ours.size)
    for (const f of out) {
      if (!/^rule-/.test(f.rule) && f.rule !== "D5") continue;
      const at = f.where.split("/");
      const p = m.processes.find((x) => x.name === at[0]);
      const s = p?.steps.find((x) => x.id === at.at(-1));
      const phase = p && phaseOf(p, at.at(-1)!);
      if (
        p?.generated ||
        s?.own ||
        phase?.kept ||
        (s?.kind === "wait" && f.rule === "rule-gap") ||
        (s?.heard?.length && f.rule === "rule-no-case")
      )
        f.to = "note";
    }
  // a stage of the source that goes round stays a phase, however much data crosses it
  for (const f of out) {
    const at = f.where.split("/");
    const p = m.processes.find((x) => x.name === at[0]);
    if (f.rule !== "D5" || !p || !phaseOf(p, at.at(-1)!) || !holdsLoop(p, at.at(-1)!)) continue;
    f.to = "note";
    f.contested = "the phase holds a loop of the source, whose steps belong together";
  }

  const contested = new Map((m.departures ?? []).map((d) => [d.finding, d.why]));
  for (const f of out) {
    const because = contested.get(f.id);
    if (f.to !== "writer" || because === undefined) continue;
    // a path that fails is a fact: where the model is right, the compiler is wrong, and nothing is proven
    f.to = f.rule === "path" ? "compiler" : "note";
    f.contested = because;
  }
  if ((logs.tries ?? 0) > TRIES)
    for (const f of out)
      if (f.to === "writer" && untestedRule(f)) Object.assign(f, { to: "note", untested: true });
  return out;
}

/** What the writer is told: one line per finding it can fix, its id first. */
export const writerText = (fs: Finding[]): string =>
  fs
    .filter((f) => f.to === "writer")
    .map((f) => `[${f.id}] ${f.text}\n`)
    .join("");

/**
 * A round's questions to the owner: the writer's own and the generated ones in turn, the generated ones by how many
 * steps each touches, so neither crowds the other out. Answered ones are not asked again, nor a generated one about
 * the words the writer already asks about. `left` are those past the round's bound.
 */
export function questionsOf(m: Model, fs: Finding[]): { questions: Question[]; left: Question[] } {
  const answered = new Set((m.answers ?? []).map((a: Json) => a.id));
  // an answer on what follows an agent's failure holds for the steps it names, and for as many new ones as the
  // model has lost since: a step renamed is not asked about again
  const named = (id: string) =>
    /\.steps\[([^\]]*)\]/
      .exec(id)?.[1]
      .split(",")
      .map((x) => x.trim()) ?? [];
  const told = [...answered].filter((id) => String(id).startsWith("agent-failure:")).map(String);
  const known = new Set(told.flatMap(named));
  const there = new Set(m.processes.flatMap((p) => p.steps.map((s) => s.id)));
  const gone = [...known].filter((x) => !there.has(x)).length;
  const settled = (f: Finding) =>
    f.rule === "agent-failure" &&
    told.length > 0 &&
    (!known.size || named(f.id).filter((x) => !known.has(x)).length <= gone);
  const own = (m.questions ?? []) as Question[];
  const asks = (src?: string) => !!src && own.some((q) => q.src?.includes(src));
  const mine = own.filter((q) => !answered.has(q.id));
  const made = fs
    .filter(
      (f) =>
        f.to === "owner" &&
        !answered.has(f.id) &&
        (!asks(f.src) || FAILURE.has(f.rule)) &&
        !settled(f),
    )
    .sort((a, b) => (b.affects ?? 1) - (a.affects ?? 1))
    .map((f) => ({ id: f.id, question: f.text, ...(f.src ? { src: f.src } : {}) }));
  const all: Question[] = [];
  for (let i = 0; i < Math.max(mine.length, made.length); i++)
    all.push(...[mine[i], made[i]].filter(Boolean));
  return { questions: all.slice(0, PER_ROUND), left: all.slice(PER_ROUND) };
}

/**
 * What RESULT.md lists: what is open for someone (a question the owner answered is not), what the writer contests, and
 * a value that crosses states with no path checking it.
 */
export function listedOf(m: Model, fs: Finding[]): Finding[] {
  const { questions, left } = questionsOf(m, fs);
  const asked = new Set([...questions, ...left].map((x) => x.id));
  return fs.filter((f) =>
    f.to === "owner"
      ? asked.has(f.id)
      : f.to !== "note" || !!f.contested || !!f.untested || f.rule === "needed",
  );
}

const isOurs = (ours: Set<string>, field: string) => {
  const [name, step] = [/^[\w]+/.exec(field)?.[0], /(?:\.steps\[|\/)(\w+)/.exec(field)?.[1]];
  return ours.has(name ?? "") || ours.has(`${name}/${step}`);
};

export function readLogs(work: string): Logs {
  const read = (f: string) => {
    const file = join(work, "logs", f);
    return existsSync(file) ? readFileSync(file, "utf8") : "";
  };
  const summary = read("check/summary.txt");
  const causes: Record<string, string> = {};
  for (const [, name] of summary.matchAll(/^(?:FAIL|NOT ENDED|REFUSED) +(\S+) /gm)) {
    const errors = JSON.parse(read(`check/${name}.trace.json`) || "{}").errors ?? [];
    const text = errors
      .map((e: Json) => String(e.message ?? "").split("\n")[0])
      .filter(Boolean)
      .join("; ");
    if (text) causes[name] = text.slice(0, 300);
  }
  return {
    causes,
    compile: read("compile.json"),
    strict: read("validate-strict.txt"),
    setup: read("data.txt"),
    summary,
    tries: Number(read("tries")) || 0,
  };
}

function main() {
  const [file, work, flag] = process.argv.slice(2);
  if (!work || (flag && !["--json", "--writer", "--questions"].includes(flag))) {
    console.log("usage: findings.ts <model.json> <work> [--json | --writer | --questions]");
    process.exit(2);
  }
  const { model: m } = weave(JSON.parse(readFileSync(file, "utf8")));
  const fs = findingsOf(m, readLogs(work));
  if (flag === "--json") console.log(JSON.stringify(fs, null, 2));
  else if (flag === "--questions") {
    const { questions, left } = questionsOf(m, fs);
    console.log(JSON.stringify({ questions, left: left.map((q) => q.id) }, null, 2));
  } else if (flag === "--writer") {
    process.stdout.write(writerText(fs));
    const left = fs.filter((f) => f.untested).reduce((n, f) => n + speaksFor(f), 0);
    if (left)
      console.log(
        `note: ${left} branch(es) have no generated test, which the report lists: leave them`,
      );
  } else for (const f of fs) console.log(`${f.to.padEnd(8)} [${f.id}] ${f.text}`);
  process.exit(fs.some((f) => f.to === "writer" || f.to === "compiler") ? 1 : 0);
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main();
