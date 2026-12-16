// Scripted stand-ins of the agent states: reproducible, offline, decided only from their inputs.
type Call = { prompt: string; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };

const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};
const bytes = (s: string) => [new TextEncoder().encode(s)];

// Diagnose: classifies the alert text as an agent would. An alert with no words cannot be diagnosed.
export async function Diagnose(call: Call) {
  const alert = String(input(call.prompt, "alert") ?? "");
  if (!/[a-z]/i.test(alert)) throw new Error("The alert has no readable text: nothing to diagnose.");
  const round = (input(call.prompt, "round") as number | undefined) ?? 0;
  const severity = /\b(down|outage|unreachable|data loss)\b/i.test(alert)
    ? "SEV1"
    : /\b(degraded|latency|slow|errors?)\b/i.test(alert)
      ? "SEV2"
      : "SEV3";
  const service = /\b([a-z]+(?:-[a-z]+)*)\s+(?:service|api)\b/i.exec(alert)?.[1] ?? "unknown service";
  const rejected = /Your previous attempt was rejected/.test(call.prompt);
  const text =
    `# Diagnosis (round ${round})\n\n` +
    `## Probable cause\n${rejected ? "Revised after the engineer's reason: a configuration change rolled out shortly before the alert." : "A bad deploy shortly before the alert."}\n\n` +
    `## Affected services\n- ${service}\n\n## Severity\n${severity}\n`;
  await call.files.write("/diagnosis.md", bytes(text));
  return { outputs: { severity, diagnosisRound: round }, summary: `${severity}, round ${round}` };
}

// Postmortem: a draft built from its inputs.
export async function Postmortem(call: Call) {
  const alert = String(input(call.prompt, "alert") ?? "");
  const severity = String(input(call.prompt, "severity") ?? "unknown");
  const mitigation = String(input(call.prompt, "mitigation") ?? "unknown");
  const text =
    `# Postmortem (${severity})\n\n## Summary\n${alert}\n\n## Timeline\nunknown\n\n## Root cause\nSee diagnosis.md.\n\n` +
    `## Mitigation\n${mitigation}\n\n## Follow-ups\n- Add an alert on the leading indicator.\n- Add a rollback check to the deploy pipeline.\n`;
  await call.files.write("/postmortem.md", bytes(text));
  return { outputs: {}, summary: "Postmortem drafted." };
}
