// Builds the page people work on, from the forms and from cases that really ran.
//   node build.mjs <forms> <cases> <out.html>
// ESBUILD names the bundler's folder when it cannot be found from here.
//     forms: <version>/<form>-<workflow>/   version: today | changed
//     cases: <open|bad>-<form>-<workflow>/  an output folder of the harness (../harness/run.mjs)
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const [forms, cases, out] = process.argv.slice(2);
const here = dirname(fileURLToPath(import.meta.url));
const json = (file) => JSON.parse(readFileSync(file, "utf8"));
const NAMES = { refunds: "Refund", invoices: "Invoice", tickets: "SortTicket" };
const when = (ms) => new Date(ms).toISOString().slice(0, 16).replace("T", " ");
const short = (v) => {
  if (typeof v === "number" || typeof v === "boolean") return v;
  const t = typeof v === "string" ? v : JSON.stringify(v);
  return t === undefined ? "" : t.length > 400 ? `${t.slice(0, 400)} …` : t;
};

/** steps.mjs cut into its functions: `{ Check: "export async function…", "": what they share }`. */
function functionsOf(code, states) {
  const parts = { "": "" };
  let at = "";
  for (const line of code.split("\n")) {
    const m = line.match(/^export (?:async )?(?:function|const) (\w+)/);
    if (m && states.includes(m[1])) at = m[1];
    parts[at] = `${parts[at] ?? ""}${line}\n`;
    if (at && /^\}/.test(line)) at = "";
  }
  return Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, v.trim()]));
}

const read = {
  script: (dir) => ({ code: readFileSync(join(dir, "automation.mjs"), "utf8") }),
  coarse(dir) {
    const f = json(join(dir, "frame.json"));
    const code = functionsOf(readFileSync(join(dir, "steps.mjs"), "utf8"), Object.keys(f.states));
    return { frame: f, code };
  },
  detailed(dir, workflow) {
    const at = join(dir, "processes", NAMES[workflow]);
    const parameters = json(join(at, "process.json")).parameters.properties;
    const slim = (s) => ({
      key: s.key,
      description: s.description,
      outcome: s.outcome,
      transitions: s.transitions,
      call: s.agent?.call && {
        operation: s.agent.call.operation,
        input: s.agent.call.input,
        events: s.agent.call.events,
      },
      // a step an AI does
      work: s.agent && !s.agent.call ? s.description : undefined,
      asks:
        s.asks &&
        Object.values(s.asks).map((a) => ({
          to: a.addressee?.roles,
          message: a.message,
          kind: a.kind,
          options: a.options,
          schema: a.schema?.properties,
        })),
      after: s.after,
      events: (s.events ?? []).map((e) => ({
        event: e.event,
        description: e.description,
        when: e.when,
        set: e.set,
      })),
      states: (s.states ?? []).map(slim),
    });
    return { chart: slim(json(join(at, "process.fsm.json"))), parameters };
  },
};

const journal = (file) =>
  Object.entries(json(file)).map(([name, k]) => ({
    at: k.at ? when(k.at) : "",
    step: name.replace(/#1$/, ""),
    result: k.done
      ? k.error
        ? `failed: ${k.error}`
        : short(k.value)
      : k.until
        ? `waiting, at the longest until ${when(k.until)}`
        : "not finished",
    open: !k.done,
  }));

function recordOf(form, dir) {
  if (form === "script") return { steps: journal(join(dir, "work/script-0/journal.json")) };
  const runs = join(dir, "work/home/runs");
  const root = join(runs, readdirSync(runs)[0], "instances/root");
  const log = readdirSync(join(root, "log"))
    .sort()
    .flatMap((f) =>
      readFileSync(join(root, "log", f), "utf8")
        .trim()
        .split("\n"),
    )
    .map((l) => JSON.parse(l));
  const time = (e) => e.stamp.replace(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d).*/, "$1-$2-$3 $4:$5");
  const steps = [];
  let began = {};
  for (const e of log) {
    if (e.type === "step") {
      if (steps.length && e.event) steps.at(-1).left = e.event;
      const state = e.to.at(-1);
      if (state && e.to.length > 1) steps.push({ at: time(e), state, path: e.to.slice(1) });
    } else if (e.type === "agent" && e.variables?.set && steps.length) {
      const { event: _, ...set } = e.variables.set;
      if (Object.keys(set).length)
        steps.at(-1).kept = Object.fromEntries(Object.entries(set).map(([k, v]) => [k, short(v)]));
    } else if (e.type === "request" && steps.length) {
      steps.at(-1).asked = short(e.request?.message ?? "");
    } else if (e.type === "answer") steps.at(-1).answer = short(e.answer);
    else if (e.type === "end") steps.at(-1).ended = e.event;
    else if (e.type === "start") {
      began = Object.fromEntries(Object.entries(e.variables).map(([k, v]) => [k, short(v)]));
    }
  }
  if (form === "coarse") {
    const code = join(dir, "work/code-0");
    for (const f of readdirSync(code).filter((f) => !f.endsWith(".over.json"))) {
      const [, state] = f.split(".");
      const s = steps.find((x) => x.state === state && !x.inner);
      if (s) s.inner = journal(join(code, f));
    }
    // the host sends the reminders; its page shows them with the question
    for (const e of json(join(dir, "seen.json")).effects)
      if (e.op === "mail.send" && /^Reminder:/.test(e.input.subject)) {
        const s = steps.filter((x) => x.asked && x.at <= e.at).at(-1);
        if (s) s.reminded = [...(s.reminded ?? []), e.at];
      }
  }
  return { began, steps };
}

const questions = json(join(here, "questions.json"));
const data = {};
for (const [w, q] of Object.entries(questions)) {
  data[w] = { ...q, forms: {} };
  for (const form of ["script", "coarse", "detailed"])
    data[w].forms[form] = {
      today: read[form](join(forms, "today", `${form}-${w}`), w),
      changed: read[form](join(forms, "changed", `${form}-${w}`), w),
      open: recordOf(form, join(cases, `open-${form}-${w}`)),
      bad: recordOf(form, join(cases, `bad-${form}-${w}`)),
    };
}

const repo = join(here, "../../../../../..");
// the program's record begins with the same facts as the chart's
for (const d of Object.values(data))
  for (const c of ["open", "bad"]) d.forms.script[c].began = d.forms.coarse[c].began;

const { build } = createRequire(import.meta.url)(process.env.ESBUILD ?? "esbuild");
const chart = await build({
  entryPoints: [join(here, "chart.ts")],
  bundle: true,
  write: false,
  format: "iife",
  platform: "browser",
  minify: true,
  // from the sources, so nothing has to be built first
  alias: { "@statewalker/fsm-charts": join(repo, "packages/fsm-charts/src/index.ts") },
  nodePaths: [join(repo, "node_modules/.pnpm/node_modules")],
});
const safe = (s) => s.replace(/<\/script/gi, "<\\/script").replace(/<!--/g, "<\\!--");
writeFileSync(
  out,
  readFileSync(join(here, "page.html"), "utf8")
    .replace("/*CHART*/", () => safe(chart.outputFiles[0].text))
    .replace('"DATA"', () => safe(JSON.stringify(data)).replace(/</g, "\\u003c")),
);
console.log(`${out}: ${Math.round(readFileSync(out).length / 1024)} KB`);
