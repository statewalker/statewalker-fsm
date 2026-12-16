type Call = { prompt: string; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};
const text = (s: string) => [new TextEncoder().encode(s)];

// Severity from the alert's wording, so each path picks its branch through --param alert=…
const severityOf = (alert: string) =>
  /outage|down/i.test(alert) ? "SEV1" : /degraded|slow|latency/i.test(alert) ? "SEV2" : "SEV3";

export async function Diagnose(call: Call) {
  const alert = String(input(call.prompt, "alert") ?? "unknown alert");
  const reason = input(call.prompt, "rediagnoseReason") as string | undefined;
  const retry = call.prompt.includes("## Your previous attempt was rejected");
  const severity = severityOf(alert);
  const cause = retry ? `Revised after review (${reason ?? "no reason"}): configuration drift` : "Recent deploy";
  await call.files.write(
    "/diagnosis.md",
    text(`# Diagnosis\n\n## Probable cause\n\n${cause}\n\n## Affected services\n\n- api\n\n## Severity\n\n${severity}\n`),
  );
  return { outputs: { severity }, summary: `diagnosed ${severity}` };
}

export async function Postmortem(call: Call) {
  const alert = String(input(call.prompt, "alert") ?? "unknown alert");
  const severity = String(input(call.prompt, "severity") ?? "?");
  await call.files.write(
    "/postmortem.md",
    text(`# Postmortem\n\n## Summary\n\n${alert}\n\n## Severity\n\n${severity}\n\n## Root cause\n\nSee diagnosis.md.\n\n## Mitigation\n\nSee mitigation.md.\n\n## Follow-up actions\n\nTo be filled in.\n`),
  );
  return { outputs: {}, summary: "postmortem drafted" };
}
