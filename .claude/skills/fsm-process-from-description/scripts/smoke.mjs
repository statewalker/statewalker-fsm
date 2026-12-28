// The optional smoke run of the static check (static.mjs --smoke): one path file generated in code, no agent writing it.
// It takes one covering route of layer 1 to the root's main end (its first declared end that is no decline, refusal or
// failure; the route taking the most leaves, with no timer and no send-back), walks it with the engine's own table
// functions (evaluateEntry, evaluateTable) over simulated data, and at each leaf picks the smallest input that takes the
// route's event: a form's answer from its schema (enums, the rules' literals, bounds ±1, "x"), a decline or an answer, as the event
// needs one; an agent's outputs from its output schema (the event it must claim plus schema-minimal values) and the
// files its rules read; a spawn's children walked the same way to the end its join needs. Where schema-minimal values
// fail (a cross-field rule: a list sized as an input, items matching it), the library's own samples follow, in file
// order: its stand-in rows for the state, filled from the route's inputs as lib/standins.ts fills them (their files
// too), then processes/cases.json's rows for the leaf (their outputs and files), and its hand paths' answers for a form;
// generated rows and paths (a gen-* file still marked and unchanged) are never samples. Only when none of
// these takes the event, a best-effort attempt builds outputs (or a form's answer) from the rule (`constructed`). The answers go to a path file
// and the outputs to stand-in rows (scripted/standins.json, played by lib/standins.ts), written into a copy of the work
// folder (<work>/.home/_smoke), where check.sh runs that one path once. A leaf whose events come from trigger code has no
// table to solve: the smoke run is then not generated, and says where.

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { processGraph } from "./witness.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const UNHAPPY =
  /^(declin|reject|refus|fail|timedOut|timeout|checkFailed|childFailed|abandon|cancel|expired|withdraw|unconfirm|missing|outOfScope|stopped|escalat)/i;
const ENGINE = new Set(["failed", "timedOut", "childFailed", "checkFailed"]);
const SEND_BACK = new Set(["revise", "reask"]);
const LIT = String.raw`("(?:[^"\\]|\\.)*"|true|false|-?\d+(?:\.\d+)?)`;
const CAP = 600;
const GEN = "gen-"; // generated path files (--paths): paths/gen-<end>[-<n>].json
// A generated path file carries `"generated": true` and `"hash"`, the sha256 of what was written without those two
// keys. Only a gen-* file still marked and unchanged since is generated (replaced on the next run, never a sample); a
// gen-* file without the mark, or edited since, is a hand path a session took over: kept, its name never reused.
const pathHash = (file) => createHash("sha256").update(JSON.stringify(file)).digest("hex");
/** Whether a parsed path file is a generated one as written (marked, its content matching its hash). */
export function isGeneratedPathFile(p) {
  if (!p || typeof p !== "object" || p.generated !== true || typeof p.hash !== "string")
    return false;
  const { generated, hash, ...rest } = p;
  return pathHash(rest) === hash;
}
/** The path files of `pdir` by kind: `generated` (gen-* names still generated), `hand` (every other name). */
export function pathKinds(pdir) {
  const generated = new Set();
  const hand = new Set();
  if (pdir && existsSync(pdir))
    for (const f of readdirSync(pdir).filter((x) => x.endsWith(".json"))) {
      const name = f.slice(0, -5);
      let gen = false;
      if (f.startsWith(GEN))
        try {
          gen = isGeneratedPathFile(JSON.parse(readFileSync(join(pdir, f), "utf8")));
        } catch {}
      (gen ? generated : hand).add(name);
    }
  return { generated, hand };
}
/** The path names a stand-in row's gate names (`^(a|b)$`), undefined when it is no gen-* gate. */
const gateNames = (r) => {
  const m =
    typeof r?.when?.path?.matches === "string"
      ? /^\^\((gen-[^()]*)\)\$$/.exec(r.when.path.matches)
      : undefined;
  return m ? m[1].split("|") : undefined;
};
/** A generated stand-in row: gated to gen-* paths only, none of them a hand path (`hand`: the names a session took over). */
const isGeneratedRow = (r, hand = new Set()) => {
  const names = gateNames(r);
  return !!names && !names.some((n) => hand.has(n));
};
const BRANCH = 10; // inputs tried a step before the search backtracks past it
const BUDGET = 4000; // steps of one search

class SmokeError extends Error {}
/** The work an exploration may do is spent: it ends with what it found. */
class WorkSpent extends Error {}
const FILES = Symbol("files"); // a sample's own files (a stand-in row's), carried beside its outputs
const WAY = Symbol("way"); // on a form answer: `Leaf:event#declined|answered`, the way it took its step (no JSON key)
// a decline: `status == "declined"`, or a list holding it (`status in ["declined", "expired"]`, B2/s4 and s6)
const DECLINE_RE = /\.status\s*(?:==\s*"declined"|in\s*\[[^\]]*"declined")/;
/** The ways a form leaf's rule for an event can take it: a decline when it reads one, an answer when it reads the
 * form's value or an answered status (`status == "declined" || value.decision == "reject"`: both). */
export function formWays(when) {
  const w = String(when ?? "");
  const ways = [];
  if (DECLINE_RE.test(w)) ways.push("declined");
  if (!DECLINE_RE.test(w) || /forms\.\w+\.value\b|\.status\s*==\s*"answered"/.test(w))
    ways.push("answered");
  return ways;
}

const clone = (x) => (x === undefined ? undefined : structuredClone(x));
const parseLit = (s) => JSON.parse(s);

/** Literal hints the rules give an accessor (`forms.f.value.x`, `outputs.x`): values to try first. */
function hintsOf(text, acc) {
  const e = acc.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const out = [];
  for (const m of text.matchAll(new RegExp(`${e}\\s*(==|!=)\\s*${LIT}`, "g")))
    out.push(parseLit(m[2]));
  for (const m of text.matchAll(new RegExp(`${e}\\s+in\\s+\\[([^\\]]*)\\]`, "g")))
    for (const l of m[1].matchAll(new RegExp(LIT, "g"))) out.push(parseLit(l[1]));
  for (const m of text.matchAll(new RegExp(`${e}\\s*(<=|>=|<|>)\\s*(-?\\d+(?:\\.\\d+)?)`, "g"))) {
    const b = Number(m[2]);
    out.push(b, b + 1, b - 1);
  }
  for (const m of text.matchAll(
    new RegExp(`${e}\\.(?:contains|startsWith|endsWith)\\(${LIT}\\)`, "g"),
  ))
    out.push(String(parseLit(m[1])));
  return out;
}

/** Candidate values for one schema, smallest first. */
function candidates(schema = {}, hints = [], params = {}) {
  const out = [];
  const t = schema.type ?? (schema.enum ? typeof schema.enum[0] : undefined);
  if (schema.enum)
    return [...new Set([...hints.filter((h) => schema.enum.includes(h)), ...schema.enum])];
  if (schema.const !== undefined) return [schema.const];
  if (t === "string") {
    const min = schema.minLength ?? 0;
    for (const h of hints) if (typeof h === "string") out.push(h);
    // blank last (a re-ask's answer: a rule refusing `trim(x) == ""`), after every value that fills the field
    out.push("x".padEnd(Math.max(1, min), "x"), "Example text.", " ", "");
    return [
      ...new Set(
        out.filter(
          (v) =>
            v.length >= min && (schema.maxLength === undefined || v.length <= schema.maxLength),
        ),
      ),
    ];
  }
  if (t === "integer" || t === "number") {
    for (const h of hints) if (typeof h === "number") out.push(h);
    for (const v of Object.values(params)) if (typeof v === "number") out.push(v, v + 1, v - 1);
    out.push(schema.minimum ?? 1, 0, 1, 2, 1000000000001);
    return [
      ...new Set(
        out.filter(
          (v) =>
            (schema.minimum === undefined || v >= schema.minimum) &&
            (schema.maximum === undefined || v <= schema.maximum) &&
            (t === "number" || Number.isInteger(v)),
        ),
      ),
    ];
  }
  if (t === "boolean")
    return [...new Set([...hints.filter((h) => typeof h === "boolean"), true, false])];
  if (t === "array") {
    const item = candidates(schema.items ?? { type: "string" }, [], params)[0];
    const n = Math.max(1, schema.minItems ?? 1);
    return [Array(n).fill(item), [], [item, item]];
  }
  if (t === "object" || schema.properties) return [objectBase(schema, () => [], params)];
  return ["x"];
}
function objectBase(schema, hintFor, params) {
  const o = {};
  for (const k of schema.required ?? [])
    o[k] = candidates(schema.properties?.[k], hintFor(k), params)[0];
  return o;
}
/** A value of `schema` whose every array (nested ones too) has `n` items, every field filled. */
function filled(schema = {}, n, hint) {
  const t =
    schema.type ?? (schema.enum ? typeof schema.enum[0] : schema.properties ? "object" : undefined);
  if (schema.enum) return hint !== undefined && schema.enum.includes(hint) ? hint : schema.enum[0];
  if (t === "array")
    return Array.from({ length: Math.max(n, schema.minItems ?? 0) }, (_, i) =>
      filled(schema.items ?? { type: "string" }, n, undefined, i),
    );
  if (t === "object")
    return Object.fromEntries(
      Object.entries(schema.properties ?? {}).map(([k, v]) => [k, filled(v, n)]),
    );
  if (t === "string") return typeof hint === "string" ? hint : `x${arguments[3] ?? ""}`;
  return candidates(schema, hint === undefined ? [] : [hint])[0];
}
/** A stand-in row's strings filled as lib/standins.ts fills them: {{inputs.<name>…}}, {{reason}}, {{visit}}; a string
 * that is one {{…}} alone takes the value as it is (a list, a number). */
function fillTemplate(v, scope) {
  const lookup = (p) =>
    p.split(".").reduce((x, k) => (x && typeof x === "object" ? x[k] : undefined), scope);
  if (typeof v === "string") {
    const whole = /^\{\{\s*([\w.]+)\s*\}\}$/.exec(v);
    if (whole) return clone(lookup(whole[1]));
    return v.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, p) => {
      const x = lookup(p);
      return x === undefined ? "" : typeof x === "string" ? x : JSON.stringify(x);
    });
  }
  if (Array.isArray(v)) return v.map((x) => fillTemplate(x, scope));
  if (v && typeof v === "object")
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fillTemplate(x, scope)]));
  return v;
}

/** A best-effort attempt after the samples: outputs built from the leaf's rule text and the inputs. A list compared in
 * size with a variable (`size(outputs.sections) == size(vars.questions)`) gets that length; an item field named for a
 * list variable (`question` for `questions`), or compared by the rule when the list's size follows a variable, takes
 * that variable's items in order; a number field counts 1..n; a nested list takes the sizes the rule bounds it by (`size(s.points) >= 2`); a
 * field the rule compares with a variable (`outputs.x == vars.y`), or named as one, copies it. One object per size
 * tried, the rule's bounds first. */
