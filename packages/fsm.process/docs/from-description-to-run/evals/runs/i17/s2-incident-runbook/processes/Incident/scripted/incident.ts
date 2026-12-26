// Incident's stand-ins, exported under the state's name: played by default, deciding only from the inputs the real agent gets.
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const enc = (s: string) => [new TextEncoder().encode(s)];
const read = async (call: Call, p: string) => { let s = ""; for await (const c of call.files.read(p)) s += new TextDecoder().decode(c); return s; };
const previous = (call: Call) => /## How the previous visit ended\n\n(.*)/.exec(call.prompt)?.[1];

// Judgments keyed by what the alert says (exact words, one per path).
type Case = { cause: string; services: string[]; severity: string; broken?: "noSeverityOnce" | "badSeverity"; postmortemMissing?: string };
const CASES: [RegExp, Case][] = [
  [/checkout .*5xx/i, { cause: "The payments client pool is exhausted after the last deploy.", services: ["checkout", "payments-api"], severity: "SEV1" }],
  [/disk .*db-1/i, { cause: "The database volume on db-1 is filling with unrotated logs.", services: ["orders-db"], severity: "SEV2" }],
  [/certificate/i, { cause: "The staging TLS certificate expires in 10 days.", services: ["staging-gateway"], severity: "SEV3" }],
  [/latency .*search/i, { cause: "The search index is rebuilding during peak hours.", services: ["search"], severity: "SEV2", broken: "noSeverityOnce" }],
  [/garbled/i, { cause: "The alert text cannot be read.", services: ["unknown"], severity: "SEV4", broken: "badSeverity" }],
  [/memory .*worker/i, { cause: "The worker pods leak memory under batch load.", services: ["batch-worker"], severity: "SEV2", postmortemMissing: "Mitigation" }],
];
const pick = (alert: string): Case => CASES.find(([re]) => re.test(alert))?.[1] ?? { cause: "The alert does not say enough to name a cause; assumed: a transient fault.", services: ["unknown"], severity: "SEV3" };

export async function Diagnose(call: Call) {
  const alert = String(call.inputs.alert ?? "");
  const c = pick(alert);
  const reason = previous(call);
  const engineerSaid = call.inputs.rediagnoseReason && reason && !reason.startsWith("Check:") ? String(call.inputs.rediagnoseReason) : "";
  let cause = c.cause;
  let severity = c.severity;
  // Re-visited for the engineer's reason: follow it; the same reason again gets text that follows it again (read the previous file).
  const before = await read(call, "/diagnosis.md");
  if (engineerSaid) cause = /Revised after the engineer's note/.test(before)
    ? `Revised again, as asked again (the engineer's note: ${engineerSaid}): assumed: a noisy neighbour on the shared volume.`
    : `Revised after the engineer's note (${engineerSaid}): the cause is not the one first named; assumed: a configuration change upstream.`;
  if (c.broken === "badSeverity") severity = "SEV4";
  const omitSeverity = c.broken === "noSeverityOnce" && !reason?.startsWith("Check:");
  const text = `# Diagnosis\n\nAlert: ${alert}\n\n## Probable cause\n\n${cause}\n\n## Affected services\n\n${c.services.map((s) => `- ${s}`).join("\n")}\n\n${omitSeverity ? "" : `Severity: ${severity}\n`}`;
  await call.files.write("/diagnosis.md", enc(text));
  return { outputs: { severity }, summary: `Severity ${severity}.` };
}

export async function Postmortem(call: Call) {
  const alert = String(call.inputs.alert ?? "");
  const c = pick(alert);
  const diagnosis = await read(call, "/diagnosis.md");
  const cause = /## Probable cause\n+([^\n]+)/.exec(diagnosis)?.[1] ?? "(the diagnosis names no cause)";
  const sections: [string, string][] = [
    ["Alert", alert],
    ["Diagnosis", `${cause} Severity: ${call.inputs.sev}.`],
    ["Mitigation", String(call.inputs.mitigation ?? "")],
  ];
  const text = `# Postmortem (${call.inputs.sev})\n\n${sections.filter(([h]) => h !== c.postmortemMissing).map(([h, b]) => `## ${h}\n\n${b}\n`).join("\n")}`;
  await call.files.write("/postmortem.md", enc(text));
  return { outputs: {}, summary: "Postmortem drafted." };
}
