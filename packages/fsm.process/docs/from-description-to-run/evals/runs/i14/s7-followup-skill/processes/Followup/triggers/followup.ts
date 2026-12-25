// Followup's triggers: the coordinator's checks of its own agents' outputs, the join over the lanes,
// the routes by data, and the human's branch-name form.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };
const parse = (v: any) => (typeof v === "string" && "[{".includes(v.trim().charAt(0) || "-") ? JSON.parse(v) : v);
const norm = (s: any) => String(s ?? "").replace(/["'\s]/g, "");
const flat = (s: any) => String(s ?? "").replace(/[`*_]/g, "").replace(/\s+/g, " ").trim();
const REF = /^[\w.-]+\/[\w.-]+#\d+$/;
const MAX = 3;

export const Collect = observe(
  { watch: ["var:found", "var:lanes", "var:setAside", "var:rootTicket", "var:ticketKind", "var:collectTries", "state:visit"] },
  (d) => {
    const found = parse(d.get("var:found")); const lanes = parse(d.get("var:lanes")); const setAside = parse(d.get("var:setAside"));
    if (found === undefined || lanes === undefined || setAside === undefined || d.get("var:ticketKind") === undefined) return undefined;
    const tries = (d.get("state:visit") as number) === 1 ? 0 : ((d.get("var:collectTries") as number) ?? 0);
    const problems: string[] = [];
    const foundRefs = Array.isArray(found) ? found.map(norm) : [];
    if (!Array.isArray(found) || !Array.isArray(lanes) || !Array.isArray(setAside)) problems.push("found, lanes and setAside must be arrays");
    const placed = new Map<string, number>();
    const add = (r: string) => placed.set(r, (placed.get(r) ?? 0) + 1);
    const laneList = (Array.isArray(lanes) ? lanes : []).map((l: any) => ({ ...l, issues: (l.issues ?? []).map((i: any) => ({ ...i, ref: norm(i.ref), buildsOn: (i.buildsOn ?? []).map(norm) })) }));
    let lastLayer = -Infinity;
    for (const l of laneList) {
      if (Number(l.layer) < lastLayer) problems.push(`lane ${l.repo} comes after a higher layer`);
      lastLayer = Number(l.layer);
      l.issues.forEach((i: any, n: number) => {
        add(i.ref);
        if (!REF.test(i.ref)) problems.push(`${i.ref} is not owner/repo#n`);
        if (i.ref.split("#")[0] !== norm(l.repo)) problems.push(`${i.ref} sits in the lane of ${l.repo}`);
        for (const b of i.buildsOn) {
          const at = l.issues.findIndex((x: any) => x.ref === b);
          if (at > n) problems.push(`${i.ref} comes before ${b}, which it builds on`);
        }
      });
    }
    const asideList = (Array.isArray(setAside) ? setAside : []).map((s: any) => ({ ref: norm(s.ref), reason: String(s.reason ?? "").trim() }));
    for (const s of asideList) { add(s.ref); if (!s.reason) problems.push(`${s.ref} is set aside without a reason`); }
    for (const r of foundRefs) if (!placed.has(r)) problems.push(`${r} is neither in a lane nor set aside`);
    for (const [r, n] of placed) { if (n > 1) problems.push(`${r} is placed ${n} times`); if (!foundRefs.includes(r)) problems.push(`${r} is placed but not in found`); }
    const kind = norm(d.get("var:ticketKind"));
    if (!["regular", "wayfinder", "none"].includes(kind)) problems.push("ticketKind must be regular, wayfinder or none");
    if (problems.length) {
      if (tries + 1 >= MAX) return { event: "checkFailed", assign: { collectTries: tries + 1, failure: `Collect: ${problems.join("; ")}` } };
      return { event: "badCollect", facts: { reason: `Check: ${problems.join("; ")}.` }, assign: { collectTries: tries + 1 } };
    }
    const kept = laneList.filter((l: any) => l.issues.length);
    return { event: kept.length ? "collected" : "none",
      assign: { laneList: kept, setAsideList: asideList, foundList: foundRefs, collectTries: 0 } };
  });

export const Claim = observe({ watch: ["var:claims", "var:laneList"] }, (d) => {
  const claims = parse(d.get("var:claims"));
  if (claims === undefined) return undefined;
  const refs = ((d.get("var:laneList") as any[]) ?? []).flatMap((l) => l.issues.map((i: any) => i.ref));
  const got = new Set((Array.isArray(claims) ? claims : []).filter((c: any) => String(c.comment ?? "").includes("Claimed:")).map((c: any) => norm(c.ref)));
  const missing = refs.filter((r) => !got.has(r));
  return missing.length ? { event: "checkFailed", assign: { failure: `Claim: no claim on ${missing.join(", ")}` } } : "claimed";
});

