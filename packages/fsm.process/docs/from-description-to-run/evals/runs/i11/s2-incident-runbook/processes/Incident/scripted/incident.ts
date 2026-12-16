// Scripted stand-ins for the two agent states. Their judgments are keyed by the alert text (the
// input the real agent reads): each test alert stands for one kind of case.
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const enc = (s: string) => [new TextEncoder().encode(s)];
const text = async (chunks: AsyncIterable<Uint8Array>) => {
  let s = "";
  const d = new TextDecoder();
  for await (const c of chunks) s += d.decode(c, { stream: true });
  return s;
};
const readOr = async (call: Call, p: string) => {
  try {
    return await text(call.files.read(p));
  } catch {
    return "";
  }
};
const previousReason = (call: Call) => /## How the previous visit ended\n\n(.*)/.exec(call.prompt)?.[1];

type Case = { sev: string; cause: string; services: string[]; diagnosis?: "wrongOnce" | "alwaysWrong" | "unchangedOnce"; postmortem?: "wrongOnce" | "alwaysWrong" };
const CASES: Record<string, Case> = {
  "checkout-api: HTTP 5xx rate 12% for 5 minutes": { sev: "SEV2", cause: "The checkout-api deploy v412 exhausts its database connection pool.", services: ["checkout-api", "cart"] },
  "payments-db: primary unreachable, failover did not complete": { sev: "SEV1", cause: "The payments-db primary lost its disk and the replica was not promoted.", services: ["payments-db", "payments-api", "checkout-api"] },
  "log-archive: disk usage 85% on node la-3": { sev: "SEV3", cause: "Log rotation on la-3 stopped after a config change.", services: ["log-archive"] },
  "search-api: p99 latency 4.2s for 10 minutes": { sev: "SEV2", cause: "A slow query on the search index after a reindex.", services: ["search-api"], diagnosis: "wrongOnce" },
  "billing-api: 502 from upstream for 3 minutes": { sev: "SEV2", cause: "The billing-api upstream pool is saturated.", services: ["billing-api"], diagnosis: "unchangedOnce" },
  "cache-tier: eviction storm, hit rate 3%": { sev: "SEV2", cause: "Unknown.", services: ["cache-tier"], diagnosis: "alwaysWrong" },
  "orders-queue: backlog 40k messages for 20 minutes": { sev: "SEV2", cause: "The orders consumer crashed on a malformed message.", services: ["orders-queue", "orders-worker"], postmortem: "wrongOnce" },
  "edge-proxy: TLS handshake failures 30%": { sev: "SEV2", cause: "An expired intermediate certificate on half the edge nodes.", services: ["edge-proxy"], postmortem: "alwaysWrong" },
};
const generic = (alert: string): Case => ({ sev: "SEV2", cause: `The alert "${alert}" points to a degraded service.`, services: [alert.split(":")[0].trim() || "unknown"] });

export async function Diagnose(call: Call) {
  const alert = String(call.inputs.alert ?? "");
  if (!/[a-z]{2}/i.test(alert)) throw new Error("The alert has no readable content.");
  const c = CASES[alert] ?? generic(alert);
  const retried = previousReason(call) !== undefined && !call.inputs.rediagnoseReason;
  const wrong = c.diagnosis === "alwaysWrong" || (c.diagnosis === "wrongOnce" && !retried);
  const reason = call.inputs.rediagnoseReason as string | undefined;
  const previous = reason ? await readOr(call, "/diagnosis.md") : "";
  const revision = reason ? (previous.match(/^Revision \d+/gm)?.length ?? 0) + 1 : 0;
  if (reason && c.diagnosis === "unchangedOnce" && !/unchanged/.test(previousReason(call) ?? "") && previous) {
    await call.files.write("/diagnosis.md", enc(previous)); // the same diagnosis again: the trigger must see no revision
    return { outputs: {}, summary: "diagnosis unchanged" };
  }
  const cause = reason
    ? `Revision ${revision}: the engineer reports "${reason}", so the cause is more likely a dependency of ${c.services[0]} than ${c.services[0]} itself.`
    : c.cause;
  const body = [
    "# Diagnosis",
    "",
    ...(wrong ? [] : [`Severity: ${c.sev}`, ""]),
    "## Probable cause",
    "",
    cause,
    "",
    "## Affected services",
    "",
    ...c.services.map((s) => `- ${s}`),
    "",
  ].join("\n");
  await call.files.write("/diagnosis.md", enc(body));
  return { outputs: {}, summary: wrong ? "diagnosis without a severity" : `diagnosis ${c.sev}${revision ? ` revision ${revision}` : ""}` };
}

export async function Postmortem(call: Call) {
  const alert = String(call.inputs.alert ?? "");
  const c = CASES[alert] ?? generic(alert);
  const retried = previousReason(call) !== undefined;
  const wrong = c.postmortem === "alwaysWrong" || (c.postmortem === "wrongOnce" && !retried);
  const diagnosis = await readOr(call, "/diagnosis.md");
  const sev = /Severity:\s*(SEV[1-3])/.exec(diagnosis)?.[1] ?? c.sev;
  const cause = /## Probable cause\n\n([\s\S]*?)\n\n##/.exec(diagnosis)?.[1] ?? c.cause;
  const actions = String(call.inputs.mitigation?.actions ?? "");
  const body = [
    "# Postmortem",
    "",
    `Severity: ${sev}`,
    "",
    "## Alert",
    "",
    alert,
    "",
    "## Cause",
    "",
    cause,
    "",
    ...(wrong ? [] : ["## Mitigation", "", actions, ""]),
  ].join("\n");
  await call.files.write("/postmortem.md", enc(body));
  return { outputs: {}, summary: wrong ? "postmortem without mitigation" : "postmortem drafted" };
}
