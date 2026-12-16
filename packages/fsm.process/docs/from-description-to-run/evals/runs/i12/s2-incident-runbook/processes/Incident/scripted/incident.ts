// Scripted stand-ins for the two agent states. They decide only from the alert, the rediagnose
// reason, the prompt (a check's send-back reason) and the files the real agent also reads.
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: {
    read(p: string): AsyncIterable<Uint8Array>;
    write(p: string, c: Iterable<Uint8Array>): Promise<void>;
  };
};
const enc = (s: string) => [new TextEncoder().encode(s)];
const text = async (chunks: AsyncIterable<Uint8Array>) => {
  let s = "";
  const d = new TextDecoder();
  try {
    for await (const c of chunks) s += d.decode(c, { stream: true });
  } catch {
    return "";
  }
  return s;
};

// Judgments keyed by a phrase of the alert. `omit`: the stand-in leaves the severity line out
// ("once": only until a check sends it back; "always": every time).
const CASES: { match: RegExp; cause: string; services: string[]; severity: string; omit?: "once" | "always" }[] = [
  { match: /checkout-api.*5xx/i, cause: "The database connection pool of checkout-api is exhausted.", services: ["checkout-api", "payments"], severity: "SEV1" },
  { match: /search.*latency/i, cause: "A slow query in the search index after the last deploy.", services: ["search"], severity: "SEV2" },
  { match: /disk usage/i, cause: "Log rotation stopped on the log host.", services: ["log-host"], severity: "SEV3" },
  { match: /queue backlog/i, cause: "The order-worker consumers are stuck on a poison message.", services: ["order-worker"], severity: "SEV2", omit: "once" },
  { match: /cache flapping/i, cause: "The cache cluster loses its leader repeatedly.", services: ["cache"], severity: "SEV2", omit: "always" },
];

export async function Diagnose(call: Call) {
  const alert = String(call.inputs.alert ?? "").trim();
  const c = CASES.find((k) => k.match.test(alert));
  if (!alert || !c) throw new Error("The alert is empty or says nothing to diagnose.");
  const sentBack = /diagnosis\.md misses/.test(call.prompt);
  const why = String(call.inputs.rediagnoseReason ?? "").trim();
  const cause = why ? `Revised after the engineer's reason (${why}): the network between the services drops packets, not ${c.cause.charAt(0).toLowerCase()}${c.cause.slice(1)}` : c.cause;
  const omit = c.omit === "always" || (c.omit === "once" && !sentBack);
  const body = [
    "## Probable cause",
    "",
    cause,
    "",
    "## Affected services",
    "",
    ...c.services.map((s) => `- ${s}`),
    "",
    ...(omit ? [] : [`Severity: ${c.severity}`, ""]),
  ].join("\n");
  await call.files.write("/diagnosis.md", enc(body));
  return { outputs: {}, summary: omit ? "Diagnosis without a severity." : `Diagnosis, ${c.severity}.` };
}

export async function Postmortem(call: Call) {
  const diagnosis = await text(call.files.read("/diagnosis.md"));
  const actions = String(call.inputs.mitigation?.actions ?? "");
  const body = [
    "# Postmortem (draft)",
    "",
    "## Alert",
    "",
    String(call.inputs.alert ?? ""),
    "",
    "## Diagnosis",
    "",
    diagnosis.replace(/^## /gm, "### "),
    "## Mitigation",
    "",
    actions,
    "",
  ].join("\n");
  await call.files.write("/postmortem.md", enc(body));
  return { outputs: {}, summary: "Postmortem drafted." };
}
