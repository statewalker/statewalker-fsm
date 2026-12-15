// Scripted stand-ins for the Incident agent states: reproducible offline runs.
type Call = { prompt: string; files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const enc = (s: string) => [new TextEncoder().encode(s)];
const text = async (chunks: AsyncIterable<Uint8Array>) => {
  let s = "";
  const d = new TextDecoder();
  for await (const c of chunks) s += d.decode(c, { stream: true });
  return s;
};
const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};

function classify(alert: string): "SEV1" | "SEV2" | "SEV3" {
  if (/\bdown\b|outage|all users|data loss/i.test(alert)) return "SEV1";
  if (/error rate|degraded|latency|5\d\d|some users/i.test(alert)) return "SEV2";
  return "SEV3";
}

export async function Diagnose(call: Call) {
  const alert = String(input(call.prompt, "alert") ?? "");
  if (!/[a-z]{2,}/i.test(alert)) throw new Error("The alert has no readable text.");
  const round = Number(input(call.prompt, "round") ?? 0);
  const rejected = /Your previous attempt was rejected/.test(call.prompt);
  const reason = rejected ? (/rejected[^\n]*\n+([^\n]+)/.exec(call.prompt)?.[1] ?? "") : "";
  // The engineer's reason names a severity: take it; otherwise keep the alert's.
  const named = /SEV[123]/.exec(reason)?.[0] as "SEV1" | "SEV2" | "SEV3" | undefined;
  const severity = named ?? classify(alert);
  const service = /(\w[\w-]*) service/i.exec(alert)?.[1] ?? "unknown";
  const cause = rejected
    ? `Revised (round ${round}) after the engineer's reason: ${reason.trim() || "the first diagnosis was wrong"}.`
    : `The alert points at ${service}: ${alert}`;
  await call.files.write(
    "/diagnosis.md",
    enc(`# Diagnosis\n\nSeverity: ${severity}\n\n## Probable cause\n${cause}\n\n## Affected services\n- ${service}\n`),
  );
  return { outputs: { severity, diagnosedRound: round }, summary: `${severity}, round ${round}` };
}

export async function Postmortem(call: Call) {
  const alert = String(input(call.prompt, "alert") ?? "");
  const severity = String(input(call.prompt, "severity") ?? "");
  const notes = String(input(call.prompt, "mitigation")?.notes ?? "").trim();
  if (!notes || /^(n\/?a|-+|none|nothing)$/i.test(notes)) throw new Error("The mitigation notes do not say what was done.");
  const diagnosis = await text(call.files.read("/diagnosis.md"));
  const cause = /## Probable cause\n([^\n]+)/.exec(diagnosis)?.[1] ?? "TBD";
  const services = /## Affected services\n([\s\S]*?)(\n\n|$)/.exec(diagnosis)?.[1] ?? "TBD";
  await call.files.write(
    "/postmortem.md",
    enc(
      `# Postmortem: ${alert.slice(0, 60)}\n\nSeverity: ${severity}\n\n## Summary\n${alert}\n\n## Timeline\n- Alert raised; engineer paged and acknowledged.\n- Diagnosis written.\n- Mitigated.\n\n## Root cause\n${cause}\n\n## Impact\n${services}\n\n## Mitigation\n${notes}\n\n## Follow-ups\n- TBD\n`,
    ),
  );
  return { outputs: {}, summary: "postmortem drafted" };
}
