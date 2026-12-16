// Scripted stand-ins for the Incident agent states. They read only what the real agent reads:
// the alert, the round, the rejection reason, diagnosis.md and the mitigation notes.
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

// The judgment a real agent makes, keyed by what the alert names.
const TABLE: { match: RegExp; cause: string; services: string; severity: string }[] = [
  { match: /checkout|payment/i, cause: "The payments database is refusing connections", services: "checkout-api, payments-db", severity: "SEV1" },
  { match: /latency|slow/i, cause: "A slow query in the search index after the last deploy", services: "search-api", severity: "SEV2" },
  { match: /disk|cron|batch/i, cause: "Log rotation is not running on the batch host", services: "batch-worker", severity: "SEV3" },
];

export async function Diagnose(call: Call) {
  const alert = String(input(call.prompt, "alert") ?? "");
  const round = Number(input(call.prompt, "round") ?? 1);
  if (!/[a-z]{3}/i.test(alert)) throw new Error("The alert has no readable text: nothing to diagnose.");
  const reason = /## Your previous attempt was rejected\n\n(.*)/.exec(call.prompt)?.[1];
  const row = TABLE.find((r) => r.match.test(alert)) ?? {
    cause: "Unknown: the alert names no known service",
    services: "unknown",
    severity: "SEV2",
  };
  let { cause, services, severity } = row;
  if (reason) {
    // The engineer said why the diagnosis is wrong: follow a severity or a cause the reason names.
    const named = /SEV\s*([123])/i.exec(reason);
    if (named) severity = `SEV${named[1]}`;
    cause = `${cause}; revised (round ${round}) after the engineer's note: ${reason}`;
  }
  await call.files.write(
    "/diagnosis.md",
    enc(`Probable cause: ${cause}\nAffected services: ${services}\nSeverity: ${severity}\n\nRound ${round}. Alert: ${alert}\n`),
  );
  return { outputs: { severity, diagnosedRound: round }, summary: `${severity}: ${cause}` };
}

export async function DraftPostmortem(call: Call) {
  const alert = String(input(call.prompt, "alert") ?? "unknown");
  const mitigation = String(input(call.prompt, "mitigation") ?? "unknown");
  const diagnosis = await text(call.files.read("/diagnosis.md"));
  if (!diagnosis.trim()) throw new Error("diagnosis.md is missing.");
  const line = (k: string) => new RegExp(`^${k}: (.*)$`, "m").exec(diagnosis)?.[1] ?? "unknown";
  const doc = [
    `# Postmortem: ${line("Affected services")} incident`,
    "## Summary",
    `A ${line("Severity")} incident on ${line("Affected services")}, mitigated by the on-call engineer.`,
    "## Alert",
    `> ${alert}`,
    "## Cause",
    line("Probable cause"),
    "## Impact",
    `${line("Severity")}; affected services: ${line("Affected services")}.`,
    "## Mitigation",
    mitigation,
    "## Follow-up",
    "- Add an alert on the cause before it reaches customers.",
    "",
  ].join("\n");
  await call.files.write("/postmortem.md", enc(doc));
  return { outputs: {}, summary: "Postmortem drafted." };
}
