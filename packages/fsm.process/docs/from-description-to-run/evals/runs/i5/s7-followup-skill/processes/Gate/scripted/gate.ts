// Stand-ins for Gate's agent states. The reviewer attacks what the issue and its risk name; the
// judge applies the rubric to the findings; the lane's fix yields a new head per pass.
type Call = { prompt: string; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const enc = (s: string) => [new TextEncoder().encode(s)];
const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};
type Finding = { id: string; title: string; claimedSeverity: string; failsOpen: boolean; belowGate: boolean; evidence: string; productionPath: boolean; grantsAuthority?: boolean; needsHuman?: boolean };

export async function Review(call: Call) {
  const pass = (input(call.prompt, "pass") as number | undefined) ?? 1;
  const head = input(call.prompt, "headSha") as string;
  const issue = (input(call.prompt, "issue") as { body?: string; title?: string } | undefined) ?? {};
  const body = `${issue.title ?? ""} ${issue.body ?? ""}`;
  const risk = (input(call.prompt, "risk") as string | undefined) ?? "";
  if (/private submodule/i.test(body)) throw new Error("cannot clone the private submodule");
  const findings: Finding[] = [];
  if (/stubborn/i.test(body))
    findings.push({ id: "F1", title: "cached sessions survive revocation", claimedSeverity: "critical", failsOpen: true, belowGate: false, evidence: "edge cache still serves the session", productionPath: true, grantsAuthority: true });
  else if (pass === 1 && /handler directly/i.test(body))
    findings.push({ id: "F1", title: "test calls the handler directly", claimedSeverity: "medium", failsOpen: false, belowGate: false, evidence: "no request goes through the transport", productionPath: false });
  else if (pass === 1 && /anonymous|does not check the caller/i.test(body))
    findings.push({ id: "F1", title: "anonymous callers get admin tokens", claimedSeverity: "medium", failsOpen: true, belowGate: false, evidence: "responses are unreadable but the route answers", productionPath: true, grantsAuthority: true });
  else if (pass === 1 && /fails open/i.test(body))
    findings.push({ id: "F1", title: "missing config allows every origin", claimedSeverity: "low", failsOpen: true, belowGate: true, evidence: "loader returns * when the file is missing", productionPath: true });
  else if (pass === 1 && /production deploy/i.test(`${body} ${risk}`))
    findings.push({ id: "F1", title: "migration runs on the production deploy", claimedSeverity: "high", failsOpen: false, belowGate: false, evidence: "no rollback", productionPath: true, needsHuman: true });
  const lines = findings.map((f) => `${f.id} | ${f.claimedSeverity} | ${f.evidence}${f.belowGate ? " (below the gate)" : ""}${f.failsOpen ? " (fails open)" : ""}`);
  await call.files.write("/review.md", enc(`Pass ${pass} at ${head}\n${lines.join("\n") || "No findings."}\n`));
  return { outputs: { findings, reviewedPass: pass, reviewedSha: head }, summary: `${findings.length} findings` };
}

export async function Judge(call: Call) {
  const pass = (input(call.prompt, "pass") as number | undefined) ?? 1;
  const findings = (input(call.prompt, "findings") as Finding[] | undefined) ?? [];
  const judged = findings.map((f) => {
    if (f.needsHuman) return { ...f, severity: "high", reason: "only a human can approve a production deploy" };
    if (f.grantsAuthority) return { ...f, severity: "critical", reason: "class d: newly grants authority" };
    if (!f.productionPath) return { ...f, severity: "medium", reason: "the test skips the production path: not evidence" };
    if (f.belowGate && f.failsOpen) return { ...f, severity: "high", reason: "below the gate but fails open: upgraded" };
    return { ...f, severity: f.claimedSeverity, reason: "as claimed" };
  });
  const decision = judged.some((f) => f.needsHuman)
    ? "waitingOnHuman"
    : judged.some((f) => f.severity === "critical")
      ? "fixThenReverify"
      : judged.some((f) => !f.productionPath)
        ? "reverify"
        : judged.some((f) => f.severity === "high")
          ? "fixThenMerge"
          : "merge";
  const fixes = judged
    .filter((f) => f.severity === "critical" || f.severity === "high")
    .filter(() => decision === "fixThenMerge" || decision === "fixThenReverify")
    .map((f) => ({ id: f.id, severity: f.severity, row: `| ${f.id} ${f.title} | ${f.severity} | fix in pass ${pass} |`, gateLine: `<!-- gate: pass=${pass} finding=${f.id} severity=${f.severity} -->` }));
  const md = [
    `# Verdict, pass ${pass}`,
    ...judged.map((f) => `- ${f.id} ${f.title}: ${f.severity} (${f.reason})`),
    ...fixes.map((f) => `${f.row}\n${f.gateLine}`),
    `Decision: ${decision}`,
    "",
  ].join("\n");
  await call.files.write("/verdict.md", enc(md));
  return { outputs: { decision, judgedPass: pass, fixes }, summary: decision };
}

export async function Fix(call: Call) {
  const pass = (input(call.prompt, "pass") as number | undefined) ?? 1;
  const head = input(call.prompt, "headSha") as string;
  return { outputs: { fixedSha: `${head.replace(/-\d+$/, "")}-${pass + 1}`, fixedPass: pass }, summary: "fixed" };
}
