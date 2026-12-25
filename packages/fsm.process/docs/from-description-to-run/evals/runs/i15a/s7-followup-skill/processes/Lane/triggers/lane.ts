import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
const parse = (v: unknown) => (typeof v === "string" && "[{".includes(v.trim().charAt(0)) ? JSON.parse(v) : v);
const safe = (v: unknown) => { try { return parse(v); } catch { return undefined; } };
const HEX = /^[0-9a-f]{40}$/;
const SEVERITIES = ["critical", "high", "medium", "low", "below-gate"];
const sha = (v: unknown) => String(v ?? "").replace(/["'\s]/g, "").toLowerCase();
const slug = (repo: string) => repo.replace(/[^a-zA-Z0-9]+/g, "-");
// Problems of a handback, as a list (never an event).
const handbackProblems = (h: any, ticket: string): string[] => {
  const p: string[] = [];
  if (!h || typeof h !== "object") return ["handback is not a JSON object"];
  if (!Number.isInteger(Number(h.pr)) || Number(h.pr) <= 0) p.push("handback.pr is not a pull request number");
  if (!HEX.test(sha(h.headSha))) p.push("handback.headSha is not a 40-hex SHA");
  if (String(h.ticket ?? "").trim() !== ticket) p.push(`handback.ticket is not ${ticket}`);
  if (String(h.ci ?? "").trim().toLowerCase() !== "green") p.push(`CI on ${sha(h.headSha) || "the head"} reads ${h.ci ?? "nothing"}: make it green (re-run only the failed jobs of a flake) and hand back again`);
  return p;
};
const verdictProblems = (v: any, findings: any[]): string[] => {
  const p: string[] = [];
  if (!v || typeof v !== "object") return ["verdict is not a JSON object"];
  if (!["merge", "reverify", "waitingOnHuman"].includes(v.decision)) p.push("verdict.decision is not merge, reverify or waitingOnHuman");
  const judged = Array.isArray(v.findings) ? v.findings : [];
  if (judged.length !== findings.length) p.push(`verdict.findings judges ${judged.length} of the reviewer's ${findings.length} findings`);
  for (const f of judged) if (!SEVERITIES.includes(f?.severity) || !String(f?.reason ?? "").trim()) p.push(`finding "${f?.title}" lacks a severity (${SEVERITIES.join(", ")}) or a reason`);
  const critical = judged.filter((f: any) => f?.severity === "critical");
  if (v.decision === "merge" && critical.length) p.push(`a critical finding is open (${critical.map((f: any) => f.title).join("; ")}): decide reverify or waitingOnHuman`);
  if (v.decision === "reverify" && !critical.length) p.push("reverify needs a critical finding");
  if (v.decision === "merge" && !String(v.record ?? "").trim()) p.push("verdict.record (the record to post) is empty");
  for (const x of Array.isArray(v.fixes) ? v.fixes : []) if (!String(x?.row ?? "").trim() || !/^<!-- gate: .+ -->$/.test(String(x?.gateLine ?? "").trim())) p.push(`fix "${x?.finding}" lacks its record row or its <!-- gate: ... --> line`);
  if (v.decision === "waitingOnHuman" && !String(v.steps ?? "").trim()) p.push("waitingOnHuman needs the human's exact steps");
  return p;
};
const target = (kind: unknown, current: any, pr: any) => (kind === "release" ? `${pr?.repo}#${pr?.pr}` : current?.ref);

export const Prepare = observe({ watch: ["file:/release.md", "var:deferredBugs", "var:packages", "var:newPackages", "var:tries"] }, (d) => {
  const md = d.get("file:/release.md") as string | undefined;
  if (!md || d.get("var:packages") === undefined) return undefined;
  const p: string[] = [];
  for (const h of ["## Version pull request", "## Publish job", "## First publish"]) if (!md.split("\n").some((l) => l.trim() === h)) p.push(`release.md lacks the line "${h}"`);
  const pk = safe(d.get("var:packages")), np = safe(d.get("var:newPackages")), db = safe(d.get("var:deferredBugs"));
  if (!Array.isArray(pk) || !pk.length) p.push("packages is not a non-empty JSON array");
  if (!Array.isArray(np) || np.some((x: string) => !(pk ?? []).includes(x))) p.push("newPackages is not a JSON array of packages");
  if (!Array.isArray(db)) p.push("deferredBugs is not a JSON array");
  const tries = (d.get("var:tries") as number | undefined) ?? 0;
  if (p.length) return tries >= 2 ? { event: "checkFailed", assign: { releaseStatus: "not reached", tries: 0 } } : { event: "recheck", facts: { reason: `Check: ${p.join("; ")}.` }, assign: { tries: tries + 1 } };
  return { event: "prepared", assign: { position: 0, tries: 0, merged: [], waiting: [], restSetAside: [], releaseStatus: "not reached", packageList: pk, newPackageList: np } };
});

export const Pick = observe({ watch: ["var:position", "var:issues"] }, (d) => {
  const pos = d.get("var:position") as number | undefined;
  const issues = (d.get("var:issues") as unknown[] | undefined) ?? [];
  if (pos === undefined) return undefined;
  return pos < issues.length ? { event: "next", assign: { current: issues[pos], kind: "issue", tries: 0 } } : { event: "allDone", assign: { kind: "release", tries: 0 } };
});

export const Fix = observe({ watch: ["var:handback", "var:current", "var:tries"] }, (d) => {
  if (d.get("var:handback") === undefined) return undefined;
  const cur = d.get("var:current") as { ref: string };
  const h = safe(d.get("var:handback"));
  const p = handbackProblems(h, cur.ref);
  const tries = (d.get("var:tries") as number | undefined) ?? 0;
  if (p.length) return tries >= 2 ? { event: "checkFailed", assign: { tries: 0, held: { target: cur.ref, pr: h?.pr, why: `the lane could not hand back a pull request with green CI: ${p.join("; ")}` } } } : { event: "recheck", facts: { reason: `Check: ${p.join("; ")}.` }, assign: { tries: tries + 1 } };
  return { event: "handedBack", assign: { prInfo: { repo: h.repo, pr: Number(h.pr), headSha: sha(h.headSha), ticket: cur.ref }, pass: 1, reviewedSha: "", records: [], tries: 0 } };
});

export const WaitLower = observe({ watch: ["shared:/done/*", "var:after"] }, (d) => {
  const after = (d.get("var:after") as string[] | undefined) ?? [];
  const names = d.list("shared:/done").map((x: { name: string }) => x.name);
  const found = after.map((r) => names.find((n: string) => n.startsWith(`${slug(r)}--`)));
  if (found.some((f) => !f)) return undefined;
  const missing = after.filter((_, i) => !String(found[i]).endsWith("--released.json"));
  return missing.length ? { event: "lowerMissing", assign: { lowerMissing: missing } } : "lowerDone";
});

export const GoOn = observe({ watch: ["form:goOn"] }, (d) => {
  const r = d.get("form:goOn") as Request | undefined;
  if (r?.status === "declined") return { event: "stop", assign: { goOnAnswer: "declined", releaseStatus: "not reached" } };
  const c = r?.status === "answered" ? r.answer?.value?.choice : undefined;
  if (!c) return undefined;
  return c === "go" ? { event: "goOn", assign: { goOnAnswer: "go" } } : { event: "stop", assign: { goOnAnswer: "stop", releaseStatus: "not reached" } };
});

export const VersionPr = observe({ watch: ["var:handback", "var:tries", "var:repo", "var:kind"] }, (d) => {
  if (d.get("var:handback") === undefined) return undefined;
  const h = safe(d.get("var:handback"));
  const p = handbackProblems(h, "version packages");
  const tries = (d.get("var:tries") as number | undefined) ?? 0;
  if (p.length) return tries >= 2 ? { event: "checkFailed", assign: { tries: 0, held: { target: `${d.get("var:repo")}#${h?.pr}`, pr: h?.pr, why: `the version pull request has no green CI: ${p.join("; ")}`, release: "held at the gate" } } } : { event: "recheck", facts: { reason: `Check: ${p.join("; ")}.` }, assign: { tries: tries + 1 } };
  return { event: "handedBack", assign: { prInfo: { repo: h.repo, pr: Number(h.pr), headSha: sha(h.headSha), ticket: "version packages" }, pass: 1, reviewedSha: "", records: [], tries: 0 } };
});

export const Review = observe({ watch: ["var:findings", "var:reviewedHead", "var:prInfo", "var:tries", "var:kind", "var:current"] }, (d) => {
  if (d.get("var:findings") === undefined) return undefined;
  const pr = d.get("var:prInfo") as { headSha: string };
  const f = safe(d.get("var:findings"));
  const p: string[] = [];
  if (!Array.isArray(f)) p.push("findings is not a JSON array");
  else for (const x of f) if (!String(x?.title ?? "").trim() || !SEVERITIES.includes(x?.proposed)) p.push(`a finding lacks a title or a proposed severity (${SEVERITIES.join(", ")})`);
  if (sha(d.get("var:reviewedHead")) !== pr.headSha) p.push(`reviewedHead is not the pull request's head ${pr.headSha}`);
  const tries = (d.get("var:tries") as number | undefined) ?? 0;
  if (p.length) return tries >= 2 ? { event: "checkFailed", assign: { tries: 0, held: { target: target(d.get("var:kind"), d.get("var:current"), pr), why: `the review could not be completed: ${p.join("; ")}`, release: "held at the gate" } } } : { event: "recheck", facts: { reason: `Check: ${p.join("; ")}.` }, assign: { tries: tries + 1 } };
  return { event: "reviewed", assign: { findingList: f, reviewedSha: pr.headSha, tries: 0 } };
});

export const Judge = observe({ watch: ["var:verdict", "var:findingList", "var:pass", "var:records", "var:tries", "var:kind", "var:current", "var:prInfo"] }, (d) => {
  if (d.get("var:verdict") === undefined) return undefined;
  const v = safe(d.get("var:verdict"));
  const findings = (d.get("var:findingList") as any[]) ?? [];
  const pass = (d.get("var:pass") as number | undefined) ?? 1;
  const tries = (d.get("var:tries") as number | undefined) ?? 0;
  const t = target(d.get("var:kind"), d.get("var:current"), d.get("var:prInfo"));
  const p = verdictProblems(v, findings);
  if (p.length) return tries >= 2 ? { event: "checkFailed", assign: { tries: 0, verdictObj: v ?? {}, held: { target: t, why: `the gate's verdict failed its check three times: ${p.join("; ")}`, release: "held at the gate" } } } : { event: "recheck", facts: { reason: `Check: ${p.join("; ")}.` }, assign: { tries: tries + 1 } };
  const critical = (v.findings as any[]).filter((f) => f.severity === "critical").map((f) => f.title);
  if (v.decision === "merge") return { event: "merge", assign: { verdictObj: v, tries: 0 } };
  if (v.decision === "reverify" && pass >= 3) return { event: "waitingOnHuman", assign: { verdictObj: v, held: { target: t, why: `a critical finding is still open after three passes: ${critical.join("; ")}`, steps: v.steps ?? "", release: "held at the gate" } } };
  if (v.decision === "reverify") return { event: "reverify", facts: { reason: `Critical, fix and re-verify: ${critical.join("; ")}` }, assign: { verdictObj: v, pass: pass + 1, records: [...((d.get("var:records") as any[]) ?? []), v], tries: 0 } };
  return { event: "waitingOnHuman", assign: { verdictObj: v, held: { target: t, why: String(v.why ?? (critical.length ? `critical: ${critical.join("; ")}` : "the gate needs a human")), steps: v.steps, release: "held at the gate" } } };
});

export const GateFix = observe({ watch: ["var:fixHead", "var:prInfo", "var:tries", "var:kind", "var:current"] }, (d) => {
  if (d.get("var:fixHead") === undefined) return undefined;
  const pr = d.get("var:prInfo") as { repo: string; pr: number; headSha: string; ticket: string };
  const h = safe(d.get("var:fixHead"));
  const p: string[] = [];
  if (!HEX.test(sha(h?.headSha))) p.push("fixHead.headSha is not a 40-hex SHA");
  else if (sha(h.headSha) === pr.headSha) p.push(`fixHead.headSha is the reviewed head ${pr.headSha}: push the fix`);
  if (String(h?.ci ?? "").toLowerCase() !== "green") p.push(`CI on the fix head reads ${h?.ci ?? "nothing"}: make it green`);
  const tries = (d.get("var:tries") as number | undefined) ?? 0;
  if (p.length) return tries >= 2 ? { event: "checkFailed", assign: { tries: 0, held: { target: target(d.get("var:kind"), d.get("var:current"), pr), why: `the critical fix did not reach green CI: ${p.join("; ")}`, release: "held at the gate" } } } : { event: "recheck", facts: { reason: `Check: ${p.join("; ")}.` }, assign: { tries: tries + 1 } };
  return { event: "fixed", assign: { prInfo: { ...pr, headSha: sha(h.headSha) }, tries: 0 } };
});

export const AfterGate = observe({ watch: ["var:kind", "var:newPackages", "var:prInfo"] }, (d) => {
  const kind = d.get("var:kind");
  if (kind === "issue") return "landIssue";
  const np = (safe(d.get("var:newPackages")) as string[] | undefined) ?? [];
  const pr = d.get("var:prInfo") as { repo: string; pr: number };
  return np.length ? { event: "newPackage", assign: { held: { target: `${pr.repo}#${pr.pr}`, why: `first publish of ${np.join(", ")}`, release: "first publish needed" } } } : "landRelease";
});

export const Land = observe({ watch: ["var:landed", "var:prInfo", "var:current", "var:position", "var:merged", "var:verdictObj", "var:records"] }, (d) => {
  if (d.get("var:landed") === undefined) return undefined;
  const l = safe(d.get("var:landed"));
  const pr = d.get("var:prInfo") as { pr: number; headSha: string };
  const cur = d.get("var:current") as { ref: string };
  const v = (d.get("var:verdictObj") as any) ?? {};
  const p: string[] = [];
  if (l?.merged !== true) p.push("landed.merged is not true");
  if (!HEX.test(sha(l?.sha))) p.push("landed.sha is not a 40-hex SHA");
  else if (!(v.fixes ?? []).length && sha(l.sha) !== pr.headSha) p.push(`merged ${sha(l.sha)}, not the gated head ${pr.headSha}`);
  if (l?.recordPosted !== true) p.push("landed.recordPosted is not true");
  if (l?.closed !== true) p.push("landed.closed is not true");
  const oos = [v, ...((d.get("var:records") as any[]) ?? [])].flatMap((x) => x?.outOfScope ?? []).length;
  if (!Array.isArray(l?.filed) || l.filed.length < oos) p.push(`filed ${l?.filed?.length ?? 0} of ${oos} out-of-scope findings`);
  if (p.length) return { event: "checkFailed", assign: { held: { target: cur.ref, pr: pr.pr, why: `the landing is incomplete: ${p.join("; ")}` } } };
  const merged = (d.get("var:merged") as any[]) ?? [];
  return { event: "landed", assign: { position: ((d.get("var:position") as number) ?? 0) + 1, merged: [...merged, { ref: cur.ref, pr: pr.pr, sha: sha(l.sha), fixed: l.fixed ?? [], filed: l.filed ?? [] }] } };
});

export const Release = observe({ watch: ["var:release", "var:packageList", "var:prInfo"] }, (d) => {
  if (d.get("var:release") === undefined) return undefined;
  const r = safe(d.get("var:release"));
  const pk = (d.get("var:packageList") as string[]) ?? [];
  const pr = d.get("var:prInfo") as { repo: string; pr: number };
  const nf = Array.isArray(r?.notFound) ? r.notFound : [];
  if (r?.merged === true && r.job === "success" && !nf.length && pk.every((p) => r.versions?.[p])) return { event: "released", assign: { releaseStatus: "released", releaseInfo: r } };
  const tc = String(r?.trustComment ?? "");
  if (r?.merged === true && nf.length && /npm trust github/.test(tc) && /re-run the failed publish job/i.test(tc)) return { event: "trustMissing", assign: { releaseStatus: "trust missing", releaseInfo: { ...r, steps: tc, target: `${pr.repo}#${pr.pr}` } } };
  return { event: "checkFailed", assign: { releaseStatus: "not confirmed", releaseInfo: r ?? {} } };
});

export const Park = observe({ watch: ["var:parked", "var:held", "var:waiting", "var:kind"] }, (d) => {
  if (d.get("var:parked") === undefined) return undefined;
  const p = safe(d.get("var:parked"));
  const held = d.get("var:held") as { target: string; why: string; release?: string };
  const ok = p && String(p.target ?? "").trim() === held.target && /^Waiting on human:/.test(String(p.comment ?? "").trim());
  const status = d.get("var:kind") === "release" ? { releaseStatus: held.release ?? "held at the gate" } : {};
  if (!ok) return { event: "checkFailed", assign: { ...status } };
  return { event: "parked", assign: { waiting: [...((d.get("var:waiting") as any[]) ?? []), { target: held.target, why: held.why, comment: String(p.comment).trim() }], ...status } };
});

export const AfterPark = observe({ watch: ["var:kind"] }, (d) => (d.get("var:kind") === "release" ? "releaseHeld" : "issueHeld"));

export const BranchAsk = observe({ watch: ["form:branch", "var:branch", "var:position", "var:issues"] }, (d) => {
  const r = d.get("form:branch") as Request | undefined;
  const issues = (d.get("var:issues") as { ref: string }[]) ?? [];
  const pos = (d.get("var:position") as number) ?? 0;
  if (r?.status === "declined") return { event: "setAsideRest", assign: { restSetAside: issues.slice(pos + 1).map((i) => i.ref), note: "" } };
  if (r?.status !== "answered") return undefined;
  const b = String(r.answer?.value?.branch ?? "").trim();
  const old = String(d.get("var:branch") ?? "");
  if (!b || b === old) return { event: "unusable", assign: { note: `Give a branch name other than ${old}: a pull request is left open on it.` } };
  return { event: "branchGiven", assign: { branch: b, position: pos + 1, note: "" } };
});

export const Report = observe({ watch: ["var:reported", "var:laneStatus"] }, (d) => {
  if (!d.get("var:reported")) return undefined;
  return d.get("var:laneStatus") === "done" ? "laneDone" : "laneWaiting";
});

export const Crash = observe({ watch: ["state:visit"] }, () => "failed");