function* constructed(schema = {}, text = "", vars = {}, hintFor = () => [], acc = "outputs.") {
  const props = schema.properties ?? {};
  const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const typeOf = (sc) =>
    sc?.type ?? (sc?.enum ? typeof sc.enum[0] : sc?.properties ? "object" : undefined);
  const plural = (p) => [`${p}s`, `${p}es`, p.replace(/y$/, "ies")];
  const lengthOf = (k) => {
    const o = `size\\(${esc(acc + k)}\\)`;
    for (const re of [
      new RegExp(`${o}\\s*==\\s*size\\(vars\\.(\\w+)\\)`),
      new RegExp(`size\\(vars\\.(\\w+)\\)\\s*==\\s*${o}`),
    ]) {
      const m = re.exec(text);
      if (m && Array.isArray(vars[m[1]])) return { n: vars[m[1]].length, from: m[1] };
    }
    const m = new RegExp(`${o}\\s*==\\s*(\\d+)`).exec(text);
    return m ? { n: Number(m[1]) } : undefined;
  };
  const sizesOf = (p) => {
    const out = [];
    for (const m of text.matchAll(
      new RegExp(`size\\([\\w.]*\\b${esc(p)}\\)\\s*(>=|<=|>|<|==)\\s*(\\d+)`, "g"),
    )) {
      const b = Number(m[2]);
      out.push(m[1] === ">" ? b + 1 : m[1] === "<" ? b - 1 : b);
    }
    return [...new Set([...out, 1, 2, 3])].filter((x) => x >= 0);
  };
  const copied = (k) => {
    const m = new RegExp(
      `${esc(acc + k)}\\s*==\\s*vars\\.(\\w+)\\b|vars\\.(\\w+)\\s*==\\s*${esc(acc + k)}\\b`,
    ).exec(text);
    if (m) return (m[1] ?? m[2]) in vars ? { v: clone(vars[m[1] ?? m[2]]) } : undefined;
    // a variable of the field's name, when it holds something (a revision's title)
    const v = vars[k];
    return v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length)
      ? undefined
      : { v: clone(v) };
  };
  const sourceFor = (p, from) => {
    for (const q of plural(p)) if (Array.isArray(vars[q])) return vars[q];
    // or the list the length follows, for the field the rule compares with something (`normalize(s.question) == …`)
    if (
      from &&
      new RegExp(`\\.${esc(p)}\\b\\)*\\s*==|==\\s*[\\w(]*\\w+\\.${esc(p)}\\b`).test(text) &&
      Array.isArray(vars[from]) &&
      vars[from].every((x) => typeof x !== "object")
    )
      return vars[from];
    return undefined;
  };
  // the value of `sc` at item `i` of a list (`from`: the variable its length follows), sizes picked by `t`
  const value = (sc, name, i, t, from, hint) => {
    const ty = typeOf(sc);
    if (sc?.const !== undefined) return sc.const;
    if (sc?.enum) return hint !== undefined && sc.enum.includes(hint) ? hint : sc.enum[0];
    if (ty === "integer" || ty === "number")
      return typeof hint === "number" ? hint : Math.max(sc?.minimum ?? 1, i + 1);
    if (ty === "boolean") return typeof hint === "boolean" ? hint : true;
    if (ty === "string") {
      const src = sourceFor(name, from);
      if (src && i < src.length && typeof src[i] === "string") return src[i];
      // a field the rule splits into a list (`sections.split(",")`): one item, a number (the commonest listed thing)
      if (i === 0 && new RegExp(`${esc(acc + name)}\\.split\\(`).test(text)) return "1";
      return typeof hint === "string" && hint.trim() ? hint : `${name} ${i + 1}`;
    }
    if (ty === "array") {
      const sizes = sizesOf(name);
      const n = sizes[Math.min(t, sizes.length - 1)];
      return Array.from({ length: Math.max(n, sc?.minItems ?? 0) }, (_, j) =>
        value(sc?.items ?? { type: "string" }, singular(name), j, t, undefined),
      );
    }
    if (ty === "object")
      return Object.fromEntries(
        Object.entries(sc.properties ?? {}).map(([k, v]) => [
          k,
          value(v, k, i, t, from, undefined),
        ]),
      );
    return `${name} ${i + 1}`;
  };
  const singular = (p) => p.replace(/ies$/, "y").replace(/s$/, "");
  for (let t = 0; t < 4; t++) {
    const o = {};
    for (const [k, sc] of Object.entries(props)) {
      const hint = hintFor(k)[0];
      if (k === "event") {
        o[k] = hint ?? candidates(sc)[0];
        continue;
      }
      if (typeOf(sc) === "array") {
        const len = lengthOf(k);
        if (!len && Array.isArray(copied(k)?.v)) {
          o[k] = copied(k).v;
          continue;
        }
        const sizes = sizesOf(k);
        const n = len?.n ?? sizes[Math.min(t, sizes.length - 1)];
        o[k] = Array.from({ length: Math.max(n, sc.minItems ?? 0) }, (_, i) =>
          value(sc.items ?? { type: "string" }, singular(k), i, t, len?.from),
        );
        continue;
      }
      const c = copied(k);
      o[k] = c && typeof c.v === typeOf(sc) ? c.v : value(sc, k, 0, t, undefined, hint);
    }
    yield o;
  }
}
/** Objects for a schema, each once: the base (required fields), then one field at a time through its values, then
 * pairs; the samples after the generated values; `more` (a constructive attempt) last. */
function* objects(schema, hintFor, params, samples = [], now = Date.now(), more = []) {
  const seen = new Set();
  const all = function* () {
    yield* objectsRaw(schema, hintFor, params, samples, now);
    yield* more;
  };
  for (const o of all()) {
    // two samples of one output with other files are two samples
    const k = JSON.stringify(o) + (o?.[FILES] ? JSON.stringify(o[FILES]) : "");
    if (seen.has(k)) continue;
    seen.add(k);
    yield o;
  }
}
function* objectsRaw(schema, hintFor, params, samples = [], now = Date.now()) {
  const props = schema.properties ?? {};
  const base = objectBase(schema, hintFor, params);
  yield base;
  {
    // every field filled with its first value (time fields with now)
    const all = { ...base };
    for (const [k, v] of Object.entries(props))
      all[k] =
        (/(At|Time|Ms)$/.test(k) || /epoch/i.test(v?.description ?? "")) &&
        (v?.type === "integer" || v?.type === "number")
          ? now
          : (all[k] ?? candidates(v, hintFor(k), params)[0]);
    yield all;
  }
  for (const n of [1, 2, 3]) {
    const o = {};
    for (const [k, v] of Object.entries(props)) o[k] = filled(v, n, hintFor(k)[0]);
    yield o;
  }
  // the library's own samples (stand-in rows, path answers) after the generated values, before the wider search
  for (const x of samples)
    if (x && typeof x === "object") {
      const c = clone(x);
      if (x[FILES]) Object.defineProperty(c, FILES, { value: x[FILES] });
      yield c;
    }
  // a time field (`pagedAt`, epoch milliseconds) gets now first: timers count from the run's clock
  const timeLike = (k, v) =>
    (v?.type === "integer" || v?.type === "number") &&
    (/(At|Time|Ms)$/.test(k) || /epoch/i.test(v?.description ?? ""));
  const fields = Object.keys(props).map((k) => ({
    k,
    vals: [...(timeLike(k, props[k]) ? [now] : []), ...candidates(props[k], hintFor(k), params)],
    req: (schema.required ?? []).includes(k),
  }));
  let n = 0;
  for (const f of fields) for (const v of f.vals) if (n++ < CAP) yield { ...base, [f.k]: v };
  for (let i = 0; i < fields.length; i++)
    for (let j = i + 1; j < fields.length; j++)
      for (const a of fields[i].vals)
        for (const b of fields[j].vals)
          if (n++ < CAP) yield { ...base, [fields[i].k]: a, [fields[j].k]: b };
  // every optional field filled with its hinted value
  const all = { ...base };
  for (const f of fields) all[f.k] = f.vals[0];
  yield all;
}

/** An ask's answer schema: its own, else the one the engine gives its kind (requests.ts normalizeAsk: an approval's
 * decision approve|reject plus a comment, a choice's options plus "other" when allowed), mirrored when the bundle does
 * not export normalizeAsk. */
function askSchema(ask, engine) {
  if (ask?.schema) return ask.schema;
  try {
    const n = engine?.normalizeAsk?.(ask)?.ask?.schema;
    if (n) return n;
  } catch {}
  if (ask?.kind === "approval")
    return {
      type: "object",
      properties: {
        decision: { type: "string", title: "Decision", enum: ["approve", "reject"] },
        comment: { type: "string", title: "Comment" },
      },
      required: ["decision"],
    };
  if (ask?.kind === "choice") {
    const other = ask.other === true;
    const values = (ask.options ?? []).map((o) => (o && typeof o === "object" ? o.value : o));
    return {
      type: "object",
      properties: {
        choice: { type: "string", title: "Choice", enum: [...values, ...(other ? ["other"] : [])] },
        ...(other ? { other: { type: "string", title: "Other" } } : {}),
      },
      required: ["choice"],
    };
  }
  return { type: "object" };
}

/** Text a rule reads from a file: a heading per hasMarkdownHeading/hasHeading, then a last line holding every literal
 * the rules look for in it (contains, containsLoose, startsWith, endsWith; a last-line check finds them all there). */
function fileContent(text, path) {
  const e = path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = [];
  const lits = [];
  for (const m of text.matchAll(
    new RegExp(`has(?:Markdown)?Heading\\(files\\["${e}"\\],\\s*${LIT}\\)`, "g"),
  ))
    parts.push(`## ${parseLit(m[1])}`, "Text.");
  for (const m of text.matchAll(
    new RegExp(`files\\["${e}"\\]\\.(?:contains|startsWith|endsWith)\\(${LIT}\\)`, "g"),
  ))
    lits.push(String(parseLit(m[1])));
  // containsLoose(<anything reading files["path"]>, "lit"): the literal after the file's expression
  for (const m of text.matchAll(
    new RegExp(
      `containsLoose\\((?:[^"]|"(?!,))*?files\\["${e}"\\][^,]*(?:\\[[^\\]]*\\])?[^,]*,\\s*${LIT}\\)`,
      "g",
    ),
  ))
    lits.push(String(parseLit(m[1])));
  if (lits.length) parts.push([...new Set(lits)].join(" "));
  return `${parts.length ? parts.join("\n") : "# Draft\n\nText."}\n`;
}

