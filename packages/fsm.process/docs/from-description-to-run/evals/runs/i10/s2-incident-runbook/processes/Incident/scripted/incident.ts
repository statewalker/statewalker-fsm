// Scripted stand-ins for the Incident runbook's agent states. Their judgments are tables keyed by the
// exact alert text (Diagnose) or mitigation notes (Postmortem), the inputs the real agent also reads.
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: {
    read(p: string): AsyncIterable<Uint8Array>;
    write(p: string, c: Iterable<Uint8Array>): Promise<void>;
  };
};
const enc = (s: string) => [new TextEncoder().encode(s)];
async function readFile(call: Call, p: string): Promise<string | undefined> {
  try {
    let s = "";
    const d = new TextDecoder();
    for await (const c of call.files.read(p)) s += d.decode(c, { stream: true });
    return s;
  } catch {
    return undefined;
  }
}

type Case = { severity: string; cause: string; services: string[]; wrongOnce?: boolean; neverUsable?: boolean };
const ALERTS: Record<string, Case> = {
  "checkout-api: HTTP 5xx rate 98% in all regions for 10 minutes; no orders are completing.": {
    severity: "SEV1",
    cause: "The checkout-api deploy at the start of the alert window fails every request to the payment provider.",
    services: ["checkout-api: almost every request fails", "orders: no order completes"],
  },
  "search-api: p99 latency 4.2s (threshold 1s) in eu-west for 20 minutes; results are still served.": {
    severity: "SEV2",
    cause: "The search index in eu-west is rebuilding and queries fall back to the slow path.",
    services: ["search-api (eu-west): slow but serving"],
  },
  "reports-worker: disk usage 86% on reports-db-2 (threshold 85%).": {
    severity: "SEV3",
    cause: "Report exports are piling up on reports-db-2; no cleanup job ran this week.",
    services: ["reports-db-2: disk filling, no user impact yet"],
  },
  "billing-api: error rate 12% on POST /invoices for 15 minutes.": {
    severity: "SEV2",
    cause: "A schema migration locked the invoices table; writes time out.",
    services: ["billing-api: invoice creation partly failing"],
    wrongOnce: true,
  },
  "metrics-gateway: alert fired with no labels and value NaN.": {
    severity: "SEV?",
    cause: "The alert carries no labels and no value; the gateway itself may be broken.",
    services: ["metrics-gateway: unknown"],
    neverUsable: true,
  },
};

function diagnosis(severity: string, cause: string, services: string[] | undefined) {
  return [
    "# Diagnosis",
    "",
    `Severity: ${severity}`,
    "",
    "## Probable cause",
    "",
    cause,
    ...(services ? ["", "## Affected services", "", ...services.map((s) => `- ${s}`)] : []),
    "",
  ].join("\n");
}

export async function Diagnose(call: Call) {
  const alert = String(call.inputs.alert ?? "").trim();
  if (!/[a-z]{3,}/i.test(alert)) throw new Error("The alert has no readable text.");
  const c: Case = ALERTS[alert] ?? {
    severity: "SEV2",
    cause: "The alert points at a degraded service; the cause is not named in the alert.",
    services: [alert.split(":")[0] + ": degraded"],
  };
  const previous = await readFile(call, "/diagnosis.md");
  const reason = call.inputs.rediagnoseReason as string | undefined;
  let cause = c.cause;
  if (reason && previous) {
    const rev = Number(/Revision (\d+)/.exec(previous)?.[1] ?? 0) + 1;
    cause = `Revision ${rev}, after the engineer's reason ("${reason}"): ${reason.replace(/\.$/, "")} points away from the first finding; ${c.cause}`;
  }
  const missingServices = c.wrongOnce && !previous;
  await call.files.write("/diagnosis.md", enc(diagnosis(c.severity, cause, missingServices ? undefined : c.services)));
  return { outputs: { severity: c.severity }, summary: `Diagnosed ${c.severity}.` };
}

// Postmortem judgments keyed by the exact mitigation notes.
const NOTES: Record<string, "wrongOnce" | "never"> = {
  "Restarted the search-api pods in eu-west; latency back under 1s.": "wrongOnce",
  "Did what the runbook says.": "never",
};

export async function Postmortem(call: Call) {
  const actions = String(call.inputs.mitigation?.actions ?? "");
  const diag = (await readFile(call, "/diagnosis.md")) ?? "";
  const severity = /Severity:\s*(SEV[1-3])/.exec(diag)?.[1] ?? "SEV2";
  const cause = /## Probable cause\s+([^#]+)/.exec(diag)?.[1].trim() ?? "See the diagnosis.";
  const previous = await readFile(call, "/postmortem.md");
  const judgment = NOTES[actions];
  const followUps = !(judgment === "never" || (judgment === "wrongOnce" && !previous));
  const text = [
    `# Postmortem: ${String(call.inputs.alert ?? "").split(":")[0]} incident`,
    "",
    `Severity: ${severity}`,
    "",
    "## Summary",
    "",
    `Monitoring raised: ${call.inputs.alert}`,
    "",
    "## Root cause",
    "",
    cause,
    "",
    "## Mitigation",
    "",
    actions,
    ...(followUps ? ["", "## Follow-up actions", "", "- Add an alert on the cause before it reaches users."] : []),
    "",
  ].join("\n");
  await call.files.write("/postmortem.md", enc(text));
  return { outputs: {}, summary: followUps ? "Drafted the postmortem." : "Drafted a postmortem without follow-ups." };
}
