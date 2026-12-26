// Code's stand-in: one trigger, handler, prompt and stand-in file for the charted process, and the validator's verdict.
// A send-back's reason (a later round) is followed: the files are written again, the trigger marked revised.
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const dec = new TextDecoder();
async function read(call: Call, p: string): Promise<string | undefined> {
  let out = "";
  let any = false;
  for await (const chunk of call.files.read(p)) {
    out += dec.decode(chunk, { stream: true });
    any = true;
  }
  return any ? out : undefined;
}
async function readJson(call: Call, p: string): Promise<any> {
  try {
    return JSON.parse((await read(call, p)) ?? "");
  } catch {
    return undefined;
  }
}
const put = (call: Call, p: string, v: unknown) => call.files.write(p, [new TextEncoder().encode(typeof v === "string" ? v : `${JSON.stringify(v, null, 2)}\n`)]);
const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
// What the stand-in reads: the source's own lines (markers of the sample's variants) and the owner's answers by id.
async function context(call: Call) {
  const source = (await read(call, "/source.md")) ?? "";
  const answers = list(await readJson(call, "/model/answers.json"));
  return { has: (line: string) => source.split("\n").includes(line), answered: (id: string) => answers.some((a) => a?.id === id) };
}

// Only the residue: a trigger per leaf out/logs/residue.json lists (the overlap rule's Review), and the validator's verdict.
export async function WriteCode(call: Call) {
  const residue = list((await readJson(call, "/out/logs/residue.json"))?.states);
  const revised = /## How the previous visit ended/.test(call.prompt);
  const files: Record<string, string> = {};
  for (const r of residue.filter((r) => r.kind === "standin"))
    files[`out/processes/Leave/scripted/${String(r.state).toLowerCase()}.ts`] = `// ${r.reason}\nexport async function ${r.state}() {\n  return { outputs: { event: "done", items: ["booked"] }, summary: "Booked." };\n}\n`;
  // Its data names the calendar's fake: on the first visit a file the fixtures lack (the check sends it back).
  if (residue.some((r) => r.kind === "standin"))
    files["out/processes/Leave/scripted/calendar.json"] = JSON.stringify({ calendar: /does not hold/.test(call.prompt) ? "$FIXTURES/calendar/team.json" : "$FIXTURES/calendar/other.json" });
  const rules = residue.filter((r) => r.kind !== "standin");
  // Each leaf's first event (style code: every leaf a trigger), the overlap rule's approved when the chart has none.
  const chart = (await readJson(call, "/out/processes/Leave/process.fsm.json")) ?? {};
  const first = (state: string) => {
    const ev = list(chart.states).find((st: any) => st?.key === state)?.events;
    return ev && !Array.isArray(ev) ? (Object.keys(ev)[0] ?? "approved") : "approved";
  };
  if (rules.length)
    files["out/processes/Leave/triggers/leave.ts"] = `import { observe } from "@statewalker/fsm.process/triggers";\n${revised ? "// revised\n" : ""}${rules
      .map((r) => `export const ${r.state} = observe({ watch: ["var:requests"] }, () => "${first(String(r.state))}"); // ${r.reason}`)
      .join("\n")}\n`;
  for (const [p, t] of Object.entries(files)) await put(call, `/${p}`, t);
  await put(call, "/out/logs/validate.txt", "valid: Leave\n");
  // As the prompt asks: every file written, the validator's log included (the check accepts it).
  return { outputs: { written: [...Object.keys(files), "out/logs/validate.txt"] }, summary: `${Object.keys(files).length} files.` };
}