/** A library's smoke route walker over the engine's table functions. */
function Walker(
  loaded,
  engine,
  routes,
  work,
  { now = Date.now(), budget: stepBudget = BUDGET, force = {} } = {},
) {
  // the library's own samples come first: its stand-in rows' outputs and its paths' answers (schema-valid, authored)
  const standins = {};
  const caseOutputs = {};
  const pathAnswers = {};
  if (work) {
    const pdir = join(work, "paths");
    const kinds = pathKinds(pdir);
    for (const proc of Object.keys(loaded.lib)) {
      const f = join(work, "processes", proc, "scripted", "standins.json");
      // generated rows (--paths: gated to generated gen-* paths) are no samples: the generated paths stay reproducible
      if (existsSync(f))
        try {
          standins[proc] = Object.fromEntries(
            Object.entries(JSON.parse(readFileSync(f, "utf8"))).map(([k, rs]) => [
              k,
              (Array.isArray(rs) ? rs : []).filter((r) => !isGeneratedRow(r, kinds.hand)),
            ]),
          );
        } catch {}
    }
    // processes/cases.json's rows: an agent leaf's outputs (a row's `outputs`, else its `vars` the leaf declares as
    // outputs) and files are samples after the stand-in rows, keyed "<Leaf>" or "<Process>/<Leaf>"
    const cf = join(work, "processes", "cases.json");
    let cases = {};
    if (existsSync(cf))
      try {
        cases = JSON.parse(readFileSync(cf, "utf8")) ?? {};
      } catch {}
    for (const [k, rows] of Object.entries(cases)) {
      if (k === "_params" || !Array.isArray(rows)) continue;
      const [proc, leaf] = k.includes("/") ? k.split("/") : [undefined, k];
      for (const pn of proc ? [proc] : Object.keys(loaded.lib)) {
        const p = loaded.lib[pn];
        if (!p?.prompts.includes(leaf)) continue;
        let st;
        const find = (s) => {
          if (s.key === leaf) st ??= s;
          for (const c of s.states ?? []) find(c);
        };
        find(p.chart);
        const names = new Set((st?.outputs?.variables ?? []).map((v) => v.name));
        for (const r of rows) {
          const o =
            r?.outputs && typeof r.outputs === "object"
              ? r.outputs
              : Object.fromEntries(Object.entries(r?.vars ?? {}).filter(([n]) => names.has(n)));
          if (!Object.keys(o).length && !r?.files) continue;
          ((caseOutputs[pn] ??= {})[leaf] ??= []).push({
            outputs: o,
            ...(r.files ? { files: r.files } : {}),
          });
        }
      }
    }
    if (existsSync(pdir))
      for (const f of readdirSync(pdir)
        .filter((x) => x.endsWith(".json") && !kinds.generated.has(x.slice(0, -5)))
        .sort())
        try {
          for (const a of JSON.parse(readFileSync(join(pdir, f), "utf8")).answers ?? [])
            if (a.value !== undefined)
              (pathAnswers[a.request.split("/").pop()] ??= []).push(a.value);
        } catch {}
  }
  const { compileTable, chartVariableSchemas, evaluateTable, evaluateEntry } = engine;
  const compiled = {};
  const leafOf = (proc, key) => {
    let found;
    const walk = (s, parent) => {
      if (s.key === key) found ??= { s, parent };
      for (const c of s.states ?? []) walk(c, s);
    };
    walk(loaded.lib[proc].chart);
    return found;
  };
  const tableOf = (proc, s) => {
    const id = `${proc}/${s.key}`;
    if (!(id in compiled)) {
      const p = loaded.lib[proc];
      const agent = p.prompts.includes(s.key);
      compiled[id] = s.table
        ? compileTable({
            state: s,
            agent,
            parameters: p.manifest.parameters,
            variables: chartVariableSchemas(p.chart),
            constants: p.chart.constants,
          }).table
        : undefined;
    }
    return compiled[id];
  };
  const answers = [];
  const rows = {};
  /** The process's route to `end`: the covering route taking the most leaves, with no timer and no send-back. */
  const routeTo = (proc, end) => {
    const rs = (routes.processes[proc]?.routes ?? []).filter((r) => r.end === end);
    const timers = new Set();
    const walk = (s) => {
      for (const v of [...Object.values(s.after ?? {}), ...Object.values(s.at ?? {})])
        timers.add(`${s.key}:${v}`);
      for (const c of s.states ?? []) walk(c);
    };
    walk(loaded.lib[proc].chart);
    const leafEv = (pair) =>
      `${pair.slice(0, pair.lastIndexOf(":")).split("/").at(-1)}:${pair.slice(pair.lastIndexOf(":") + 1)}`;
    const ok = rs.filter(
      (r) =>
        !r.route.some(
          (p) => timers.has(leafEv(p)) || SEND_BACK.has(p.slice(p.lastIndexOf(":") + 1)),
        ),
    );
    const score = (r) =>
      new Set(r.route.map((p) => p.slice(0, p.lastIndexOf(":")))).size * 100 - r.route.length;
    return (ok.length ? ok : rs).sort((a, b) => score(b) - score(a))[0];
  };
  const mainEnd = (proc) => {
    const declared = [
      ...new Set(
        (loaded.lib[proc].chart.transitions ?? [])
          .filter((t) => t[2] === "" && t[1] !== "*")
          .map((t) => t[1]),
      ),
    ];
    const reached = new Set((routes.processes[proc]?.routes ?? []).map((r) => r.end));
    // the happy end whose route takes the most leaves (resolved over falseAlarm)
    const leaves = (e) =>
      new Set(routeTo(proc, e)?.route.map((p) => p.slice(0, p.lastIndexOf(":"))) ?? []).size;
    const pick = (es) => es.sort((a, b) => leaves(b) - leaves(a))[0];
    return (
      pick(declared.filter((e) => !UNHAPPY.test(e) && !ENGINE.has(e) && reached.has(e))) ??
      pick(declared.filter((e) => !ENGINE.has(e) && reached.has(e)))
    );
  };
  const paramsOf = (proc, given = {}) => {
    const props = loaded.lib[proc].manifest.parameters?.properties ?? {};
    const out = {};
    for (const [k, s] of Object.entries(props)) if (s.default !== undefined) out[k] = s.default;
    for (const k of loaded.lib[proc].manifest.parameters?.required ?? [])
      if (!(k in out)) out[k] = candidates(props[k])[0];
    return { ...out, ...given };
  };
  /** A root's start parameters are free (any value their schema allows; the default is one sample): its defaults
   * first, then each parameter its rules read set to each value its schema and the rules' literals give. */
  const paramVariants = (proc, given = {}) => {
    // v1.3 (B2/s4, s6): every parameter a rule reads is varied, the given ones too (the given value first); each
    // optional one is also left out; and the parameters one rule reads together are varied together (a decision over
    // several parameters), each such rule's combinations in candidate order, before the single-key variants
    const base = paramsOf(proc, given);
    const out = [base];
    const man = loaded.lib[proc].manifest.parameters ?? {};
    const props = man.properties ?? {};
    const required = new Set(man.required ?? []);
    const whens = [];
    let text = "";
    const walk = (s) => {
      for (const r of s.table ?? []) {
        whens.push(String(r.when ?? ""));
        text += `${[r.when, ...Object.values(r.set ?? {})].join("\n")}\n`;
      }
      for (const c of s.states ?? []) walk(c);
    };
    walk(loaded.lib[proc].chart);
    const reads = (t, k) => new RegExp(`\\bparams\\.${k}\\b`).test(t);
    const valuesOf = (k) => {
      const vs = candidates(props[k], hintsOf(text, `params.${k}`));
      return k in base
        ? [base[k], ...vs.filter((v) => JSON.stringify(v) !== JSON.stringify(base[k]))]
        : vs;
    };
    const seen = new Set([JSON.stringify(base)]);
    const push = (o) => {
      const sig = JSON.stringify(o);
      if (seen.has(sig) || out.length >= 48) return;
      seen.add(sig);
      out.push(o);
    };
    // each optional parameter left out (a rule's `has(params.x)` or a default)
    for (const k of Object.keys(props)) {
      if (required.has(k) || !(k in base) || props[k].default !== undefined) continue;
      const o = { ...base };
      delete o[k];
      push(o);
    }
    // the parameters a rule reads together, combined (at most 4 values each, 16 combinations a rule)
    for (const w of whens) {
      const ks = Object.keys(props).filter((k) => reads(w, k));
      if (ks.length < 2) continue;
      let combos = [{}];
      for (const k of ks.slice(0, 3))
        combos = combos.flatMap((c) =>
          valuesOf(k)
            .slice(0, 4)
            .map((v) => ({ ...c, [k]: v })),
        );
      for (const c of combos.slice(0, 16)) push({ ...base, ...c });
    }
    for (const k of Object.keys(props)) {
      if (!reads(text, k)) continue;
      for (const v of valuesOf(k)) push({ ...base, [k]: v });
    }
    return out;
  };
  /** Whether the leaf a failure names reads a parameter: only then are the other parameter values worth a try. */
  const paramsMatter = (message) => {
    const m = /^([^/:\s]+)\/([^:\s]+):/.exec(String(message ?? ""));
    if (!m || !loaded.lib[m[1]]) return false;
    const found = leafOf(m[1], m[2]);
    return (found?.s?.table ?? []).some((r) => /\bparams\./.test(String(r.when ?? "")));
  };
  /** The parameters `params` sets beyond the defaults (a path file's `params`). */
  const paramsGiven = (proc, params, given = {}) => {
    const d = paramsOf(proc, given);
    const over = Object.fromEntries(
      Object.entries(params).filter(([k, v]) => JSON.stringify(d[k]) !== JSON.stringify(v)),
    );
    return { ...given, ...over };
  };
  /** Walks `proc` to `end` from `params`; returns its final data (vars, files, shared written). */
  // a child's walk, remembered by its process, end, parameters and the shared data it starts from: a join tried
  // again (another end combination, a backtracked parent step) never walks the same child twice (B2/s7's lanes)
  const walked = new Map();
  const walkProcess = (proc, end, params, shared, depth = 0) => {
    const memo = JSON.stringify([proc, end, params, shared, depth]);
    const hit = walked.get(memo);
    if (hit) {
      if (hit.error) throw hit.error;
      for (const k of Object.keys(shared)) delete shared[k];
      Object.assign(shared, structuredClone(hit.shared));
      // the answers and stand-in rows its walk made, made again
      answers.push(...hit.answers.map((a) => ({ ...a })));
      for (const [p, byState] of Object.entries(hit.rows))
        for (const [k, rs] of Object.entries(byState))
          ((rows[p] ??= {})[k] ??= []).push(...structuredClone(rs));
      return structuredClone(hit.result);
    }
    const a0 = answers.length;
    const r0 = Object.fromEntries(
      Object.entries(rows).map(([p, byState]) => [
        p,
        Object.fromEntries(Object.entries(byState).map(([k, rs]) => [k, rs.length])),
      ]),
    );
    try {
      const result = walkProcessOnce(proc, end, params, shared, depth);
      const made = {};
      for (const [p, byState] of Object.entries(rows))
        for (const [k, rs] of Object.entries(byState)) {
          const fresh = rs.slice(r0[p]?.[k] ?? 0);
          if (fresh.length) (made[p] ??= {})[k] = structuredClone(fresh);
        }
      walked.set(memo, {
        result: structuredClone(result),
        shared: structuredClone(shared),
        answers: answers.slice(a0).map((a) => ({ ...a })),
        rows: made,
      });
      return result;
    } catch (e) {
      if (e instanceof SmokeError) walked.set(memo, { error: e });
      throw e;
    }
  };
  const walkProcessOnce = (proc, end, params, shared, depth = 0) => {
    if (depth > 3) throw new SmokeError(`${proc}: children nested too deep`);
    const route = routeTo(proc, end);
    if (!route) throw new SmokeError(`${proc}: no covering route ends ${end}`);
    // the chosen route first, then the process's other routes to that end (a child's parameters may decide its branch)
    const others = (routes.processes[proc]?.routes ?? [])
      .filter((r) => r.end === end && r !== route && !/^failure/.test(r.kind))
      .sort((a, b) => a.route.length - b.route.length);
    // the routes to try: the chosen one and the others, and for a route a step refuses, the other events into the
    // refused state (or one before it) on the way (repairRoutes): a child's parameters may need another way there
    const queue = [route, ...others].slice(0, 8).map((r) => r.route);
    const tried = new Set();
    let first;
    let n = 0;
    while (queue.length && n < 16) {
      const pairs = queue.shift();
      const sig = pairs.join(" ");
      if (tried.has(sig)) continue;
      tried.add(sig);
      n++;
      const data = { vars: { ...params }, files: {}, shared: structuredClone(shared) };
      try {
        walkPairs(proc, pairs, data, {}, depth);
      } catch (e) {
        if (!(e instanceof SmokeError)) throw e;
        first ??= e;
        const g = graphOf(proc);
        if (g)
          queue.push(
            ...repairRoutes(g, pairs, e.at ?? 0)
              .filter((x) => !tried.has(x.join(" ")))
              .slice(0, 6),
          );
        continue;
      }
      for (const k of Object.keys(shared)) delete shared[k];
      Object.assign(shared, data.shared);
      return { route: { route: pairs, end }, data };
    }
    throw first;
  };
  const graphs = {};
  const graphOf = (proc) =>
    (graphs[proc] ??= loaded.lib[proc] ? processGraph(loaded.lib[proc].chart).g : undefined);
  /** Walks `proc` along the given pairs (`Stack/Leaf:event`) from `params` (--paths: a route of its own). */
  const walkRoute = (proc, pairs, params, shared = {}) => {
    const data = { vars: { ...params }, files: {}, shared };
    const visits = {};
    walkPairs(proc, pairs, data, visits, 0);
    return { ...data, visits };
  };
  /** Steps `pairs` (`Stack/Leaf:event`) over `data`, each with the smallest input that takes its event. */
  // one step's options: each a way to take the pair's event (the inputs it needs), applied by `take()`
  // the steps tried in the exploration under way, the children's own walks included, and how many it may try: a step
  // that starts children walks each of them, so a limit on its own steps alone grows with every level of nesting
  let spent = 0;
  let workLimit = Number.POSITIVE_INFINITY;
  function* stepOptions(proc, pair, data, visits, depth, onEntry) {
    {
      if (spent++ >= workLimit) throw new WorkSpent();
      const i = pair.lastIndexOf(":");
      const key = pair.slice(0, i).split("/").at(-1);
      const ev = pair.slice(i + 1);
      const { s } = leafOf(proc, key);
      visits[key] = (visits[key] ?? 0) + 1;
      const visitNo = visits[key];
      const table = tableOf(proc, s);
      if (!table)
        throw new SmokeError(
          `${proc}/${key} is code (a trigger): no table to derive its input from`,
        );
      const state = { visit: visits[key], enteredAt: 0, key, reason: "" };
      const base = {
        vars: data.vars,
        files: data.files,
        forms: {},
        children: [],
        shared: data.shared,
        state,
      };
      const plan = evaluateEntry(table, base);
      if (onEntry?.(key, plan, data) === "stop") {
        yield { stop: true };
        return;
      }
      if (plan.problems.length)
        throw new SmokeError(
          `${proc}/${key}: its entry fails on the simulated data: ${plan.problems[0]}`,
        );
      const enter = () => {
        for (const w of plan.writes) (w.shared ? data.shared : data.files)[w.path] = w.content;
        if (plan.into) data.vars[plan.into] = plan.spawns.map((x) => x.key);
      };
      enter();
      // resumed for the next input: the search restored the data and visits from before this step, its entry with them
      const reenter = () => {
        visits[key] = visitNo;
        enter();
      };
      const after = (hit) => {
        Object.assign(data.vars, hit.proposal?.assign ?? {});
        const counter = table.rounds?.counter ?? table.reask?.counter;
        if (counter && SEND_BACK.has(ev) && !(counter in (hit.proposal?.assign ?? {})))
          data.vars[counter] = (Number(data.vars[counter]) || 0) + 1;
      };
      let found = 0;
      const text = (s.table ?? [])
        .map((r) => [r.when, ...Object.values(r.set ?? {})].join("\n"))
        .join("\n");
      const agent = loaded.lib[proc].prompts.includes(key);
      // a send-back: the engine's own proposal of it (a re-ask, with its round), or no rule holding
      const wants = (out) =>
        SEND_BACK.has(ev)
          ? out.proposal?.event === ev || (!out.proposal && !out.failure)
          : out.proposal?.event === ev;
      let hit;
      if (plan.spawns.length) {
        // the children: each walked to an end its join rule accepts
        // each child walked to each end it can reach (its main end first); the join is evaluated over the ends the
        // children were walked to, each child's own (v1.3, B2/s7: one end assumed for every child, and a child whose
        // walk failed, gave no join): every child at one end first, then one child at another end, the rest at theirs
        const endsOf = (proc) => [
          ...new Set(
            [
              mainEnd(proc),
              ...(routes.processes[proc]?.routes ?? [])
                .filter((r) => !/^failure/.test(r.kind ?? ""))
                .map((r) => r.end),
            ].filter((e) => e && !ENGINE.has(e)),
          ),
        ];
        const combos = [];
        const ends0 = endsOf(plan.spawns[0].process);
        for (const e of ends0) combos.push(plan.spawns.map(() => e));
        if (plan.spawns.length > 1)
          for (let i = 0; i < plan.spawns.length && combos.length < 12; i++)
            for (const e of endsOf(plan.spawns[i].process).slice(1))
              combos.push(plan.spawns.map((c, j) => (j === i ? e : endsOf(c.process)[0])));
        const failedEnds = new Set();
        let childErr;
        for (const combo of combos) {
          if (combo.some((e, j) => failedEnds.has(`${j}|${e}`))) continue;
          // the children walked first (their shared writes are what a join may read), on a copy kept only if it joins
          const shared = structuredClone(data.shared);
          const mark = { a: answers.length, r: structuredClone(rows) };
          const children = [];
          let bad = false;
          for (const [j, c] of plan.spawns.entries()) {
            try {
              const walked = walkProcess(
                c.process,
                combo[j],
                paramsOf(c.process, c.parameters),
                shared,
                depth + 1,
              );
              const end = walked.route.end ?? combo[j];
              children.push({
                key: c.key,
                status: "done",
                end,
                process: c.process,
                parameters: c.parameters,
                outcome: { event: end },
              });
            } catch (err) {
              if (!(err instanceof SmokeError)) throw err;
              childErr ??= err;
              failedEnds.add(`${j}|${combo[j]}`);
              bad = true;
              break;
            }
          }
          if (bad) {
            answers.length = mark.a;
            for (const p of Object.keys(rows)) delete rows[p];
            Object.assign(rows, mark.r);
            continue;
          }
          hit = evaluateTable(table, { ...base, children, shared });
          if (!wants(hit)) {
            answers.length = mark.a;
            for (const p of Object.keys(rows)) delete rows[p];
            Object.assign(rows, mark.r);
            continue;
          }
          Object.assign(data.shared, shared);
          after(hit);
          found++;
          yield {};
          return;
        }
        if (!found)
          throw new SmokeError(
            `${proc}/${key}: no child end makes its join take ${ev}${childErr ? ` (a child: ${childErr.message})` : ""}`,
          );
      } else if (agent) {
        const outSpec = s.outputs?.variables ?? [];
        const schema = {
          type: "object",
          properties: Object.fromEntries(outSpec.map((v) => [v.name, v.schema ?? {}])),
          required: outSpec.filter((v) => v.required !== false).map((v) => v.name),
        };
        const rule = (s.table ?? []).find((r) => r.event === ev);
        const claim =
          /outputs\.event\s*==\s*"([^"]+)"/.exec(String(rule?.when ?? ""))?.[1] ??
          (SEND_BACK.has(ev) ? undefined : ev);
        const files = Object.fromEntries(
          (s.outputs?.files ?? [])
            .filter((f) => f.required !== false)
            .map((f) => [
              f.path.replace(/^\/+/, ""),
              fileContent(text, f.path.replace(/^\/+/, "")),
            ]),
        );
        for (const m of text.matchAll(/files\["([^"]+)"\]/g))
          if (!(m[1] in data.files)) files[m[1]] ??= fileContent(text, m[1]);
        const hintFor = (k) =>
          k === "event" ? (claim ? [claim] : []) : hintsOf(text, `outputs.${k}`);
        // the library's stand-in rows for the state, in file order, filled as the player fills them from the inputs
        // the route leaves (a row's {{inputs.questions.0}} is this run's first question), its files with them
        const scope = {
          inputs: { ...data.vars },
          reason: state.reason,
          visit: visits[key],
          ask: [],
        };
        const samples = [];
        // then processes/cases.json's rows for the leaf (their outputs, after the stand-in rows)
        for (const r of [...(standins[proc]?.[key] ?? []), ...(caseOutputs[proc]?.[key] ?? [])]) {
          if (!r?.outputs || r.fail) continue;
          const o = fillTemplate(r.outputs, scope);
          if (r.files)
            Object.defineProperty(o, FILES, {
              value: Object.fromEntries(
                Object.entries(r.files).map(([p, t]) => [
                  p.replace(/^\/+/, ""),
                  String(fillTemplate(t, scope)),
                ]),
              ),
            });
          samples.push(o);
        }
        // then, only when none of those takes the event, outputs built from the rule (a cross-field check no sample
        // meets): never more options at a step some generated or sample output already solves (the search's size)
        const built = function* () {
          if (!found) yield* constructed(schema, text, data.vars, hintFor);
        };
        for (const o of objects(schema, hintFor, data.vars, samples, now, built())) {
          const own = o[FILES];
          const fs = own ? { ...files, ...own } : files;
          if (claim && "event" in schema.properties) o.event = claim;
          // an agent whose outputs are all optional and that returns none and writes nothing fails the call (the
          // engine, #317): no such output stands for a send-back (B2/s7: gen-checkFailed ended failed)
          if (
            !Object.keys(o).length &&
            !Object.keys(fs).length &&
            !schema.required.length &&
            !(s.outputs?.files ?? []).some((f) => f.required !== false)
          )
            continue;
          const out = evaluateTable(table, {
            ...base,
            vars: { ...data.vars, ...o },
            files: { ...data.files, ...fs },
          });
          if (!wants(out)) continue;
          (rows[proc] ??= {})[key] ??= [];
          rows[proc][key].push({
            attempt: visits[key],
            ...(Object.keys(fs).length ? { files: fs } : {}),
            outputs: o,
          });
          Object.assign(data.vars, o);
          Object.assign(data.files, fs);
          after(out);
          found++;
          yield {};
          reenter();
          if (found >= BRANCH) return;
        }
        if (!found)
          throw new SmokeError(
            `${proc}/${key}: no output of its agent takes ${ev} (schema-minimal, its stand-in rows, built from its rule)`,
          );
      } else if (Object.keys(s.asks ?? {}).length) {
        const ids = Object.keys(s.asks);
        // each way the event's rule allows: a decline first when it reads one, then answers when it reads the value
        // (`declined || value.decision == "reject"`: both); `force` (--paths) keeps one way for a `Leaf:event`
        const rule = (s.table ?? []).find((r) => r.event === ev);
        const ways = formWays(rule?.when).filter(
          (x) => !force[`${key}:${ev}`] || x === force[`${key}:${ev}`],
        );
        const declines = ways.includes("declined");
        const answering = ways.includes("answered");
        for (const id of ids) {
          const schema = askSchema(s.asks[id], engine);
          const tries = declines ? [{ status: "declined", value: {}, reason: "Not now." }] : [];
          // the generated answers, then the library's path answers (samples), then answers built from the event's rule
          const own = String(rule?.when ?? "");
          const tried = new Set();
          if (answering)
            for (const v of objects(
              schema,
              (k) => hintsOf(text, `forms.${id}.value.${k}`),
              data.vars,
              pathAnswers[id] ?? [],
              now,
            )) {
              tries.push({ status: "answered", value: v, reason: "" });
              tried.add(JSON.stringify(v));
            }
          // built from the event's rule, tried only when no answer above takes the event (below)
          const built = answering
            ? constructed(
                schema,
                own,
                data.vars,
                (k) => hintsOf(own, `forms.${id}.value.${k}`),
                `forms.${id}.value.`,
              )
            : [];
          const late = function* () {
            if (found) return;
            for (const v of built)
              if (!tried.has(JSON.stringify(v))) yield { status: "answered", value: v, reason: "" };
          };
          const all = function* () {
            yield* tries;
            yield* late();
          };
          for (const f of all()) {
            const out = evaluateTable(table, { ...base, forms: { [id]: f } });
            if (!wants(out)) continue;
            const a =
              f.status === "declined"
                ? { request: id, decline: f.reason }
                : { request: id, value: f.value };
            a[WAY] = `${key}:${ev}#${f.status}`;
            answers.push(a);
            after(out);
            found++;
            yield {};
            reenter();
            if (found >= BRANCH) return;
          }
        }
        if (!found)
          throw new SmokeError(`${proc}/${key}: no answer its form schema allows takes ${ev}`);
      } else {
        hit = evaluateTable(table, base);
        if (!wants(hit))
          throw new SmokeError(
            `${proc}/${key}: the simulated data takes ${hit.proposal?.event ?? "no event"}, not ${ev} (the route's earlier inputs decide it)`,
          );
        after(hit);
        yield {};
      }
    }
  }
  /** Steps `pairs` (`Stack/Leaf:event`) over `data`, each with the smallest input that takes its event; when a later
   * step finds none, an earlier step tries its next input (backtracking, at most BRANCH inputs a step, BUDGET steps). */
  const walkPairs = (proc, pairs, data, visits, depth = 0, onEntry) => {
    let budget = stepBudget;
    let deepest;
    const snap = () => ({
      d: structuredClone({ vars: data.vars, files: data.files, shared: data.shared }),
      v: { ...visits },
      a: answers.length,
      r: structuredClone(rows),
    });
    const restore = (x) => {
      for (const k of ["vars", "files", "shared"]) {
        for (const p of Object.keys(data[k])) delete data[k][p];
        Object.assign(data[k], structuredClone(x.d[k]));
      }
      for (const p of Object.keys(visits)) delete visits[p];
      Object.assign(visits, x.v);
      answers.length = x.a;
      for (const p of Object.keys(rows)) delete rows[p];
      Object.assign(rows, structuredClone(x.r));
    };
    const go = (i) => {
      if (i >= pairs.length) return true;
      if (budget-- <= 0) {
        const err = new SmokeError(
          `${proc}: no inputs found within ${stepBudget} steps (${deepest?.message ?? "the search ran out"})`,
        );
        err.at = deepest?.i ?? i;
        throw err;
      }
      const at = snap();
      try {
        for (const o of stepOptions(proc, pairs[i], data, visits, depth, onEntry)) {
          if (o.stop || go(i + 1)) return true;
          restore(at);
        }
      } catch (e) {
        if (!(e instanceof SmokeError)) throw e;
        if (!deepest || i >= deepest.i) deepest = { i, message: e.message };
        restore(at);
        return false;
      }
      return false;
    };
    if (!go(0)) {
      // `at`: the index of the deepest step no input took (--paths repairs the route before it, repairRoutes)
      const err = new SmokeError(deepest?.message ?? `${proc}: no inputs take the route`);
      err.at = deepest?.i ?? 0;
      throw err;
    }
  };
  /** The data a process holds on entering a state: the parent's witness to its spawning state first (the spawn's
   * parameters), then its own witness. `witnessOf(proc)` gives { pairs, spawner: { parent, key, pairs } }. */
  const dataAt = (proc, pairs, witnessOf, depth = 0) => {
    let params = paramsOf(proc);
    const up = witnessOf(proc);
    if (!up?.spawner) {
      // a root: its start parameters free, the first variant that takes the witness route
      let last;
      for (const v of paramVariants(proc)) {
        const data = { vars: { ...v }, files: {}, shared: {} };
        try {
          walkPairs(proc, pairs, data, {});
          return data;
        } catch (e) {
          if (!(e instanceof SmokeError)) throw e;
          last ??= e;
          if (!paramsMatter(e.message)) break;
        }
      }
      throw last;
    }
    const shared = {};
    if (up?.spawner && depth < 3) {
      const parent = up.spawner.parent;
      const pd = dataAt(parent, up.spawner.pairs, witnessOf, depth + 1);
      let spawnParams;
      walkPairs(parent, [`${up.spawner.key}:__entry`], pd, {}, 0, (key, plan) => {
        spawnParams = plan.spawns.find((x) => x.process === proc)?.parameters;
        return "stop";
      });
      if (spawnParams) params = paramsOf(proc, spawnParams);
      Object.assign(shared, pd.shared);
    }
    const data = { vars: { ...params }, files: {}, shared };
    walkPairs(proc, pairs, data, {});
    return data;
  };
  /** Whether some input the schemas allow makes `key` take `ev`, with the data a witness route leaves. */
  const produce = (proc, pairs, key, ev, witnessOf, maxWork = Number.POSITIVE_INFINITY) => {
    // a root's parameters are free: the witness route and the step together, under each variant
    const variants = witnessOf(proc)?.spawner ? [undefined] : paramVariants(proc);
    let first;
    spent = 0;
    workLimit = maxWork;
    const spentReason = `the search for its data stopped after ${maxWork} steps`;
    for (const v of variants) {
      try {
        const before = answers.length;
        if (v === undefined)
          walkPairs(proc, [`${key}:${ev}`], dataAt(proc, pairs, witnessOf), {}, 0);
        // the witness route and the step in one search: an earlier step's input may be what the step needs
        else
          walkPairs(
            proc,
            [...pairs, `${key}:${ev}`],
            { vars: { ...v }, files: {}, shared: {} },
            {},
            0,
          );
        answers.length = before;
        workLimit = Number.POSITIVE_INFINITY;
        return { ok: true };
      } catch (e) {
        if (e instanceof WorkSpent) {
          first = { ok: false, reason: spentReason };
          break;
        }
        if (!(e instanceof SmokeError)) throw e;
        // the defaults' reason, unless a variant got past it (another reason): then that variant's
        if (!first) first = { ok: false, reason: e.message, base: e.message };
        else if (e.message !== first.base) first.reason = e.message;
        if (!paramsMatter(e.message)) break;
      }
    }
    workLimit = Number.POSITIVE_INFINITY;
    return { ok: false, reason: first.reason };
  };
  /** Walks `pairs` from `params` and hands `sink(key, data)` the data at the entry of every leaf the search enters:
   * each entry is a feasible prefix (inputs exist that take every step before it), whether or not the whole route
   * walks. Returns whether it did. */
  const entriesOn = (proc, pairs, params, sink) => {
    const data = { vars: { ...params }, files: {}, shared: {} };
    const before = answers.length;
    try {
      walkPairs(proc, pairs, data, {}, 0, (key, plan, d) => {
        sink(key, d);
      });
      return true;
    } catch (e) {
      if (!(e instanceof SmokeError)) throw e;
      return false;
    } finally {
      answers.length = before;
      for (const p of Object.keys(rows)) delete rows[p];
    }
  };
  /** Forward over the configuration graph `g` from `params`, with data: each edge taken with the first input (up to
   * `options` inputs) that takes its event, each configuration expanded for at most `perNode` distinct sets of
   * variables, `maxSteps` steps in all; `sink(key, data)` gets the data at each leaf entry (each a feasible prefix).
   * Breadth first and in the graph's edge order, so the same library gives the same entries. */
  const explore = (
    proc,
    g,
    params,
    sink,
    { perNode = 3, options = 2, maxSteps = 600, maxWork = Number.POSITIVE_INFINITY } = {},
  ) => {
    const q = [{ node: g.init, data: { vars: { ...params }, files: {}, shared: {} }, visits: {} }];
    const expanded = new Map();
    const seenSig = new Set();
    let steps = 0;
    const before = answers.length;
    spent = 0;
    workLimit = maxWork;
    while (q.length && steps < maxSteps && spent < maxWork) {
      const { node, data, visits } = q.shift();
      if (node.startsWith("END:")) continue;
      const sig = `${node}|${Object.keys(data.vars).sort().join(",")}|${Object.keys(data.files).sort().join(",")}`;
      if (seenSig.has(sig) || (expanded.get(node) ?? 0) >= perNode) continue;
      seenSig.add(sig);
      expanded.set(node, (expanded.get(node) ?? 0) + 1);
      let told = false;
      for (const e of g.edges.get(node) ?? []) {
        if (steps >= maxSteps || spent >= maxWork) break;
        steps++;
        const d = structuredClone({ vars: data.vars, files: data.files, shared: data.shared });
        const v = { ...visits };
        let n = 0;
        try {
          for (const o of stepOptions(proc, e.pair, d, v, 0, (key, plan, at) => {
            if (!told) {
              told = true;
              sink(key, at);
            }
          })) {
            if (o.stop) break;
            q.push({ node: e.to, data: structuredClone(d), visits: { ...v } });
            if (++n >= options) break;
          }
        } catch (err) {
          if (!(err instanceof SmokeError) && !(err instanceof WorkSpent)) throw err;
        }
      }
    }
    if (process.env.CASES_DEBUG)
      console.error(`explore ${proc}: ${steps} steps, ${spent} with the children's`);
    workLimit = Number.POSITIVE_INFINITY;
    answers.length = before;
    for (const p of Object.keys(rows)) delete rows[p];
    return steps;
  };
  return {
    walkProcess,
    walkRoute,
    routeTo,
    mainEnd,
    paramsOf,
    paramVariants,
    paramsGiven,
    paramsMatter,
    answers,
    rows,
    produce,
    entriesOn,
    explore,
  };
}

