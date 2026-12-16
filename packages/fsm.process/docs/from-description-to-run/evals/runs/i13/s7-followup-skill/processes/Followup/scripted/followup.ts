// Followup's stand-ins. Collect reads the request as the real agent reads the tracker (world.json is
// the fake tracker's source: fixtures/setup.sh writes the fake from it); Handoff writes the report and
// returns what it would have done to the root ticket.
import world from "./world.json";

type Call = { prompt: string; inputs: Record<string, any>; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
type W = { projects: Record<string, any>; issues: Record<string, any> };
const w = world as unknown as W;
const enc = (s: string) => [new TextEncoder().encode(s)];
const REF = /[\w.-]+\/[\w.-]+#\d+/g;

export async function Collect(call: Call) {
  const request = String(call.inputs.request ?? "");
  const named = request.match(REF) ?? [];
  const reason = /## How the previous visit ended\n\n(.*)/.exec(call.prompt)?.[1];
  const repeats = named.length - new Set(named).size;   // a ref named twice: placed twice by mistake, once per repeat
  const visit = reason ? (call.prompt.match(/Check:/g) ? 2 : 1) : 1;
  let rootTicket = "";
  let refs = [...new Set(named)];
  if (refs.length === 1 && refs[0].startsWith("acme/hub#")) {
    rootTicket = refs[0];
    refs = (w.issues[rootTicket]?.comments ?? []).join(" ").match(REF) ?? [];
  }
  const setAside: { ref: string; reason: string }[] = [];
  const keep: string[] = [];
  for (const r of refs) {
    const i = w.issues[r];
    if (!i) setAside.push({ ref: r, reason: "not found" });
    else if (i.state !== "open") setAside.push({ ref: r, reason: "closed" });
    else if (i.claim === "live") setAside.push({ ref: r, reason: "live claim" });
    else if (i.duplicateOf) setAside.push({ ref: r, reason: `duplicate of ${i.duplicateOf}` });
    else keep.push(r);
  }
  const repos = [...new Set(keep.map((r) => r.split("#")[0]))].sort((a, b) => w.projects[a].layer - w.projects[b].layer);
  const lanes = repos.map((repo) => {
    const mine = keep.filter((r) => r.startsWith(`${repo}#`)).map((r) => ({ ref: r, number: Number(r.split("#")[1]), kind: w.issues[r].kind, title: w.issues[r].title, dependsOn: w.issues[r].dependsOn ?? [], notes: w.issues[r].kind === "bug" ? "risk: regression of the bug's path" : "" }));
    mine.sort((a, b) => (a.kind === b.kind ? a.number - b.number : a.kind === "bug" ? -1 : 1));
    const ordered: typeof mine = [];
    const place = (x: (typeof mine)[number]) => { if (ordered.includes(x)) return; for (const d of x.dependsOn) { const y = mine.find((m) => m.ref === d); if (y) place(y); } ordered.push(x); };
    mine.forEach(place);
    return { repo, layer: w.projects[repo].layer, issues: ordered };
  });
  // the mistake a repeated ref causes: the first plans put it in its lane twice
  if (repeats && visit <= repeats && lanes[0]) lanes[0].issues = [...lanes[0].issues, lanes[0].issues[0]];
  const plan = { rootTicket, wayfinder: rootTicket ? (w.issues[rootTicket].labels ?? []).includes("wayfinder") : false, found: refs, lanes, setAside };
  const md = [`# Plan`, ``, `Root ticket: ${rootTicket || "none"}`, ``, ...lanes.flatMap((l) => [`## ${l.repo} (layer ${l.layer})`, ...l.issues.map((i, k) => `${k + 1}. ${i.ref} ${i.kind}: ${i.title}`), ``]), `## Set aside`, ...setAside.map((a) => `- ${a.ref}: ${a.reason}`), ``].join("\n");
  await call.files.write("/plan.md", enc(md));
  return { outputs: { plan }, summary: `${lanes.length} lane(s), ${setAside.length} set aside` };
}

export async function Handoff(call: Call) {
  const { rootTicket, wayfinder, waitingList = [], table = [] } = call.inputs;
  const blocked = waitingList.length > 0;
  const lines = [
    blocked ? `Blocked on you: ${waitingList.length} item(s).` : "Nothing is blocked on you.",
    "",
    ...(blocked ? ["## Waiting on human", ...waitingList, ""] : []),
    "## Issues",
    "| Issue | Pull request | Status | Release |",
    "| --- | --- | --- | --- |",
    ...table.map((r: any) => `| ${r.issue} | ${r.pr} | ${r.status} | ${r.release} |`),
    "",
  ];
  await call.files.write("/report.md", enc(lines.join("\n")));
  const handoff = {
    progress: rootTicket ? "posted" : "none",
    note: blocked && rootTicket ? `handoffs/${String(rootTicket).replace(/[/#]/g, "-")}.md` : "",
    rootPr: blocked && rootTicket ? 1 : "",
    labelled: Boolean(rootTicket && blocked && !wayfinder),
    wayfinderComment: Boolean(rootTicket && blocked && wayfinder),
  };
  return { outputs: { handoff }, summary: blocked ? "waiting on human" : "resolved" };
}
