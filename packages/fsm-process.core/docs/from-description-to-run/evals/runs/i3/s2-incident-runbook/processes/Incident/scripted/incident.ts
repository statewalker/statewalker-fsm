// Scripted stand-ins for the agent states (Diagnose, Postmortem), played by default so runs are
// reproducible offline. They decide only from what the real agent reads: the prompt's inputs.
type Call = { prompt: string; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };

const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};
const bytes = (s: string) => [new TextEncoder().encode(s)];

function severityOf(text: string): string {
  if (/\b(down|outage|unavailable|5\d\d for all)\b/i.test(text)) return "SEV1";
  if (/\b(error rate|degraded|latency|timeouts?)\b/i.test(text)) return "SEV2";
  return "SEV3";
}

export async function Diagnose(call: Call) {
  const alert = String(input(call.prompt, "alert") ?? "");
  if (!/[a-z]{3,}/i.test(alert)) throw new Error("The alert has no readable text.");
  const round = (input(call.prompt, "round") as number | undefined) ?? 0;
  const rejected = /Your previous attempt was rejected/.test(call.prompt);
  const reason = String(input(call.prompt, "rediagnoseReason") ?? "");
  const named = /SEV([123])/i.exec(rejected ? reason : "");
  const severity = named ? `SEV${named[1]}` : severityOf(alert);
  const cause = rejected
    ? `Revised (round ${round}) after the engineer's reason: ${reason}`
    : `First reading of the alert: ${alert}`;
  const service = /service[: ]+([\w-]+)/i.exec(alert)?.[1] ?? "unknown";
  await call.files.write(
    "/diagnosis.md",
    bytes(`# Diagnosis (round ${round})\n\n## Probable cause\n\n${cause}\n\n## Affected services\n\n- ${service}\n\n## Severity\n\n${severity}\n`),
  );
  return { outputs: { severity, diagnosedRound: round }, summary: `${severity}, round ${round}` };
}

export async function Postmortem(call: Call) {
  const mitigation = input(call.prompt, "mitigation") as { actions?: string } | undefined;
  const actions = String(mitigation?.actions ?? "").trim();
  if (!actions || /^(n\/a|-|none)$/i.test(actions)) throw new Error("The mitigation notes do not say what was done.");
  const severity = input(call.prompt, "severity");
  const alert = input(call.prompt, "alert");
  await call.files.write(
    "/postmortem.md",
    bytes(`# Postmortem (${severity})\n\n## Summary\n\n${alert}\n\n## Impact\n\nSee diagnosis.md.\n\n## Timeline\n\n- Alert raised, acknowledged, diagnosed, mitigated.\n\n## Root cause\n\nSee diagnosis.md.\n\n## Mitigation\n\n${actions}\n\n## Follow-up actions\n\n- Add a regression alert.\n`),
  );
  return { outputs: {}, summary: "Postmortem drafted." };
}
