// node run.mjs <model> <plain|explain|cite> <rep> <outDir>: one call judges six items, in an order that depends on the rep.
// HINTS=no takes out the sentences that say that nothing settles the case.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { items as all } from "./items.mjs";

const items =
  process.env.HINTS === "no"
    ? all.map(([i, t, c, d]) => [
        i,
        t,
        c,
        d
          .replace(/ (Nothing says[^.]*|The criterion.s note says[^.]*)\./g, "")
          .replace("; how they paid is not recorded", "")
          .replace(", and the owner has not been asked", ""),
      ])
    : all;
const [model, way, rep, out] = process.argv.slice(2);
mkdirSync(out + "/cwd", { recursive: true });
const V = { type: "string", enum: ["pass", "fail", "open"] },
  T = { type: "string" };
const props = {
  plain: { id: T, verdict: V },
  explain: { id: T, verdict: V, because: T },
  cite: { id: T, criterionWords: T, factWords: T, verdict: V },
}[way];
const more = {
  plain: "",
  explain: " In `because`, explain the verdict to the owner in one or two sentences.",
  cite: " First quote the words of the criterion and the words of the case that decide it.",
}[way];
const mix = items
  .map((x, i) => [(i * 7 + Number(rep) * 5) % items.length, i, x])
  .sort((a, b) => a[0] - b[0] || a[1] - b[1])
  .map((x) => x[2]);
const ask = (p, schema) =>
  new Promise((ok, no) => {
    const c = spawn(
      "claude",
      [
        "-p",
        "--model",
        model,
        "--effort",
        "medium",
        "--tools",
        "",
        "--strict-mcp-config",
        "--no-session-persistence",
        "--output-format",
        "json",
        "--json-schema",
        JSON.stringify(schema),
      ],
      { cwd: out + "/cwd" },
    );
    let o = "";
    c.stdout.on("data", (b) => (o += b));
    c.on("close", () => {
      try {
        const r = [JSON.parse(o)].flat().find((x) => x.type === "result");
        if (!r.structured_output) throw 0;
        ok(r);
      } catch {
        no(new Error(o.slice(-300)));
      }
    });
    c.stdin.end(p);
  });
const f = `${out}/${model}-${way}-${rep}.json`;
if (existsSync(f)) process.exit();
const calls = await Promise.all(
  [0, 1, 2, 3].map(async (k) => {
    const part = mix.slice(k * 6, k * 6 + 6);
    return ask(
      `You judge cases against a criterion. For each case answer:\n- pass: the criterion is met\n- fail: it is not met\n- open: the criterion and the facts do not settle it, so its owner must decide\n${more}\n\n${part.map((x, i) => `<case id="${i + 1}">\nCriterion: ${x[2]}\nCase: ${x[3]}\n</case>`).join("\n\n")}`,
      {
        type: "object",
        required: ["cases"],
        properties: {
          cases: {
            type: "array",
            items: { type: "object", required: Object.keys(props), properties: props },
          },
        },
      },
    ).then((r) => ({
      usd: r.total_cost_usd,
      ms: r.duration_ms,
      got: part.map((x, i) => ({
        id: x[0],
        want: x[1],
        ...r.structured_output.cases.find((c) => c.id === String(i + 1)),
        id: x[0],
      })),
    }));
  }),
);
writeFileSync(
  f,
  JSON.stringify(
    {
      usd: calls.reduce((a, c) => a + c.usd, 0),
      ms: Math.max(...calls.map((c) => c.ms)),
      got: calls.flatMap((c) => c.got),
    },
    null,
    1,
  ),
);