export const Prepare = observe({ watch: ["var:repoNotes", "var:laneList", "var:prepareTries", "state:visit"] }, (d) => {
  const notes = parse(d.get("var:repoNotes"));
  if (notes === undefined) return undefined;
  const tries = (d.get("state:visit") as number) === 1 ? 0 : ((d.get("var:prepareTries") as number) ?? 0);
  const repos = ((d.get("var:laneList") as any[]) ?? []).map((l) => norm(l.repo));
  const list = Array.isArray(notes) ? notes : [];
  const problems: string[] = [];
  for (const r of repos) {
    const n = list.find((x: any) => norm(x.repo) === r);
    if (!n) { problems.push(`no notes for ${r}`); continue; }
    if (!Array.isArray(n.deferredBugs)) problems.push(`${r}: deferredBugs must be a list`);
    for (const k of ["versionPr", "publishJob", "firstPublish"]) if (!String(n.release?.[k] ?? "").trim()) problems.push(`${r}: release.${k} is empty`);
  }
  if (problems.length) {
    if (tries + 1 >= MAX) return { event: "checkFailed", assign: { prepareTries: tries + 1, failure: `Prepare: ${problems.join("; ")}` } };
    return { event: "badPrepare", facts: { reason: `Check: ${problems.join("; ")}.` }, assign: { prepareTries: tries + 1 } };
  }
  return { event: "prepared", assign: { repoNoteList: list, prepareTries: 0 } };
});

// The join: this round's lanes, by spawn key.
export const Lanes = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  return keys.length && jobs.every((j) => j?.status === "done") ? "joined" : undefined;
});

export const Gather = observe({ watch: ["var:laneResults", "var:waitingList", "state:visit"] }, (d) =>
  d.get("var:laneResults") !== undefined && d.get("var:waitingList") !== undefined ? "gathered" : undefined);

export const NextBlocked = observe({ watch: ["var:laneResults", "var:asked"] }, (d) => {
  const results = (d.get("var:laneResults") as any[] | undefined) ?? [];
  const asked = (d.get("var:asked") as string[] | undefined) ?? [];
  const next = results.find((r) => r.status === "blocked" && !asked.includes(r.key));
  return next ? { event: "ask", assign: { blockedLane: next } } : "none";
});

export const AskBranch = observe({ watch: ["form:branchName", "var:blockedLane", "var:asked", "var:declined"] }, (d) => {
  const r = d.get("form:branchName") as Request | undefined;
  const lane = d.get("var:blockedLane") as any;
  const asked = (d.get("var:asked") as string[] | undefined) ?? [];
  const declined = (d.get("var:declined") as any[] | undefined) ?? [];
  if (!r || !lane) return undefined;
  if (r.status === "declined")
    return { event: "skipped", assign: { asked: [...asked, lane.key], declined: [...declined, { key: lane.key, repo: lane.repo, remaining: lane.remaining ?? [], reason: r.answer?.reason ?? "" }], note: "" } };
  if (r.status !== "answered") return undefined;
  const branch = String(r.answer?.value?.branch ?? "").trim();
  if (!branch) return { event: "unusable", assign: { note: "The branch name was empty: give a name." } };
  if (branch === lane.branch) return { event: "unusable", assign: { note: `${branch} still has an open pull request: give another name.` } };
  const round = Number(/-r(\d+)$/.exec(lane.key)?.[1] ?? 1) + 1;
  const key = `${String(lane.key).replace(/-r\d+$/, "")}-r${round}`;
  return { event: "restart", assign: { relaunch: { key, repo: lane.repo, issues: lane.remainingIssues ?? [], branch }, asked: [...asked, lane.key], note: "" } };
});

export const Checkpoint = observe({ watch: ["var:checkpoint", "var:rootTicket", "var:waitingList", "var:table", "file:/handoff.md"] }, (d) => {
  const c = parse(d.get("var:checkpoint"));
  if (c === undefined) return undefined;
  const ticket = norm(d.get("var:rootTicket"));
  const problems: string[] = [];
  const text = flat(c.progressText);
  if (ticket) {
    if (c.progressPosted !== true) problems.push("no Progress comment was posted");
    if (!/^Progress:/.test(text)) problems.push("the Progress comment does not start with 'Progress:'");
    for (const w of (d.get("var:waitingList") as string[]) ?? []) if (!text.includes(flat(w))) problems.push(`the Progress comment lacks: ${w}`);
    for (const row of (d.get("var:table") as any[]) ?? []) if (!text.includes(row.issue)) problems.push(`the Progress comment lacks ${row.issue}`);
  }
  const note = String(c.note ?? "none").trim();
  if (note !== "none") {
    if (!/^handoffs\//.test(note)) problems.push(`note ${note} is not under handoffs/`);
    if (ticket && c.linkPosted !== true) problems.push("the note is not linked from the root ticket");
    if (!d.get("file:/handoff.md")) problems.push("handoff.md is missing");
  }
  return problems.length ? { event: "checkFailed", assign: { failure: `Checkpoint: ${problems.join("; ")}` } } : "checkpointed";
});

export const Flag = observe({ watch: ["var:rootTicket", "var:waitingList"] }, (d) => {
  if (!norm(d.get("var:rootTicket"))) return { event: "noTicket", assign: { route: "noTicket" } };
  const list = (d.get("var:waitingList") as string[] | undefined) ?? [];
  return list.length ? { event: "mark", assign: { route: "mark" } } : { event: "clear", assign: { route: "clear" } };
});

export const MarkTicket = observe({ watch: ["var:marked", "var:ticketKind"] }, (d) => {
  const m = parse(d.get("var:marked"));
  if (m === undefined) return undefined;
  const want = norm(d.get("var:ticketKind")) === "wayfinder" ? "comment" : "label";
  return norm(m.how) === want ? "marked" : { event: "checkFailed", assign: { failure: `MarkTicket: a ${norm(d.get("var:ticketKind"))} ticket takes a ${want}, got ${m.how}` } };
});

export const Report = observe({ watch: ["var:reported", "file:/report.md"] }, (d) =>
  d.get("var:reported") !== undefined && d.get("file:/report.md") ? "handedOff" : undefined);