/** The start parameters the library itself gives a process, in file order: fixtures/smoke-params.json's `params`
 * (a root's), processes/cases.json's `_params.<process>`, then (`hand`) each hand path's `params` (generated paths are
 * no samples) and, given `lib` (the loaded library), the parameters cases.json's rows set in their `vars`.
 * Each: { params, from, sample?, expect?, route? } (`route`: the hand path's `Leaf:event` steps, when it gives them;
 * `sample`: a hand path's or a case row's, tried after the bases). */
const hasLeaf = (chart, key) =>
  !!chart && (chart.key === key || (chart.states ?? []).some((c) => hasLeaf(c, key)));
export function libraryParams(work, proc, { root = true, hand = true, lib } = {}) {
  const out = [];
  const seen = new Set();
  const add = (params, from, extra = {}) => {
    if (!params || typeof params !== "object" || !Object.keys(params).length) return;
    const k = JSON.stringify(params);
    if (seen.has(k)) return;
    seen.add(k);
    out.push({ params, from, ...extra });
  };
  const read = (f) => {
    try {
      return JSON.parse(readFileSync(f, "utf8"));
    } catch {
      return undefined;
    }
  };
  if (!work) return out;
  const sp = join(work, "fixtures", "smoke-params.json");
  if (root && existsSync(sp)) {
    const j = read(sp);
    if (j && (!j.process || j.process === proc))
      add(j.params ?? (j.expect || j.process ? undefined : j), "fixtures/smoke-params.json", {
        expect: j.expect,
      });
  }
  const cf = join(work, "processes", "cases.json");
  const cases = existsSync(cf) ? read(cf) : undefined;
  add(cases?._params?.[proc], "processes/cases.json _params");
  if (!hand) return out;
  const pdir = join(work, "paths");
  const { generated } = pathKinds(pdir);
  if (existsSync(pdir))
    for (const f of readdirSync(pdir)
      .filter(
        (x) => x.endsWith(".json") && !generated.has(x.slice(0, -5)) && !x.endsWith(".params.json"),
      )
      .sort()) {
      const p = read(join(pdir, f));
      if (p?.process === proc)
        add(p.params, `paths/${f}`, {
          sample: true,
          expect: p.expect,
          route: Array.isArray(p.route) ? p.route : undefined,
        });
    }
  // then processes/cases.json's rows: the vars a row sets that name the process's start parameters, a sample whose
  // route is the row's leaf and event (keyed "<Leaf>", or "<Process>/<Leaf>" for this process only)
  const names = new Set(Object.keys(lib?.[proc]?.manifest.parameters?.properties ?? {}));
  if (cases && typeof cases === "object" && names.size)
    for (const [k, rows] of Object.entries(cases)) {
      if (k === "_params" || !Array.isArray(rows)) continue;
      if (k.includes("/") && k.split("/")[0] !== proc) continue;
      const leaf = k.split("/").at(-1);
      if (lib && !hasLeaf(lib[proc]?.chart, leaf)) continue;
      for (const r of rows) {
        const params = Object.fromEntries(
          Object.entries(r?.vars ?? {}).filter(([n]) => names.has(n)),
        );
        add(params, `processes/cases.json ${k} "${r?.name ?? ""}"`, {
          sample: true,
          route: typeof r?.expect === "string" ? [`${leaf}:${r.expect}`] : [leaf],
        });
      }
    }
  return out;
}

