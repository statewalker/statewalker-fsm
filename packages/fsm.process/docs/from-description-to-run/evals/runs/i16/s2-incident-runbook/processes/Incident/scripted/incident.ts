// Incident's stand-ins: judgments in a table keyed by the alert text, as the real agent reads it.
import table from "./incident.json";

type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
type Diagnosis = { cause: string; services: string[]; severity: string; revisedCause?: string; revisedServices?: string[]; revisedSeverity?: string };
const enc = (s: string) => [new TextEncoder().encode(s)];
const readText = async (call: Call, p: string) => {
  let s = "";
  for await (const c of call.files.read(p)) s += new TextDecoder().decode(c);
  return s;
};
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1];

export async function Diagnose(call: Call) {
  const alert = String(call.inputs.alert ?? "");
  const row = (table.diagnoses as Record<string, Diagnosis>)[alert];
  if (!row) throw new Error(`no diagnosis known for alert ${alert}`);
  const reason = reasonOf(call.prompt);
  const feedback = String(call.inputs.feedback ?? "").trim();
  const revised = !!feedback && !!row.revisedCause;
  let cause = revised ? row.revisedCause! : row.cause;
  let services = revised ? row.revisedServices! : row.services;
  const severity = revised ? row.revisedSeverity! : row.severity;
  if (!services.length && reason?.startsWith("Check:")) services = ["search-api"]; // follows the check's reason
  if (feedback) {
    const previous = await readText(call, "/diagnosis.md");
    cause += previous.includes(`Engineer said: ${feedback}`) ? ` As asked again (${feedback}), the cause was re-read from the alert.` : ` Engineer said: ${feedback}.`;
  }
  const list = services.map((s) => `- ${s}`).join("\n");
  await call.files.write("/diagnosis.md", enc(`## Probable cause\n\n${cause}\n\n## Affected services\n\n${list}\n\nSeverity: ${severity}\n`));
  return { outputs: { severity }, summary: `Diagnosed ${severity}.` };
}

export async function Postmortem(call: Call) {
  const alert = String(call.inputs.alert ?? "");
  const row = (table.postmortems as Record<string, { skipMitigationFirst?: boolean; skipMitigationAlways?: boolean }>)[alert] ?? {};
  const reason = reasonOf(call.prompt);
  const diagnosis = await readText(call, "/diagnosis.md");
  const cause = /## Probable cause\n\n(.*)/.exec(diagnosis)?.[1] ?? "";
  const services = (diagnosis.match(/^- (.*)$/gm) ?? []).map((l) => l.slice(2)).join(", ");
  const skip = row.skipMitigationAlways || (row.skipMitigationFirst && !reason?.startsWith("Check:"));
  const mitigation = skip ? "" : `\n## Mitigation\n\n${call.inputs.mitigation?.actions}. The service is back.\n`;
  const text = `# Postmortem: ${alert} (${call.inputs.severity})\n\n## Alert\n\n${alert}\n\n## Diagnosis\n\n${cause} Affected: ${services}.\n${mitigation}`;
  await call.files.write("/postmortem.md", enc(text));
  return { outputs: {}, summary: "Postmortem drafted." };
}
