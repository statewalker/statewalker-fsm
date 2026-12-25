type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const text = async (chunks: AsyncIterable<Uint8Array>) => {
  let s = "";
  const d = new TextDecoder();
  try { for await (const c of chunks) s += d.decode(c, { stream: true }); } catch { return ""; }
  return s;
};
const put = (call: Call, p: string, s: string) => call.files.write(p, [new TextEncoder().encode(s)]);

// The stand-in's judgments, keyed by the alert text exactly.
// first: the first diagnosis; revised: after a rediagnosis reason; bad: first attempts missing the severity line.
const table: Record<string, { cause: string; services: string[]; sev: string; revised?: { cause: string; services: string[]; sev: string }; badFirst?: number; pmBad?: number }> = {
  "disk-full on log-host-3": { cause: "The log volume on log-host-3 filled up; log rotation stopped.", services: ["log-host-3"], sev: "SEV3" },
  "checkout-api 5xx rate 40%": { cause: "A bad deploy of checkout-api returns 500 on payment calls.", services: ["checkout-api", "payments"], sev: "SEV1", pmBad: 1 },
  "search latency p99 2s": {
    cause: "Slow disk on the search database host.", services: ["search-db"], sev: "SEV3",
    revised: { cause: "The search cache was flushed by the morning deploy; every query hits the index.", services: ["search-api", "search-cache"], sev: "SEV2" },
  },
  "queue backlog on orders": { cause: "The orders consumer is stuck on a poison message.", services: ["orders-consumer", "orders"], sev: "SEV2", badFirst: 1 },
  "garbled ### alert": { cause: "Unclear.", services: [], sev: "SEV3", badFirst: 99 },
  "cpu spike on worker-7": { cause: "A runaway batch job on worker-7.", services: ["worker-7"], sev: "SEV3" },
  "checkout is down for all customers: checkout-api returns HTTP 500 on every request since deploy v42 at 09:10": {
    cause: "Deploy v42 of checkout-api broke every request.", services: ["checkout-api"], sev: "SEV1",
    revised: { cause: "The payments provider times out; checkout-api turns the timeouts into 500s.", services: ["checkout-api", "payments-gateway"], sev: "SEV1" },
  },
  "billing export failed": { cause: "The billing export job lost its database credentials.", services: ["billing-export"], sev: "SEV2", pmBad: 99 },
};

export async function Diagnose(call: Call) {
  const alert = String(call.inputs.alert ?? "");
  if (!alert.trim()) throw new Error("The alert is empty: nothing to diagnose.");
  const row = table[alert] ?? { cause: "Unknown: the alert names no cause.", services: [], sev: "SEV3" };
  const previous = await text(call.files.read("/diagnosis.md"));
  const attempt = (/Attempt: (\d+)/.exec(previous)?.[1] ? Number(/Attempt: (\d+)/.exec(previous)![1]) : 0) + 1;
  const reason: string | undefined = call.inputs.rediagnoseReason;
  const use = reason && row.revised ? row.revised : row;
  const bad = attempt <= (row.badFirst ?? 0);
  const body = [
    "## Probable cause",
    use.cause + (reason ? ` (Revised after: ${reason})` : ""),
    "",
    "## Affected services",
    ...(use.services.length ? use.services.map((s) => `- ${s}`) : ["- unknown (assumption: none named in the alert)"]),
    "",
    ...(bad ? [] : [`Severity: ${use.sev}`, ""]),
    `Attempt: ${attempt}`,
    "",
  ].join("\n");
  await put(call, "/diagnosis.md", body);
  return { outputs: {}, summary: bad ? "A diagnosis without a severity." : `Diagnosed ${use.sev}.` };
}

export async function Postmortem(call: Call) {
  const alert = String(call.inputs.alert ?? "");
  const row = table[alert];
  const diagnosis = await text(call.files.read("/diagnosis.md"));
  const previous = await text(call.files.read("/postmortem.md"));
  const draft = (/Draft: (\d+)/.exec(previous)?.[1] ? Number(/Draft: (\d+)/.exec(previous)![1]) : 0) + 1;
  const bad = draft <= (row?.pmBad ?? 0);
  const cause = /## Probable cause\n(.*)/.exec(diagnosis)?.[1] ?? "see diagnosis.md";
  const body = [
    "# Postmortem",
    "",
    "## Alert",
    alert,
    "",
    "## Diagnosis",
    cause,
    "",
    ...(bad ? [] : ["## Mitigation", String(call.inputs.mitigation?.actions ?? ""), ""]),
    "## Follow-up",
    "- Open question: confirm the root cause (assumption until verified).",
    "",
    `Draft: ${draft}`,
    "",
  ].join("\n");
  await put(call, "/postmortem.md", body);
  return { outputs: {}, summary: bad ? "A postmortem without its mitigation section." : "Postmortem drafted." };
}