/** Builds the smoke path of the library's root and runs it once. */
export { SmokeError, Walker };

export function smoke(work, loaded, engine, routes, { run = true } = {}) {
  const spawned = new Set();
  for (const p of Object.values(loaded.lib)) {
    const walk = (s) => {
      if (s.spawn?.process) spawned.add(s.spawn.process);
      for (const x of s.spawns ?? []) spawned.add(typeof x === "string" ? x : x?.process);
      for (const c of s.states ?? []) walk(c);
    };
    walk(p.chart);
  }
  const root = Object.keys(loaded.lib).find((n) => !spawned.has(n)) ?? Object.keys(loaded.lib)[0];
  const w = Walker(loaded, engine, routes, work);
  const end = w.mainEnd(root);
  if (!end) return { status: "NOT GENERATED", reason: `${root} has no reachable end` };
  // the start parameters: the paths' own, when one gives them (fixtures), else defaults and schema-minimal values
  let given = {};
  const pdir = join(work, "paths");
  if (existsSync(pdir))
    for (const f of readdirSync(pdir)
      .filter((f) => f.endsWith(".json") && !pathKinds(pdir).generated.has(f.slice(0, -5)))
      .sort()) {
      try {
        const p = JSON.parse(readFileSync(join(pdir, f)));
        if (p.process === root && p.params && Object.keys(p.params).length) {
          given = p.params;
          break;
        }
      } catch {}
    }
  let walked;
  let first;
  for (const v of w.paramVariants(root, given)) {
    try {
      walked = w.walkProcess(root, end, v, {});
      given = w.paramsGiven(root, v, given);
      break;
    } catch (e) {
      if (!(e instanceof SmokeError)) throw e;
      first ??= e;
      if (!w.paramsMatter(e.message)) break;
    }
  }
  if (!walked) return { status: "NOT GENERATED", reason: first.message, end, root };
  const pathFile = {
    process: root,
    expect: end,
    ...(Object.keys(given).length ? { params: given } : {}),
    route: walked.route.route.map(
      (p) =>
        `${p.slice(0, p.lastIndexOf(":")).split("/").at(-1)}:${p.slice(p.lastIndexOf(":") + 1)}`,
    ),
    answers: w.answers,
  };
  const out = { status: "GENERATED", root, end, path: pathFile, rows: w.rows };
  mkdirSync(join(work, "logs", "check"), { recursive: true });
  writeFileSync(
    join(work, "logs", "check", "smoke.path.json"),
    `${JSON.stringify(pathFile, null, 1)}\n`,
  );
  if (!run) return out;
  // a copy of the work folder: the generated rows replace its stand-ins there, never in the work folder itself
  const copy = join(work, ".home", "_smoke");
  rmSync(copy, { recursive: true, force: true });
  mkdirSync(copy, { recursive: true });
  for (const d of ["processes", "fixtures"])
    if (existsSync(join(work, d))) cpSync(join(work, d), join(copy, d), { recursive: true });
  mkdirSync(join(copy, "paths"), { recursive: true });
  writeFileSync(join(copy, "paths", "smoke.json"), `${JSON.stringify(pathFile, null, 1)}\n`);
  for (const [proc, byState] of Object.entries(w.rows)) {
    const dir = join(copy, "processes", proc);
    mkdirSync(join(dir, "scripted"), { recursive: true });
    mkdirSync(join(dir, "lib"), { recursive: true });
    // the last row of each state also plays without its attempt (a visit the route did not foresee)
    for (const rs of Object.values(byState)) rs.push({ ...rs.at(-1), attempt: undefined });
    writeFileSync(join(dir, "scripted", "standins.json"), `${JSON.stringify(byState, null, 1)}\n`);
    writeFileSync(join(dir, "scripted", "standins.gen.json"), "{}\n");
    cpSync(join(here, "standins.ts"), join(dir, "lib", "standins.ts"));
    for (const f of readdirSync(join(dir, "scripted")))
      if (f.endsWith(".ts")) rmSync(join(dir, "scripted", f));
    writeFileSync(
      join(dir, "scripted", "index.ts"),
      `// Generated by the static check's smoke run (smoke.mjs).\nimport { play } from "../lib/standins.ts";\n${Object.keys(
        byState,
      )
        .map((k) => `export const ${k} = play(${JSON.stringify(k)});`)
        .join("\n")}\n`,
    );
  }
  const t = performance.now();
  const r = spawnSync("bash", [join(here, "check.sh"), copy, "smoke"], {
    encoding: "utf8",
    env: { ...process.env, CHECK_LAYERS: "0", CHECK_LIMIT: process.env.CHECK_LIMIT ?? "120" },
  });
  const line =
    (r.stdout ?? "").split("\n").find((l) => /^(PASS|FAIL|NOT ENDED|REFUSED) /.test(l)) ??
    (r.stdout ?? "").split("\n").filter(Boolean).slice(-3).join(" / ");
  return {
    ...out,
    status: /^PASS /.test(line) ? "PASS" : "FAIL",
    line: line.trim(),
    ms: Math.round(performance.now() - t),
    copy,
  };
}

