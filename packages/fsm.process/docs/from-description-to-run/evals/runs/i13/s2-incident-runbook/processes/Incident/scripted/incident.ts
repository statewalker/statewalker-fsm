// Scripted stand-ins of the Incident process's two agent states. Their judgments sit in tables keyed
// by the input the real agent also reads: the alert text (Diagnose) and the mitigation notes (Postmortem).
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const enc = (s: string) => [new TextEncoder().encode(s)];

// alert → severity, cause, services, and how the stand-in errs
const ALERTS: Record<string, { sev: string; cause: string; services: string[]; err?: "once" | "always" }> = {
  "checkout-api: HTTP 5xx rate 92% for 5 minutes": { sev: "SEV1", cause: "The checkout API fails most requests, likely a bad deploy.", services: ["checkout-api", "payments"] },
  "db-3: disk usage 97%": { sev: "SEV2", cause: "The database host db-3 is almost out of disk, likely unrotated logs.", services: ["orders-db", "orders-api"] },
  "search: cache hit ratio dropped to 60%": { sev: "SEV3", cause: "The search cache was flushed; it is warming up again.", services: ["search"] },
  "api-gateway: p99 latency 2.4s": { sev: "SEV2", cause: "The API gateway is slow, likely an overloaded upstream.", services: ["api-gateway"], err: "once" },
  "queue-worker: backlog 40000 messages": { sev: "SEV2", cause: "The queue workers fall behind.", services: ["queue-worker"], err: "always" },
};

export async function Diagnose(call: Call) {
  const alert = String(call.inputs.alert ?? "").trim();
  const row = ALERTS[alert];
  if (!row) throw new Error("The alert is empty or unreadable: no diagnosis written.");
  const checkSentBack = /## How the previous visit ended\n\nCheck:/.test(call.prompt);
  const reason = String(call.inputs.rediagnoseReason ?? "").trim();
  const cause = reason ? `Revised after the engineer's note (${reason}): ${row.cause.replace(/likely .*$/, "the cause the engineer points to.")}` : row.cause;
  const omitSeverity = row.err === "always" || (row.err === "once" && !checkSentBack);
  const text = `# Diagnosis\n\n${omitSeverity ? "" : `Severity: ${row.sev}\n\n`}## Probable cause\n\n${cause}\n\n## Affected services\n\n${row.services.map((s) => `- ${s}`).join("\n")}\n`;
  await call.files.write("/diagnosis.md", enc(text));
  return { outputs: {}, summary: omitSeverity ? "Diagnosis without severity." : `Diagnosis ${row.sev}.` };
}

// mitigation notes → how the stand-in errs
const MITIGATIONS: Record<string, "once" | "always"> = {
  "Restarted the gateway pods": "once",
  "Failed over to region B": "always",
};

export async function Postmortem(call: Call) {
  let diagnosis = "";
  for await (const c of call.files.read("/diagnosis.md")) diagnosis += new TextDecoder().decode(c);
  const mitigation = String(call.inputs.mitigation ?? "");
  const err = MITIGATIONS[mitigation.trim()];
  const checkSentBack = /## How the previous visit ended\n\nCheck:/.test(call.prompt);
  const omit = err === "always" || (err === "once" && !checkSentBack);
  const cause = /## Probable cause\s*\n\n([^\n]+)/.exec(diagnosis)?.[1] ?? "";
  const text = `# Postmortem\n\n## Alert\n\n${call.inputs.alert}\n\n## Diagnosis\n\n${cause}\n\n${omit ? "" : `## Mitigation\n\n${mitigation}\n\n`}## Follow-ups\n\n- Assumption: add an alert earlier in the chain.\n`;
  await call.files.write("/postmortem.md", enc(text));
  return { outputs: {}, summary: omit ? "Postmortem without mitigation." : "Postmortem drafted." };
}
