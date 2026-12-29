// Tries the questions on AI readers, to find unclear questions and wrong keys. It says nothing about people.
//   node pilot.mjs <page.html> <out.jsonl> <run> [form workflow]
import { spawn } from "node:child_process";
import { appendFileSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const [page, out, run, onlyForm, onlyFlow] = process.argv.slice(2);
const here = dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(readFileSync(page, "utf8").match(/id="data">(.*?)<\/script>/s)[1]);
const key = readFileSync(join(here, "KEY.md"), "utf8");
const PICKS = { R1: 1, R2: 1, I1: 2, I2: 0, T1: 1, T2: 2 };

function ask(tier, prompt, schema) {
  const args = [
    "-p",
    "--model",
    tier,
    "--tools",
    "",
    "--setting-sources",
    "",
    "--strict-mcp-config",
  ];
  args.push(
    "--no-session-persistence",
    "--output-format",
    "json",
    "--json-schema",
    JSON.stringify(schema),
  );
  return new Promise((resolve, reject) => {
    const p = spawn("claude", args, { cwd: "/tmp" });
    let text = "";
    p.stdout.on("data", (d) => {
      text += d;
    });
    p.on("close", () => {
      try {
        const r = JSON.parse(text);
        resolve({ value: r.structured_output, usd: r.total_cost_usd });
      } catch {
        reject(new Error(text.slice(0, 300)));
      }
    });
    p.stdin.end(prompt);
  });
}
const object = (properties) => ({
  type: "object",
  additionalProperties: false,
  required: Object.keys(properties),
  properties,
});

async function one(form, flow) {
  const d = data[flow];
  const f = d.forms[form];
  const part = (name, x) =>
    `<${name}>\n${typeof x === "string" ? x : JSON.stringify(x, null, 1)}\n</${name}>`;
  const body = (x) => (form === "script" ? x.code : x);
  const row = { run, form, flow, answers: {}, points: {}, usd: 0 };
  // the changed version is seen only by the reader who looks for the fault
  for (const changed of [false, true]) {
    const qs = d.questions.filter((q) => (q.version === "changed") === changed);
    const prompt = `${d.title}. ${d.people}\nAnswer from this material alone, shortly and exactly.\n\n${part("process", body(changed ? f.changed : f.today))}\n${part(changed ? "case_of_the_complaint" : "open_case", changed ? f.bad : f.open)}\n\n${qs.map((q) => `${q.id}. ${q.text}${q.options ? `\n${q.options.map((o, i) => `  ${i}: ${o}`).join("\n")}` : ""}`).join("\n\n")}`;
    const r = await ask(
      "sonnet",
      prompt,
      object(
        Object.fromEntries(
          qs.map((q) => [q.id, q.options ? { type: "integer" } : { type: "string" }]),
        ),
      ),
    );
    row.usd += r.usd;
    Object.assign(row.answers, r.value);
  }
  const written = d.questions.filter((q) => !q.options);
  const parts = object(
    Object.fromEntries([1, 2, 3, 4].map((n) => [`part${n}`, { type: "boolean" }])),
  );
  const m = await ask(
    "opus",
    `Mark these answers with the key. Each written answer has four parts; a part is true when the answer says it or clearly implies it, in any words.\n\n${key}\n\n${written.map((q) => `## ${q.id}\n${q.text}\n\nAnswer: ${row.answers[q.id]}`).join("\n\n")}`,
    object({
      ...Object.fromEntries(written.map((q) => [q.id, parts])),
      doubts: {
        type: "string",
        description: "Where the key itself or a question seems wrong or unclear. Empty if nowhere.",
      },
    }),
  );
  row.usd += m.usd;
  for (const q of d.questions)
    row.points[q.id] = q.options
      ? 2 * Number(row.answers[q.id] === PICKS[q.id])
      : Object.values(m.value[q.id]).filter(Boolean).length;
  row.lost = Object.fromEntries(
    written.map((q) => [q.id, Object.keys(m.value[q.id]).filter((k) => !m.value[q.id][k])]),
  );
  row.doubts = m.value.doubts;
  row.sum = Object.values(row.points).reduce((a, x) => a + x, 0);
  appendFileSync(out, `${JSON.stringify(row)}\n`);
}
await Promise.all(
  ["script", "coarse", "detailed"].flatMap((form) =>
    Object.keys(data)
      .filter((flow) => (!onlyForm || form === onlyForm) && (!onlyFlow || flow === onlyFlow))
      .map((flow) => one(form, flow).catch((e) => console.error(form, flow, e.message))),
  ),
);