// --paths (static.mjs --paths, check.sh --static --paths): one generated path per reachable end of the root, per
// decision branch no other generated path takes, and per loop through a person taken once. No agent writes them.
// Each is solved as the smoke path is (forms from their schemas, stand-in rows from the output schemas and the claim,
// children walked to an accepted end, with backtracking) and written to paths/gen-<end>[-<n>].json; the rows go into
// scripted/standins.gen.json gated to the paths that need them (`"when": { "path": { "matches": "^(gen-…)$" } }`),
// played ahead of the hand rows (scripted/standins.json), into which nothing generated is ever written. Each file is
// marked (`"generated": true`, `"hash"`: its content's sha256); a later run replaces only a gen-* file still marked and
// unchanged. One without the mark, or edited since, is a hand path a session took over: kept, its name left alone (new
// paths take the next free gen-<end>-<n>), its earlier generated rows kept gated to it. Start parameters also take the
// `vars` of cases.json's rows that name parameters, as samples beside the hand paths'. The same library gives the same
// files: the clock is a fixed instant, and earlier generated paths and rows are no samples.
const PATH_BUDGET = 1500; // steps of one candidate's search (the smoke run's 4000, over up to 24 candidates, took tens of seconds)
const FIXED_NOW = 4102444800000; // 2100-01-01: no timer counted from it fires during a run
const ENGINE_ENDS = new Set([...ENGINE, "checkFailed"]);

/** The library's root (no other process spawns it) and the start parameters its hand paths give. */
function rootAndParams(work, loaded) {
  const spawned = new Set();
  for (const p of Object.values(loaded.lib)) {
    const walk = (s) => {
      if (s.spawn?.process) spawned.add(s.spawn.process);
      for (const x of s.spawns ?? []) spawned.add(typeof x === "string" ? x : x?.process);
      for (const c of s.states ?? []) walk(c);
    };
    walk(p.chart);
  }
  const root = Object.keys(loaded.lib).find((n) => !spawned.has(n)) ?? Object.keys(loaded.lib)[0];
  let given = {};
  const pdir = join(work, "paths");
  if (existsSync(pdir))
    for (const f of readdirSync(pdir)
      .filter((f) => f.endsWith(".json") && !pathKinds(pdir).generated.has(f.slice(0, -5)))
      .sort()) {
      try {
        const p = JSON.parse(readFileSync(join(pdir, f), "utf8"));
        if (p.process === root && p.params && Object.keys(p.params).length) {
          given = p.params;
          break;
        }
      } catch {}
    }
  return { root, given };
}

const leafPairOf = (pair) =>
  `${pair.slice(0, pair.lastIndexOf(":")).split("/").at(-1)}:${pair.slice(pair.lastIndexOf(":") + 1)}`;
const safeName = (s) => String(s).replace(/[^A-Za-z0-9_-]+/g, "_");

/** Shortest route over `g` from `from` to a node `accept` takes, over edges `allowed` takes. */
function shortest(g, from, accept, allowed) {
  const prev = new Map([[from, null]]);
  const q = [from];
  while (q.length) {
    const k = q.shift();
    if (accept(k)) {
      const r = [];
      for (let x = k; prev.get(x); x = prev.get(x).from) r.unshift(prev.get(x).edge);
      return r;
    }
    for (const e of g.edges.get(k) ?? []) {
      if (!allowed(e) || prev.has(e.to)) continue;
      prev.set(e.to, { from: k, edge: e });
      q.push(e.to);
    }
  }
  return undefined;
}

/** The routes to try when a step of `pairs` (`Stack/Leaf:event`, from the start of `g`) finds no input: for the
 * refused step's state and each state before it, nearest first, every other event into that state (the graph's edge
 * order), reached by the shortest way to its source (over `allowed` edges), then the rest of the route from there.
 * A route the data refuses at a decision is often taken by another way into the same state (v1.3, B2/s3 and s7: a
 * `nothingCollected` start left NextLayer nothing to hold back). */
export function repairRoutes(g, pairs, at, allowed = () => true) {
  const nodes = [g.init];
  for (const p of pairs) {
    const e = (g.edges.get(nodes.at(-1)) ?? []).find((x) => x.pair === p);
    if (!e) return [];
    nodes.push(e.to);
  }
  const into = new Map();
  for (const [from, es] of g.edges)
    for (const e of es) (into.get(e.to) ?? into.set(e.to, []).get(e.to)).push({ ...e, from });
  const out = [];
  const seen = new Set([pairs.join(" ")]);
  for (let i = Math.min(at, pairs.length - 1); i >= 1; i--) {
    for (const e of into.get(nodes[i]) ?? []) {
      if (e.pair === pairs[i - 1] || !allowed(e) || e.from === nodes[i]) continue;
      const pre = e.from === g.init ? [] : shortest(g, g.init, (x) => x === e.from, allowed);
      if (!pre) continue;
      const c = [...pre.map((x) => x.pair), e.pair, ...pairs.slice(i)];
      const sig = c.join(" ");
      if (seen.has(sig)) continue;
      seen.add(sig);
      out.push(c);
    }
  }
  return out;
}

