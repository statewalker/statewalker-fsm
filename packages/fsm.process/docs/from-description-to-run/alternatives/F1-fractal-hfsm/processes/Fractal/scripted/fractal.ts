// Fractal's stand-ins: a two-part sample (Intake, Handle) whose sub-part Review (under Handle) needs an input the
// contracts lack (budget): Review proposes it, Handle escalates it, the root's Revise adds it, Intake and Handle are
// refined again. Played by default, so the self-check runs offline.
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};

const dec = new TextDecoder();
async function read(call: Call, p: string): Promise<string | undefined> {
  let out = "";
  let any = false;
  try {
    for await (const chunk of call.files.read(p)) {
      out += dec.decode(chunk, { stream: true });
      any = true;
    }
  } catch {
    return undefined;
  }
  return any ? out : undefined;
}
const readJson = async (call: Call, p: string) => {
  const t = await read(call, p);
  try {
    return t ? JSON.parse(t) : undefined;
  } catch {
    return undefined;
  }
};
const put = (call: Call, p: string, t: string) => call.files.write(p, [new TextEncoder().encode(t)]);
const pretty = (v: unknown) => `${JSON.stringify(v, null, 2)}\n`;


export async function Questions(call: Call) {
  await put(call, "/source.md", "1 A requester fills in a request with its budget.\n2 An approver approves or rejects it.\n3 An approved request is closed.\n");
  await put(call, "/questions.json", pretty({ questions: [{ id: "q1", question: "May the requester cancel?", recommended: "yes, the run ends cancelled", why: "line 1 is silent" }] }));
  return { outputs: { event: "ask", questionText: "q1: May the requester cancel? (recommended: yes, the run ends cancelled)" }, summary: "1 question." };
}
const rough0 = {
  process: "Purchase", description: "Handle a purchase request.", outcome: "The request is closed, rejected or cancelled.", roles: ["requester", "approver"],
  parts: [
    { id: "Intake", purpose: "Take the request.", outcome: "request holds the request.", sourceLines: [[1, 1]], roles: ["requester"], inputs: [], outputs: ["request"], exits: [{ event: "submitted", meaning: "filled in", to: "Handle" }, { event: "cancelled", meaning: "the requester declined", to: "" }] },
    { id: "Handle", purpose: "Approve and close the request.", outcome: "The request is closed or rejected.", sourceLines: [[2, 3]], roles: ["approver"], inputs: ["request"], outputs: [], exits: [{ event: "done", meaning: "closed", to: "" }, { event: "rejected", meaning: "rejected", to: "" }] },
  ],
  contracts: { parameters: [], variables: [{ name: "request", schema: { type: "object" }, description: "The request.", producedBy: "Intake", usedBy: ["Handle"] }] },
  transitions: [["", "*", "Intake"], ["Intake", "submitted", "Handle"], ["Intake", "cancelled", ""], ["Handle", "done", ""], ["Handle", "rejected", ""]],
  ends: [{ name: "done", requires: "closed" }, { name: "rejected", requires: "rejected" }, { name: "cancelled", requires: "cancelled" }],
};
export async function Rough(call: Call) {
  await put(call, "/rough.json", pretty(rough0));
  await put(call, "/logs/skeleton/summary.txt", "skeleton: ok\n# static: ok, 0 warning(s)\n");
  return { outputs: { event: "drafted" }, summary: "2 parts." };
}
export async function Revise(call: Call) {
  const rough = (await readJson(call, "/rough.json")) ?? rough0;
  const props = (await readJson(call, "/proposals.json"))?.proposals ?? [];
  const decisions = [];
  for (const p of props) {
    if (p.changes.some((c: any) => c.name === "budget")) {
      rough.contracts.variables.push({ name: "budget", schema: { type: "integer" }, description: "The budget.", producedBy: "Intake", usedBy: ["Handle"] });
      rough.parts = rough.parts.map((x: any) => (x.id === "Intake" ? { ...x, outputs: [...x.outputs, "budget"] } : x.id === "Handle" ? { ...x, ["in" + "puts"]: [...x["in" + "puts"], "budget"] } : x));
      decisions.push({ part: p.part, accepted: true, why: "line 1: the requester gives the budget", changed: ["Intake", "Handle"] });
    } else decisions.push({ part: p.part, accepted: false, why: "not in the source", changed: [] });
  }
  await put(call, "/rough.json", pretty(rough));
  await put(call, "/revision.json", pretty({ decisions }));
  await put(call, "/logs/skeleton/summary.txt", "skeleton: ok\n");
  return { outputs: { event: "revised" }, summary: `${decisions.length} decisions.` };
}
export async function Check(call: Call) {
  const st = "static: ok, 0 warning(s) (2 processes, 6/6 states reached, 3 ends witnessed)";
  await put(call, "/out/logs/check/summary.txt", `${st}\npaths: 3 generated for Purchase (3 pass, 0 fail), 0 not generated; ends 3/3, decision branches 0/0\n`);
  return { outputs: { event: "checked" }, summary: "Checked." };
}
export async function Report(call: Call) {
  const summary = (await read(call, "/out/logs/check/summary.txt")) ?? "";
  const st = /^static: .*$/m.exec(summary)?.[0] ?? "";
  await put(call, "/out/MAPPING.md", "| source | state | kind |\n|---|---|---|\n| fills in | Purchase/Fill | person |\n");
  await put(call, "/out/RESULT.md", `# Result\n\n## Summary\n\nSample.\n\n## Verification\n\n${st}\n\n## Hierarchy\n\nIntake, Handle (Review).\n\n## Restarts\n\nSee restarts.json.\n`);
  return { outputs: { event: "reported", exportedTo: String(call.inputs.target ?? "") }, summary: "Reported." };
}
