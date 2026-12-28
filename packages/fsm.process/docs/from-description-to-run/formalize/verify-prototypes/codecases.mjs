// Layer 2 for code-style triggers: call each exported trigger with fake inputs (the engine's evaluateTrigger, no run).
//   node --experimental-transform-types --no-warnings codecases.mjs <work folder>
// Cases come from the leaf's asks (status × enum values × "", "  ", "x" per string field, required fields never
// absent, minLength honoured as the engine's schema check would) and, for watched variables, the numbers the
// chart's parameters give (default ±1). Checks: determinism (twice), completeness against the chart's events,
// a closed form the trigger leaves undefined (a stall: code triggers get no engine re-ask), and impure source.
import fs from "node:fs";
import path from "node:path";

const SRC = "/home/user/statewalker-fsm/packages/fsm.process/src/definitions/index.ts";
const { evaluateTrigger } = await import(SRC);
const work = path.resolve(process.argv[2]);
const proc = fs.readdirSync(path.join(work, "processes"))[0];
const dir = path.join(work, "processes", proc);
const chart = JSON.parse(fs.readFileSync(path.join(dir, "process.fsm.json"), "utf8"));
const manifest = JSON.parse(fs.readFileSync(path.join(dir, "process.json"), "utf8"));
const tmp = path.join(path.dirname(new URL(import.meta.url).pathname), ".codecases");
fs.mkdirSync(tmp, { recursive: true });
const IMPURE = /Date\.now|new Date\(|Math\.random|performance\.now|crypto\.|readdir|fetch\(/;

const out = [];
for (const f of fs.readdirSync(path.join(dir, "triggers"))) {
  const src = fs.readFileSync(path.join(dir, "triggers", f), "utf8");
  const local = path.join(tmp, f);
  fs.writeFileSync(
    local,
    src.replace(/from\s+"@statewalker\/fsm\.process\/triggers"/, `from "${SRC}"`),
  );
  const mod = await import(local);
  for (const [name, decl] of Object.entries(mod)) {
    const leaf = chart.states.find((s) => s.key === name);
    const events = chart.transitions.filter((t) => t[0] === name).map((t) => t[1]);
    const watch = decl.watch ?? [];
    const cases = [];
    const formIds = watch.filter((w) => w.startsWith("form:")).map((w) => w.slice(5));
    for (const id of formIds) {
      const sch = leaf?.asks?.[id]?.schema ?? { properties: {} };
      const fields = Object.entries(sch.properties ?? {});
      const valuesOf = ([k, p]) => {
        const req = (sch.required ?? []).includes(k);
        let vs = p.enum
          ? [...p.enum]
          : p.type === "number"
            ? [0, 999, 1001]
            : p.type === "boolean"
              ? [true, false]
              : ["x", "  ", ""];
        if (p.minLength) vs = vs.filter((v) => typeof v !== "string" || v.length >= p.minLength); // refused by the schema check
        return req ? vs : [...vs, undefined];
      };
      const combos = fields.reduce(
        (acc, fld) =>
          acc.flatMap((a) =>
            valuesOf(fld).map((v) => ({ ...a, ...(v === undefined ? {} : { [fld[0]]: v }) })),
          ),
        [{}],
      );
      cases.push({ values: {}, label: "none" });
      for (const st of ["open", "declined", "expired"])
        cases.push({ values: { [`form:${id}`]: { status: st } }, label: st });
      for (const v of combos)
        cases.push({
          values: { [`form:${id}`]: { status: "answered", answer: { value: v } } },
          label: `answered ${JSON.stringify(v)}`,
          closed: true,
        });
    }
    const varWatch = watch.filter((w) => w.startsWith("var:"));
    if (varWatch.length && !formIds.length) {
      const nums = Object.values(manifest.parameters?.properties ?? {})
        .map((p) => p.default)
        .filter((x) => typeof x === "number");
      const pts = [...new Set(nums.flatMap((n) => [n - 1, n, n + 1]))];
      const grid = varWatch.reduce(
        (acc, w) =>
          acc.flatMap((a) =>
            [...pts, undefined].map((v) => ({ ...a, ...(v === undefined ? {} : { [w]: v }) })),
          ),
        [{}],
      );
      for (const g of grid)
        cases.push({
          values: g,
          label: JSON.stringify(g),
          closed: Object.keys(g).length === varWatch.length,
        });
    }
    const produced = {};
    let nondet = 0,
      stall = 0,
      threw = 0;
    const stallEx = [];
    for (const c of cases) {
      const input = { now: 0, state: { visit: 1 }, values: c.values, lists: {} };
      let a, b;
      try {
        a = evaluateTrigger(decl, input);
        b = evaluateTrigger(decl, structuredClone(input));
      } catch (e) {
        threw++;
        continue;
      }
      if (JSON.stringify(a) !== JSON.stringify(b)) nondet++;
      const ev = a.proposal?.event ?? "WAIT";
      produced[ev] = (produced[ev] ?? 0) + 1;
      if (ev === "WAIT" && c.closed) {
        stall++;
        if (stallEx.length < 2) stallEx.push(c.label);
      }
      if (ev !== "WAIT" && !events.includes(ev)) produced[`${ev} (NOT IN CHART)`] = 1;
    }
    out.push({
      trigger: `${proc}/${name}`,
      cases: cases.length,
      produced,
      missing: events.filter((e) => !produced[e]),
      stall,
      stallEx,
      nondet,
      threw,
      impureSource: IMPURE.test(src),
      clock: watch.includes("clock"),
    });
  }
}
for (const o of out) console.log(JSON.stringify(o));