export function generatePaths(work, loaded, engine, routes, w, { run = true } = {}) {
  const { root } = rootAndParams(work, loaded);
  const chart = loaded.lib[root].chart;
  const g = w.graphs[root].g;
  const ends = Object.keys(w.processes[root].ends).filter((e) => !ENGINE_ENDS.has(e));
  // the leaves: their timers (no scripted path waits on a clock), their forms, their decision events (a table's)
  const timers = new Set();
  const formLeaf = new Set();
  const decisions = []; // `Leaf:event`, in chart order
  const walk = (s) => {
    for (const v of [...Object.values(s.after ?? {}), ...Object.values(s.at ?? {})])
      timers.add(`${s.key}:${v}`);
    if (!s.states?.length) {
      if (Object.keys(s.asks ?? {}).length) formLeaf.add(s.key);
      const evs = [...new Set((s.table ?? []).map((r) => r.event))];
      if (evs.length > 1)
        for (const e of evs) if (!ENGINE_ENDS.has(e)) decisions.push(`${s.key}:${e}`);
    }
    for (const c of s.states ?? []) walk(c);
  };
  walk(chart);
  const edgePairs = new Set([...g.edges.values()].flat().map((e) => leafPairOf(e.pair)));
  const branches = decisions.filter((d) => edgePairs.has(d));
  const scriptable = (e) =>
    !timers.has(leafPairOf(e.pair)) &&
    !ENGINE_ENDS.has(e.ev) &&
    !(e.to.startsWith("END:") && ENGINE_ENDS.has(e.to.slice(4)));
  const noSendBack = (e) => scriptable(e) && !SEND_BACK.has(e.ev);
  const happy = ends.filter((e) => !UNHAPPY.test(e));
  const toEndFrom = (k, ok) => {
    if (k.startsWith("END:")) return [];
    for (const set of [happy, ends]) {
      const r = shortest(g, k, (x) => x.startsWith("END:") && set.includes(x.slice(4)), ok);
      if (r) return r;
    }
    return undefined;
  };
  // the targets, in order: each end's route (the smoke run's choice), each loop through a person, each branch left
  const targets = [];
  const probe = Walker(loaded, engine, routes, work, { now: FIXED_NOW });
  for (const end of ends) {
    // the smoke run's choice first, then every other layer-1 route to the end, shortest first (timers and engine
    // failures left out): one the data refuses is not the only way there
    const r = probe.routeTo(root, end);
    const others = (routes.processes[root]?.routes ?? [])
      .filter(
        (x) =>
          x.end === end &&
          x !== r &&
          !/^failure/.test(x.kind ?? "") &&
          !x.route.some((p) => timers.has(leafPairOf(p))),
      )
      .sort((a, b) => a.route.length - b.route.length);
    targets.push({
      what: `end ${end}`,
      candidates: [...(r ? [r.route] : []), ...others.map((x) => x.route)],
    });
  }
  const loops = [];
  const nodesAt = (stackKey) => [...g.nodes.keys()].filter((k) => k.split("#")[0] === stackKey);
  for (const cyc of routes.processes[root]?.cycles ?? []) {
    if (!cyc.some((p) => formLeaf.has(leafPairOf(p).split(":")[0]))) continue;
    loops.push(cyc);
  }
  // a person's send-back to the same leaf (a rounds re-ask): the round's edge, then the leaf's acceptance
  for (const [k, es] of g.edges)
    for (const e of es)
      if (
        SEND_BACK.has(e.ev) &&
        e.to.split("#")[0] === k.split("#")[0] &&
        k.endsWith("#0") &&
        formLeaf.has(leafPairOf(e.pair).split(":")[0])
      )
        loops.push([e.pair]);
  for (const cyc of loops) {
    // each rotation of the loop, entered without its first step and left by another way: the loop taken once
    const cands = [];
    for (let i = 0; i < cyc.length; i++) {
      const rot = [...cyc.slice(i), ...cyc.slice(0, i)];
      const stack = rot[0].slice(0, rot[0].lastIndexOf(":"));
      for (const k of nodesAt(stack).filter((x) => x.endsWith("#0")))
        for (const ok of [noSendBack, scriptable]) {
          const pre = shortest(
            g,
            g.init,
            (x) => x === k,
            (e) => ok(e) && e.pair !== rot[0],
          );
          if (!pre) continue;
          let at = k;
          const loop = [];
          for (const p of rot) {
            const e = (g.edges.get(at) ?? []).find((x) => x.pair === p);
            if (!e) break;
            loop.push(e);
            at = e.to;
          }
          if (loop.length !== rot.length) continue;
          const suf =
            toEndFrom(at, (e) => noSendBack(e) && e.pair !== rot[0]) ??
            toEndFrom(at, (e) => scriptable(e) && e.pair !== rot[0]);
          if (suf) cands.push([...pre, ...loop, ...suf].map((e) => e.pair));
        }
    }
    // an accepted end first (the send-back, then acceptance), then the fewest repeats of a loop step, then the shortest
    const endOf = (c) =>
      [...g.edges.values()]
        .flat()
        .find((e) => e.pair === c.at(-1) && e.to.startsWith("END:"))
        ?.to.slice(4);
    const key = (c) => [
      happy.includes(endOf(c)) ? 0 : 1,
      Math.max(...cyc.map((p) => c.filter((x) => x === p).length)),
      c.length,
    ];
    cands.sort((x, y) => {
      const [a, b] = [key(x), key(y)];
      return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
    });
    targets.push({ what: `loop ${cyc.map(leafPairOf).join(" ")}`, candidates: cands, loop: true });
  }
  // a form leaf's branch its rule takes both by a decline and by an answer (`declined || value.decision == "reject"`)
  // is two branches, one per way: covered only when each way is run
  const leafByKey = new Map();
  const index = (s) => {
    leafByKey.set(s.key, s);
    for (const c of s.states ?? []) index(c);
  };
  index(chart);
  const waysOf = (b) => {
    const [leaf, ev] = b.split(":");
    const s = leafByKey.get(leaf);
    if (!formLeaf.has(leaf)) return [];
    const ways = formWays((s?.table ?? []).find((r) => r.event === ev)?.when);
    return ways.length > 1 ? ways : [];
  };
  const branchKeys = branches.flatMap((b) => {
    const ways = waysOf(b);
    return ways.length ? ways.map((x) => `${b}#${x}`) : [b];
  });
  const branchTargets = branchKeys.map((bk) => {
    const [b, way] = bk.split("#");
    const what = way ? `branch ${b} (${way})` : `branch ${b}`;
    if (timers.has(b))
      return {
        what,
        branch: bk,
        candidates: [],
        reason: "a timer's event: no scripted path waits on the clock",
      };
    const cands = [];
    for (const [k, es] of g.edges)
      for (const e of es) {
        if (leafPairOf(e.pair) !== b || !scriptable(e)) continue;
        for (const ok of [noSendBack, scriptable]) {
          const pre = shortest(g, g.init, (x) => x === k, ok);
          const suf = pre && toEndFrom(e.to, ok);
          if (pre && suf) cands.push([...pre, e, ...suf].map((x) => x.pair));
        }
      }
    // the layer-1 routes taking it too (shortest prefix and suffix), timers and engine failures left out
    for (const r of routes.processes[root]?.routes ?? [])
      if (
        !/^failure/.test(r.kind) &&
        r.route.some((p) => leafPairOf(p) === b) &&
        !r.route.some((p) => timers.has(leafPairOf(p)))
      )
        cands.push(r.route);
    return { what, branch: bk, candidates: cands, ...(way ? { force: { [b]: way } } : {}) };
  });
  // solve each target: its candidates in order, the first that walks; a branch an earlier path took needs none
  const made = []; // { target, route, end, answers, rows }
  const notMade = [];
  const covered = new Set();
  const seen = new Set();
  // a route's edges, followed from the start by their pairs
  const edgesOf = (pairs) => {
    let at = g.init;
    const out = [];
    for (const p of pairs) {
      const e = (g.edges.get(at) ?? []).find((x) => x.pair === p);
      if (!e) return undefined;
      out.push(e);
      at = e.to;
    }
    return out;
  };
  // a candidate that fails at a leaf with a self-loop (`notSent` back to itself, which the keys-only graph cannot
  // count): the loop taken once and twice more before the leaf's first step there (a failure counter's rule)
  const withSelfLoops = (c, reason) => {
    const leaf = /^[^/]+\/([^:]+):/.exec(reason)?.[1];
    const es = leaf && edgesOf(c);
    if (!es) return [];
    const i = es.findIndex((e) => leafPairOf(e.pair).split(":")[0] === leaf);
    if (i < 0) return [];
    const from = i ? es[i - 1].to : g.init;
    const loops = (g.edges.get(from) ?? []).filter((e) => e.to === from && scriptable(e));
    return loops.flatMap((l) =>
      [1, 2].map((n) => [...c.slice(0, i), ...Array(n).fill(l.pair), ...c.slice(i)]),
    );
  };
  // the start parameters to try for a route (v1.3, B2/s3, s4, s6): the library's own start, in file order
  // (fixtures/smoke-params.json, cases.json `_params`), else the schema defaults, each with its variants
  // (paramVariants: every parameter a rule reads, optional ones left out, the ones a rule reads together combined);
  // then the hand paths' `params` as samples, the one whose route shares most with the candidate first, never a base
  // the others vary from (a hand path's `fixedPoint: "no-such-ref"` made every path a bad-ref path)
  const SAMPLES = 2;
  const bases = libraryParams(work, root, { hand: false });
  const handSamples = libraryParams(work, root, { lib: loaded.lib }).filter((x) => x.sample);
  const sharesWith = (sample, c, end) => {
    const pairs = new Set(c.map(leafPairOf));
    const leaves = new Set(c.map((p) => leafPairOf(p).split(":")[0]));
    let n = sample.expect !== undefined && sample.expect === end ? 2 : 0;
    for (const st of sample.route ?? []) {
      const x = String(st);
      if (x.startsWith("!")) n += leaves.has(x.slice(1).split(":")[0]) ? -1 : 0;
      else if (x.includes(":")) n += pairs.has(x.split("/").at(-1)) ? 2 : 0;
      else n += leaves.has(x.split("/").at(-1)) ? 1 : 0;
    }
    return n;
  };
  const startsFor = (c) => {
    const end = edgesOf(c)?.at(-1)?.to.slice(4);
    const ranked = handSamples
      .map((x, i) => ({ x, i, n: sharesWith(x, c, end) }))
      .filter((r) => r.n > 0)
      .sort((a, b) => b.n - a.n || a.i - b.i)
      .slice(0, SAMPLES)
      .map((r) => ({ params: r.x.params, vary: false }));
    return [
      ...(bases.length
        ? bases.map((b, i) => ({ params: b.params, vary: i === 0 }))
        : [{ params: {}, vary: true }]),
      ...ranked,
    ];
  };
  const solve = (t) => {
    const tried = new Set();
    let reason =
      t.reason ??
      (t.candidates.length ? undefined : "no route to it without a timer or an engine failure");
    const queue = [...t.candidates];
    const sigOf = (c) => `${c.join(" ")}${t.force ? ` ${JSON.stringify(t.force)}` : ""}`; // a forced way is a route of its own
    let n = 0;
    while (queue.length && n < 24) {
      const c = queue.shift();
      const sig = sigOf(c);
      if (tried.has(sig)) continue;
      tried.add(sig);
      n++;
      if (seen.has(sig)) return { dup: true };
      let wk;
      let params;
      let failed;
      let walked;
      let deepest;
      const starts = startsFor(c);
      attempt: for (const start of starts) {
        const vs = start.vary
          ? probe.paramVariants(root, start.params)
          : [probe.paramsOf(root, start.params)];
        for (const v of vs) {
          wk = Walker(loaded, engine, routes, work, {
            now: FIXED_NOW,
            budget: PATH_BUDGET,
            force: t.force ?? {},
          });
          try {
            walked = wk.walkRoute(root, c, v, {});
            params = wk.paramsGiven(root, v, {});
            break attempt;
          } catch (e) {
            if (!(e instanceof SmokeError)) throw e;
            failed ??= e.message;
            if (!deepest || (e.at ?? 0) > deepest.at)
              deepest = { at: e.at ?? 0, message: e.message };
            if (!wk.paramsMatter(e.message)) break;
          }
        }
      }
      if (!params) {
        reason ??= deepest?.message ?? failed;
        // the refused route repaired: a self-loop counted first (a failure counter), then the other events into the
        // refused state or one before it, nearest first (repairRoutes), queued after the candidates already listed
        // for a branch (they take it by construction), before them for an end
        queue.unshift(...withSelfLoops(c, failed).filter((x) => !tried.has(sigOf(x))));
        const fixes = repairRoutes(g, c, deepest?.at ?? 0, scriptable).filter(
          (x) =>
            !tried.has(sigOf(x)) &&
            (!t.branch || x.some((p) => leafPairOf(p) === t.branch.split("#")[0])) &&
            x.at(-1) &&
            edgesOf(x)?.at(-1)?.to.startsWith("END:"),
        );
        if (t.branch) queue.push(...fixes.slice(0, 8));
        else queue.splice(Math.min(queue.length, 2), 0, ...fixes.slice(0, 8));
        continue;
      }
      seen.add(sig);
      const lastEdge = edgesOf(c)?.at(-1);
      return {
        route: c,
        end: lastEdge?.to.startsWith("END:") ? lastEdge.to.slice(4) : undefined,
        answers: wk.answers,
        rows: wk.rows,
        params,
        visits: walked.visits,
        vars: walked.vars,
      };
    }
    return { reason: reason ?? "no candidate route solved" };
  };
  for (const t of [...targets, ...branchTargets]) {
    if (t.branch && covered.has(t.branch)) continue;
    const r = solve(t);
    if (r.dup) continue;
    if (r.reason) {
      notMade.push({ what: t.what, reason: r.reason, ...(t.branch ? { branch: t.branch } : {}) });
      continue;
    }
    const covers = [
      ...new Set([...r.route.map(leafPairOf), ...r.answers.map((a) => a[WAY]).filter(Boolean)]),
    ];
    for (const k of covers) covered.add(k);
    made.push({ what: t.what, ...r, covers });
  }
  // a branch a later path took after it failed alone is covered after all
  const left = notMade.filter((n) => !(n.branch && covered.has(n.branch)));
  // names: gen-<end> when one path ends there, else gen-<end>-<n> in generation order, past every name a hand path
  // holds (a gen-* file a session took over keeps its name: the next free gen-<end>-<n> is taken instead)
  const pdir = join(work, "paths");
  mkdirSync(pdir, { recursive: true });
  const kinds = pathKinds(pdir);
  const byEnd = {};
  for (const m of made) (byEnd[m.end] ??= []).push(m);
  for (const [end, ms] of Object.entries(byEnd)) {
    const base = `${GEN}${safeName(end)}`;
    let n = 0;
    for (const m of ms) {
      if (ms.length === 1 && !kinds.hand.has(base)) m.name = base;
      else {
        do n++;
        while (kinds.hand.has(`${base}-${n}`));
        m.name = `${base}-${n}`;
      }
    }
  }
  // only generated files as written are replaced: a hand path (no mark, or edited since) is never removed
  for (const name of kinds.generated) rmSync(join(pdir, `${name}.json`));
  // what pins a generated path to its own route (a route alone matches in order with other steps allowed between, so
  // a hand path's longer run of the same end passed it: AMBIGUOUS): the visits its walk made, and at the end the
  // variables the route's decisions read (the `vars.…` accessors of its leaves' rules), as the walk left them
  const readsOf = (route) => {
    const out = new Set();
    for (const leaf of new Set(route.map((p) => leafPairOf(p).split(":")[0])))
      for (const r of leafByKey.get(leaf)?.table ?? [])
        for (const m of String(r.when ?? "").matchAll(/\bvars((?:\.[A-Za-z_$][\w$]*)+)(\s*\()?/g)) {
          const parts = m[1].slice(1).split(".");
          if (m[2]) parts.pop(); // a method call (`vars.x.contains(`): the receiver
          if (parts.length) out.add(parts.join("."));
        }
    return [...out].sort();
  };
  const endVars = (route, vars) => {
    const out = {};
    for (const name of readsOf(route)) {
      const v = name
        .split(".")
        .reduce((o, k) => (o != null && typeof o === "object" ? o[k] : undefined), vars);
      if (v !== undefined) out[name] = clone(v);
    }
    // a name read whole and by its fields too (`vars.request`, `vars.request.amount`): the whole value says both
    for (const n of Object.keys(out))
      if (Object.keys(out).some((o) => n.startsWith(`${o}.`))) delete out[n];
    return out;
  };
  for (const m of made) {
    const visits = Object.fromEntries(
      Object.entries(m.visits ?? {}).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
    );
    const vars = endVars(m.route, m.vars ?? {});
    const file = {
      process: root,
      expect: m.end,
      ...(Object.keys(m.params).length ? { params: m.params } : {}),
      route: m.route.map(leafPairOf),
      visits,
      ...(Object.keys(vars).length ? { vars } : {}),
      answers: m.answers,
    };
    m.file = { generated: true, hash: pathHash(JSON.parse(JSON.stringify(file))), ...file };
    writeFileSync(join(pdir, `${m.name}.json`), `${JSON.stringify(m.file, null, 1)}\n`);
  }
  // stand-in rows: per process and state, each distinct row once, gated to the generated paths that play it
  const merged = {};
  for (const m of made)
    for (const [proc, byState] of Object.entries(m.rows))
      for (const [state, rs] of Object.entries(byState)) {
        const list = [...rs, { ...rs.at(-1), attempt: undefined }]; // the last row also plays on a visit the route did not foresee
        for (const r of list) {
          const row = {
            ...(r.attempt !== undefined ? { attempt: r.attempt } : {}),
            ...(r.files ? { files: r.files } : {}),
            outputs: r.outputs,
          };
          const key = JSON.stringify(row);
          const at =
            ((merged[proc] ??= {})[state] ??= new Map()).get(key) ??
            merged[proc][state].set(key, { row, paths: [] }).get(key);
          if (!at.paths.includes(m.name)) at.paths.push(m.name);
        }
      }
  // the generated rows go to scripted/standins.gen.json (lib/standins.ts plays them first, gated to their paths), never
  // into standins.json, which sessions rewrite (v1.3, B2/s7: the rows were lost); generated rows an earlier version
  // left in standins.json are moved out of it (a row gated to a path a session took over is the session's: it stays)
  const standinFiles = [];
  for (const proc of Object.keys(loaded.lib)) {
    const f = join(work, "processes", proc, "scripted", "standins.json");
    const gf = join(work, "processes", proc, "scripted", "standins.gen.json");
    let hand = {};
    if (existsSync(f))
      try {
        hand = JSON.parse(readFileSync(f, "utf8"));
      } catch {
        continue;
      }
    const out = {};
    // the rows an earlier run generated for a gen-* path a session has since taken over keep playing for it, gated to
    // those paths alone (no new path takes their names)
    let old = {};
    if (existsSync(gf))
      try {
        old = JSON.parse(readFileSync(gf, "utf8")) ?? {};
      } catch {}
    const keptOld = {};
    for (const [st, rs] of Object.entries(old))
      for (const r of Array.isArray(rs) ? rs : []) {
        const names = (gateNames(r) ?? []).filter((n) => kinds.hand.has(n));
        if (names.length)
          (keptOld[st] ??= []).push({
            ...r,
            when: { ...r.when, path: { ...r.when.path, matches: `^(${names.join("|")})$` } },
          });
      }
    for (const st of new Set([...Object.keys(merged[proc] ?? {}), ...Object.keys(keptOld)])) {
      const gen = [...(merged[proc]?.[st]?.values() ?? [])].map(({ row, paths }) => ({
        when: { path: { matches: `^(${paths.join("|")})$` } },
        ...row,
      }));
      const all = [...gen, ...(keptOld[st] ?? [])];
      // a path's rows for a visit first, then the rows playing on any visit: one path's fallback never hides another's visit
      out[st] = [
        ...all.filter((r) => r.attempt !== undefined),
        ...all.filter((r) => r.attempt === undefined),
      ];
    }
    const text = `${JSON.stringify(Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))), null, 1)}\n`;
    if (
      existsSync(gf) ? readFileSync(gf, "utf8") !== text : Object.keys(out).length || existsSync(f)
    ) {
      mkdirSync(dirname(gf), { recursive: true });
      writeFileSync(gf, text);
      standinFiles.push(gf);
    }
    // only ever a removal: nothing generated is written into standins.json
    const kept = Object.fromEntries(
      Object.entries(hand).map(([st, rs]) => [
        st,
        Array.isArray(rs) ? rs.filter((r) => !isGeneratedRow(r, kinds.hand)) : rs,
      ]),
    );
    if (JSON.stringify(kept) !== JSON.stringify(hand)) {
      writeFileSync(f, `${JSON.stringify(kept, null, 1)}\n`);
      standinFiles.push(f);
    }
  }
  const result = {
    root,
    ends,
    branches: branchKeys,
    covered: [...covered],
    made,
    notMade: left,
    standinFiles,
  };
  if (!run || !made.length) return result;
  // the run: a copy of the work folder whose agent states all play scripted/standins.json, the generated paths only
  const copy = join(work, ".home", "_paths");
  rmSync(copy, { recursive: true, force: true });
  mkdirSync(join(copy, "paths"), { recursive: true });
  for (const d of ["processes", "fixtures"])
    if (existsSync(join(work, d))) cpSync(join(work, d), join(copy, d), { recursive: true });
  for (const m of made) cpSync(join(pdir, `${m.name}.json`), join(copy, "paths", `${m.name}.json`));
  for (const [proc, p] of Object.entries(loaded.lib)) {
    if (!p.prompts.length) continue;
    const dir = join(copy, "processes", proc);
    mkdirSync(join(dir, "scripted"), { recursive: true });
    mkdirSync(join(dir, "lib"), { recursive: true });
    if (!existsSync(join(dir, "scripted", "standins.json")))
      writeFileSync(join(dir, "scripted", "standins.json"), "{}\n");
    if (!existsSync(join(dir, "scripted", "standins.gen.json")))
      writeFileSync(join(dir, "scripted", "standins.gen.json"), "{}\n");
    cpSync(join(here, "standins.ts"), join(dir, "lib", "standins.ts"));
    for (const f of readdirSync(join(dir, "scripted")))
      if (f.endsWith(".ts")) rmSync(join(dir, "scripted", f));
    writeFileSync(
      join(dir, "scripted", "index.ts"),
      `// Generated by the static check's --paths run (smoke.mjs).\nimport { play } from "../lib/standins.ts";\n${[
        ...p.prompts,
      ]
        .sort()
        .map((k) => `export const ${k} = play(${JSON.stringify(k)});`)
        .join("\n")}\n`,
    );
  }
  const t = performance.now();
  const r = spawnSync(
    "bash",
    [join(here, "check.sh"), copy, "scripted", ...made.map((m) => m.name)],
    {
      encoding: "utf8",
      env: {
        ...process.env,
        CHECK_LAYERS: "0",
        CHECK_LIMIT: "30",
        CHECK_JOBS: "2",
        CHECK_FROM_STAGE: "",
      },
    },
  );
  const lines = (r.stdout ?? "").split("\n");
  for (const m of made) {
    const l = lines.find((x) => new RegExp(`^(PASS|FAIL|NOT ENDED|REFUSED) +${m.name} `).test(x));
    m.status = l && /^PASS /.test(l) ? "PASS" : "FAIL";
    m.line = l?.trim() ?? (lines.filter(Boolean).slice(-2).join(" / ") || "no result line");
  }
  return { ...result, ms: Math.round(performance.now() - t), copy };
}
