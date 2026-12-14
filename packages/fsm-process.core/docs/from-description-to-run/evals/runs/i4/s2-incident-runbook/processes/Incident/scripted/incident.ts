// Scripted stand-ins for the agent states (played by default, offline and reproducible).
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
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};

export async function Diagnose(call: Call) {
  const alert = String(input(call.prompt, "alert") ?? "");
  if (!/[a-z]/i.test(alert)) throw new Error("The alert has no readable text.");
  const round = (input(call.prompt, "round") as number | undefined) ?? 0;
  const rejected = /Your previous attempt was rejected/.test(call.prompt);
  const severity = /\b(down|outage|unavailable)\b/i.test(alert)
    ? "SEV1"
    : /(degrad|latency|slow|error rate)/i.test(alert)
      ? "SEV2"
      : "SEV3";
  const service = /([a-z-]+)[- ]service/i.exec(alert)?.[1] ?? "unknown";
  const cause = rejected
    ? `Second look (round ${round}): the engineer's reason points away from the first guess; probable cause is a recent configuration change in ${service}.`
    : `A recent deploy of ${service} is the probable cause.`;
  await call.files.write(
    "/diagnosis.md",
    enc(`## Probable cause\n\n${cause}\n\n## Affected services\n\n- ${service}\n\n## Severity\n\n${severity}\n`),
  );
  return { outputs: { severity, diagnosedRound: round }, summary: `${severity}, round ${round}` };
}

export async function Postmortem(call: Call) {
  const alert = String(input(call.prompt, "alert") ?? "");
  const severity = String(input(call.prompt, "severity") ?? "");
  const notes = String(input(call.prompt, "mitigation") ?? "").trim();
  if (/^(n\/?a|none|nothing|-)?$/i.test(notes)) throw new Error("The mitigation notes describe no action.");
  const diagnosis = await text(call.files.read("/diagnosis.md"));
  const cause = /## Probable cause\n\n(.*)/.exec(diagnosis)?.[1] ?? "See diagnosis.md.";
  await call.files.write(
    "/postmortem.md",
    enc(
      `## Summary\n\n${alert}\n\n## Severity\n\n${severity}\n\n## Cause\n\n${cause}\n\n## Impact\n\nUsers of the affected service.\n\n## Mitigation\n\n${notes}\n\n## Follow-ups\n\n- Add an alert-level runbook link for this failure.\n`,
    ),
  );
  return { outputs: {}, summary: "postmortem drafted" };
}
