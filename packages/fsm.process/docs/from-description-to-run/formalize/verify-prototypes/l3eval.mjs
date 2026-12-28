// Layer 3: does the table accept each real run's outputs? (event and files as the engine would judge them)
import fs from "node:fs";

const D = await import("/home/user/statewalker-fsm/packages/fsm.process/src/definitions/index.ts");
const ET = await import(
  "/home/user/statewalker-fsm/packages/fsm.process/src/definitions/event-tables.ts"
);
const W =
  "/home/user/statewalker-fsm/packages/fsm.process/docs/from-description-to-run/evals/runs/fz6/s5-report-generation/processes";
const leafOf = (proc, key) => {
  const { chart } = D.normalizeChart(
    JSON.parse(fs.readFileSync(`${W}/${proc}/process.fsm.json`, "utf8")),
  );
  const man = JSON.parse(fs.readFileSync(`${W}/${proc}/process.json`, "utf8"));
  const find = (s) => (s.key === key ? s : (s.states ?? []).map(find).find(Boolean));
  const leaf = find(chart);
  const { table } = D.compileTable({
    state: leaf,
    agent: true,
    parameters: man.parameters,
    variables: D.chartVariableSchemas(chart),
  });
  const params = Object.fromEntries(
    Object.entries(man.parameters?.properties ?? {}).map(([k, p]) => [k, p.default]),
  );
  return { table, params };
};
const base = {
  forms: {},
  children: [],
  shared: {},
  state: { visit: 1, enteredAt: 0, key: "", reason: "" },
};
for (const [proc, key, vars, file, extra] of [
  [
    "ReportWriting",
    "ProposeOutline",
    {
      brief: {
        subject: "Rooftop solar",
        audience: "homeowners",
        questions: ["How much does it cost?", "What are the risks?"],
      },
    },
    "outline.json",
    {},
  ],
  [
    "SectionWriting",
    "ReviewSection",
    {
      section: { heading: "Costs", bullets: ["Price of the panels", "Price of the installation"] },
      audience: "newcomers",
      change: "",
      fixRound: 0,
    },
    "section.notes.json",
    { "section.md": fs.readFileSync("l3/section.md", "utf8") },
  ],
]) {
  const { table, params } = leafOf(proc, key);
  for (let i = 1; i <= 6; i++) {
    const d = `l3/${key}.${i}`;
    const outputs = JSON.parse(JSON.parse(fs.readFileSync(`${d}/result.json`, "utf8")).result);
    const files = { ...extra, [file]: fs.readFileSync(`${d}/${file}`, "utf8") };
    const r = ET.evaluateTable(table, {
      ...base,
      vars: { ...params, ...vars, ...outputs, outputs },
      outputs,
      files,
    });
    console.log(
      `${key}.${i} (${i <= 3 ? "sonnet" : "haiku"}) returned ${outputs.event} → table: ${r.proposal?.event ?? "no rule (revise)"}`,
    );
  }
}
