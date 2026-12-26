// Part's stand-ins for the sample of scripted/fractal.ts: Intake (a form), Handle (a placeholder Review and a
// close), Review (a form; on its first contract it proposes the input budget). Handle's Revise escalates it.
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


const done = (written: string[], event: string) => ({ outputs: { event, written }, summary: `${event}: ${written.length} files.` });
export async function Draft(call: Call) {
  const ctx = (await readJson(call, "/context.json")) ?? {};
  const part = ctx.part ?? {};
  const id = String(part.id ?? call.inputs.id);
  const budget = (part.inputs ?? []).includes("budget") || (part.outputs ?? []).includes("budget");
  const files: Record<string, unknown> = {};
  let event = "drafted";
  if (id === "Intake") {
    files["phase.json"] = { state: { key: "Intake", description: "Take the request.", outcome: "request holds the request.", roles: ["requester"],
      transitions: [["", "*", "Fill"], ["Fill", "submitted", ""], ["Fill", "cancelled", ""]],
      states: [{ key: "Fill", description: "Fill in the request.", outcome: "request holds the answer.", roles: ["requester"],
        outputs: { variables: [{ name: "request", required: false }, ...(budget ? [{ name: "budget", required: false }] : [])] },
        asks: { fill: { kind: "questions", addressee: { roles: ["requester"] }, message: "Fill in the request.", schema: { type: "object", properties: { item: { type: "string", minLength: 1 }, budget: { type: "integer" } }, required: ["item", "budget"] } } },
        events: [
          { event: "submitted", description: "The requester submitted the request.", when: 'forms.fill.status == "answered"', set: { request: "forms.fill.value", ...(budget ? { budget: "forms.fill.value.budget" } : {}) } },
          { event: "cancelled", description: "The requester declined the form.", when: 'forms.fill.status == "declined"' },
        ] }] } };
  } else if (id === "Handle") {
    files["phase.json"] = { state: { key: "Handle", description: "Approve and close the request.", outcome: "The request is closed or rejected.",
      transitions: [["", "*", "Review"], ["Review", "approved", "Close"], ["Review", "rejected", ""], ["Close", "done", ""]],
      states: [{ key: "Review", part: true }, { key: "Close", description: "Close the request.", outcome: "The request is closed.", inputs: { variables: [{ name: "request" }] }, events: [{ event: "done", description: "The decision read the request closed.", when: "true" }] }] } };
    files["subparts.json"] = { parts: [{ id: "Review", purpose: "Have the approver decide.", outcome: "The approver approved or rejected the request.", sourceLines: [[2, 2]], roles: ["approver"], inputs: ["request", ...(budget ? ["budget"] : [])], outputs: [], exits: [{ event: "approved", meaning: "approved" }, { event: "rejected", meaning: "rejected" }] }], variables: [] };
  } else {
    files["phase.json"] = { state: { key: id, description: "Have the approver decide.", outcome: "The approver approved or rejected the request.", roles: ["approver"],
      transitions: [["", "*", "Approve"], ["Approve", "approved", ""], ["Approve", "rejected", ""]],
      states: [{ key: "Approve", description: "Approve or reject the request.", outcome: "The approver decided.", roles: ["approver"], inputs: { variables: [{ name: "request" }, ...(budget ? [{ name: "budget" }] : [])] },
        asks: { approve: { kind: "approval", addressee: { roles: ["approver"] }, message: budget ? "Approve the request (budget ${vars.budget})." : "Approve the request.", schema: { type: "object", properties: { decision: { type: "string", enum: ["approve", "reject"] } }, required: ["decision"] } } },
        events: [
          { event: "approved", description: "The approver approved the request.", when: 'forms.approve.status == "answered" && forms.approve.value.decision == "approve"' },
          { event: "rejected", description: "The approver did not approve the request.", when: 'forms.approve.status == "declined" || forms.approve.value.decision == "reject"' },
        ] }] } };
    if (!budget) { files["proposal.json"] = { changes: [{ kind: "addInput", name: "budget", schema: { type: "integer" }, why: "line 1: the approver judges the budget" }], reason: "the approver needs the budget" }; event = "proposes"; }
  }
  for (const [p, v] of Object.entries(files)) await put(call, `/${p}`, pretty(v));
  await put(call, "/logs/validate.txt", `valid: ${id}Alone\n`);
  await put(call, "/logs/contract.txt", "contract: ok\n");
  return done([...Object.keys(files), "logs/validate.txt", "logs/contract.txt"], event);
}
// <sub>
export async function Revise(call: Call) {
  const ctx = (await readJson(call, "/context.json")) ?? {};
  const props = (await readJson(call, "/proposals.json"))?.proposals ?? [];
  const own = new Set([...(ctx.part?.inputs ?? [])]);
  const needed = props.flatMap((p: any) => p.changes).filter((c: any) => c.kind === "addInput" && !own.has(c.name));
  await put(call, "/revision.json", pretty({ decisions: props.map((p: any) => ({ part: p.part, accepted: false, why: "crosses this part's contract: escalated", changed: [] })) }));
  if (needed.length) await put(call, "/proposal.json", pretty({ changes: needed, reason: "a sub-part needs an input this part is not given" }));
  return { outputs: { event: needed.length ? "escalates" : "revised", written: ["phase.json", "subparts.json", "revision.json", ...(needed.length ? ["proposal.json"] : [])] }, summary: "Revised." };
}
// </sub>
