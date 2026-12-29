// models.mjs: the state machines the cases are followed in, and the vocabulary an AI reader names facts by.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const here = import.meta.dirname;
export const MODELS = {};
for (const kind of ["onboarding", "purchase"]) {
  const file = join(here, "models", kind, "model.json");
  if (existsSync(file)) MODELS[kind] = JSON.parse(readFileSync(file, "utf8"));
}
/** Answers that only lead on to another step: nobody reports them, the driver gives them on the way */
export const ROUTES = {
  onboarding: {},
  purchase: { GoodsIn: ["invoiceCame", "runMade", "recheckAsked"] },
};
const field = (f) =>
  `${f.name}${f.enum ? ` (${f.enum.join("|")})` : f.type === "string" ? (f.format ? ` (${f.format})` : "") : ` (${f.type})`}: ${f.description ?? ""}`;
/** Every form's step with its answers: the machine's own words, from the model alone */
export function vocabulary(model, routes = {}) {
  const out = [];
  const seen = new Set();
  for (const p of model.processes) {
    for (const s of p.steps.filter((x) => x.kind === "form")) {
      const answers = s.answers.filter((a) => !a.declined && !routes[s.id]?.includes(a.event));
      // a first asking, a reminder and an asking without a date are one act: named once
      const key = JSON.stringify([p.name, s.role, answers.map((a) => a.event).sort()]);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(`- step \`${s.id}\` (${s.role}): ${s.description}`);
      for (const a of answers) out.push(`  - answer \`${a.event}\`: ${a.description}`);
      const fields =
        s.form.kind === "questions"
          ? s.form.fields.map(field)
          : ["comment: what they said beside it"];
      out.push(`  - values: ${fields.join("; ")}`);
    }
    if (p.cancel)
      out.push(
        `- step \`WITHDRAW\` (${p.cancel.role}): at any time.\n  - answer \`${p.cancel.event}\`: ${p.cancel.description}`,
      );
  }
  return out.join("\n");
}
