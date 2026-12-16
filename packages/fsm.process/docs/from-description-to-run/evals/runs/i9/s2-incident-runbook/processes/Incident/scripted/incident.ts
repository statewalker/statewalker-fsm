// Scripted stand-ins of the Incident process's agent states. Their judgments are keyed by the
// alert text, which the real agent reads too: the service named in the alert sets the severity;
// alert ids ALERT-4711 (a wrong severity once), ALERT-4712 (always wrong) and ALERT-4713 (a
// postmortem without the severity) stand for an agent getting a check wrong.
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const enc = (s: string) => [new TextEncoder().encode(s)];
const text = async (chunks: AsyncIterable<Uint8Array>) => {
  let s = "";
  const d = new TextDecoder();
  for await (const c of chunks) s += d.decode(c, { stream: true });
  return s;
};
const readOr = async (call: Call, p: string) => {
  try { return await text(call.files.read(p)); } catch { return ""; }
};

const CASES: { match: RegExp; sev: string; cause: string; services: string[] }[] = [
  { match: /checkout/i, sev: "SEV1", cause: "The payment gateway's connection pool is exhausted, so checkout requests fail.", services: ["checkout", "payments"] },
  { match: /latency/i, sev: "SEV2", cause: "Slow database queries after an index was dropped make search slow.", services: ["search", "catalog"] },
  { match: /disk/i, sev: "SEV3", cause: "Log volume is filling the disk of a batch worker.", services: ["batch-worker"] },
];

export async function Diagnose(call: Call) {
  const alert = String(call.inputs.alert ?? "");
  if (!alert.trim()) throw new Error("The alert has no readable text.");
  const reason = /## How the previous visit ended\n\n(.*)/.exec(call.prompt)?.[1];
  const previous = await readOr(call, "/diagnosis.md");
  const c = CASES.find((x) => x.match.test(alert)) ?? { sev: "SEV2", cause: "An unknown service error.", services: ["unknown"] };
  const attempt = Number(/attempt (\d+)/.exec(previous)?.[1] ?? 0) + 1;
  let sev = c.sev;
  if (/ALERT-4712/.test(alert) || (/ALERT-4711/.test(alert) && reason === undefined)) sev = `P2 (attempt ${attempt})`;
  const revisions = (previous.match(/## Revision/g) ?? []).length;
  const revised = reason && /engineer says/.test(reason) ? `\n## Revision ${revisions + 1}\n\nRevised after: ${reason}\n` : "";
  const earlier = revised && previous.includes("\n## Revision") ? previous.slice(previous.indexOf("\n## Revision")) : "";
  const body = `# Diagnosis\n\n## Probable cause\n\n${c.cause}\n\n## Affected services\n\n${c.services.map((s) => `- ${s}`).join("\n")}\n\n## Severity\n\n${sev}\n${earlier}${revised}`;
  await call.files.write("/diagnosis.md", enc(body));
  return { outputs: { severity: sev, summary: `${sev}: ${c.cause}` }, summary: sev };
}

export async function Postmortem(call: Call) {
  const alert = String(call.inputs.alert ?? "");
  const diagnosis = await readOr(call, "/diagnosis.md");
  const cause = /## Probable cause\n\n(.*)/.exec(diagnosis)?.[1] ?? "See diagnosis.md.";
  const sevLine = /ALERT-4713/.test(alert) ? "" : `Severity: ${call.inputs.sev}\n\n`;
  const body = `# Postmortem: ${alert.split("\n")[0]}\n\n${sevLine}## Summary\n\nAn alert fired: ${alert.split("\n")[0]}.\n\n## Cause\n\n${cause}\n\n## Impact\n\nSee the affected services in diagnosis.md.\n\n## Mitigation\n\n${call.inputs.mitigation}\n`;
  await call.files.write("/postmortem.md", enc(body));
  return { outputs: { summary: "Postmortem drafted." }, summary: "drafted" };
}
