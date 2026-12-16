// Scripted stand-ins of the Incident agent states (Diagnose, Postmortem), played offline.
// Their judgments are keyed by the alert text, the input the real agent also reads.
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
const previousReason = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1];

// What the assistant concludes from an alert, by what the alert says.
const DIAGNOSES: { match: RegExp; cause: string; services: string[]; severity: string }[] = [
  { match: /checkout|payment/i, cause: "The payments API rejects requests after the last deploy.", services: ["checkout", "payments-api"], severity: "SEV1" },
  { match: /latency|search/i, cause: "The search index nodes are overloaded; queries queue up.", services: ["search"], severity: "SEV2" },
  { match: /disk|flaky/i, cause: "Log files fill the disk of the log host.", services: ["log-host"], severity: "SEV3" },
];

export async function Diagnose(call: Call) {
  const alert = String(call.inputs.alert ?? "");
  if (!/[a-z]{3}/i.test(alert)) throw new Error("The alert has no readable text.");
  const reason = previousReason(call.prompt);
  const found = DIAGNOSES.find((x) => x.match.test(alert)) ?? {
    cause: "Unknown; the alert names no known service.",
    services: ["unknown"],
    severity: "SEV3",
  };
  // A flaky alert is first graded on the wrong scale, until told the severity must be SEV1 to SEV3.
  const severity = /flaky/i.test(alert) && !/severity/i.test(reason ?? "") ? "P2" : found.severity;
  // A revision the engineer asked for is kept when a later visit only fixes the format.
  let earlier = "";
  try { earlier = await text(call.files.read("/diagnosis.md")); } catch { earlier = ""; }
  const kept = /## Probable cause\n(Revised after review .*)/.exec(earlier)?.[1];
  const cause = reason && !/severity|section/i.test(reason) ? `Revised after review (${reason}): ${found.cause}` : (kept ?? found.cause);
  const body = `# Diagnosis\n\n## Probable cause\n${cause}\n\n## Affected services\n${found.services.map((s) => `- ${s}`).join("\n")}\n\n## Severity\n${severity}\n`;
  await call.files.write("/diagnosis.md", enc(body));
  return { outputs: { severity }, summary: `${severity}: ${cause}` };
}

export async function Postmortem(call: Call) {
  const alert = String(call.inputs.alert ?? "");
  const notes = String(call.inputs.mitigation?.notes ?? "unknown");
  const diagnosis = await text(call.files.read("/diagnosis.md"));
  const reason = previousReason(call.prompt);
  const cause = /## Probable cause\n(.*)/.exec(diagnosis)?.[1] ?? "unknown";
  const severity = /## Severity\n(.*)/.exec(diagnosis)?.[1] ?? "unknown";
  // An incident at the payment provider first comes back without its mitigation section, until sent back.
  const skipMitigation = /payment provider/i.test(alert) && !reason;
  const parts = [
    "# Postmortem",
    `## Alert\n${alert}`,
    `## Diagnosis\n${cause} (${severity})`,
    skipMitigation ? "" : `## Mitigation\n${notes} (confirmed by ${call.inputs.confirmBy ?? "unknown"})`,
    "## Follow-up\n- Add an alert runbook link for this failure.",
  ].filter(Boolean);
  await call.files.write("/postmortem.md", enc(parts.join("\n\n") + "\n"));
  return { outputs: {}, summary: skipMitigation ? "Postmortem without mitigation." : "Postmortem drafted." };
}
