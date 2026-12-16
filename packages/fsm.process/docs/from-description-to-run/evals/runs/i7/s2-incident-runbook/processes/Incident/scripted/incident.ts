// Scripted stand-ins for the Incident runbook's agent states. They decide only from what the real agent
// reads: the alert's text, the rejection reason, the mitigation notes.
type Call = {
  prompt: string;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const enc = (s: string) => [new TextEncoder().encode(s)];
const text = async (chunks: AsyncIterable<Uint8Array>) => {
  let s = "";
  const d = new TextDecoder();
  for await (const c of chunks) s += d.decode(c, { stream: true });
  return s;
};
const input = (prompt: string, name: string) => {
  const line = new RegExp("^- variable `" + name + "` = (.*)$", "m").exec(prompt)?.[1] ?? "";
  for (let end = line.length; end > 0; end = line.lastIndexOf(" — ", end - 1))
    try {
      return JSON.parse(line.slice(0, end));
    } catch {}
  return undefined;
};
const rejection = (prompt: string) => /## Your previous attempt was rejected\n\n(.*)/.exec(prompt)?.[1];

// The judgment a real agent makes from the alert's words.
const severityOf = (alert: string) =>
  /\bdown\b|outage|unreachable/i.test(alert) ? "SEV1" : /error rate|latency|5\d\d/i.test(alert) ? "SEV2" : "SEV3";
const servicesOf = (alert: string) => {
  const found = alert.match(/\b[a-z]+(?:-[a-z]+)*-(?:service|api|db|worker)\b/gi) ?? [];
  return found.length ? [...new Set(found)] : ["unknown-service"];
};

export async function Diagnose(call: Call) {
  const alert = String(input(call.prompt, "alert") ?? "");
  const attempt = input(call.prompt, "attempt");
  if (!/[a-z]{3}/i.test(alert)) throw new Error("The alert has no readable text.");
  const reason = rejection(call.prompt);
  const severity = severityOf(alert);
  // An "intermittent" alert is hard to rate: the first try forgets the severity line.
  const sloppy = /intermittent/i.test(alert) && reason === undefined;
  const cause = reason
    ? `Revised (attempt ${attempt}) after the reason given: ${reason}`
    : `The alert points at ${servicesOf(alert)[0]}: ${alert}`;
  const lines = ["# Diagnosis", ""];
  if (!sloppy) lines.push(`Severity: ${severity}`, "");
  lines.push("## Probable cause", "", cause, "", "## Affected services", "", ...servicesOf(alert).map((s) => `- ${s}`), "");
  await call.files.write("/diagnosis.md", enc(lines.join("\n")));
  return { outputs: { severity: sloppy ? "unknown" : severity, diagnosedAttempt: attempt }, summary: `Diagnosed ${sloppy ? "without a severity" : severity}.` };
}

export async function DraftPostmortem(call: Call) {
  const alert = String(input(call.prompt, "alert") ?? "");
  const mitigation = String(input(call.prompt, "mitigation") ?? "");
  const diagnosis = await text(call.files.read("/diagnosis.md"));
  const body = diagnosis.replace(/^# Diagnosis\s*/m, "").replace(/^## /gm, "### ");
  const lines = ["# Postmortem", "", "## Alert", "", alert, "", "## Diagnosis", "", body.trim(), ""];
  // Notes that say nothing was done leave the stand-in with no mitigation section (the check fails it).
  if (!/^nothing\b/i.test(mitigation.trim())) lines.push("## Mitigation", "", mitigation, "");
  await call.files.write("/postmortem.md", enc(lines.join("\n")));
  return { outputs: {}, summary: "Postmortem drafted." };
}
