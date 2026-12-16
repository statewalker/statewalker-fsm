// Followup's scripted stand-ins. They read the fake tracker's JSON copy (tracker.json, also the
// source fixtures/setup.sh builds the fake from) and a table of judgments keyed by its ids
// (judgments.json): an order or a label action got wrong once, or every time.
import tracker from "./tracker.json";
import judgments from "./judgments.json";

type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
type T = typeof tracker;
type IssueRec = { kind: string; title: string; state: string; claim?: string; duplicateOf?: string; notes?: string; buildsOn?: string[] };

const enc = (s: string) => [new TextEncoder().encode(s)];
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1];
const REF = /[\w.-]+\/[\w.-]+#\d+/g;
const issues = tracker.issues as Record<string, IssueRec>;
const repos = tracker.repos as Record<string, T["repos"]["acme/core"]>;
const tickets = tracker.tickets as Record<string, { kind: string }>;
const parse = (v: unknown): any => (typeof v === "string" ? JSON.parse(v) : v);

export async function Collect(call: Call) {
  const { request, workspace } = call.inputs;
  if (String(workspace).endsWith("/missing")) throw new Error(`no tracker under ${workspace}`);
  const refs = [...new Set(String(request).match(REF) ?? [])];
  const root = refs.find((r) => tickets[r]) ?? "none";
  const named = refs.filter((r) => r !== root);
  const setAside: { ref: string; reason: string }[] = [];
  const byRepo = new Map<string, { ref: string; number: number; kind: string; title: string; buildsOn: string[]; notes: string }[]>();
  for (const ref of named) {
    const i = issues[ref];
    if (!i) setAside.push({ ref, reason: "not found in the tracker" });
    else if (i.state !== "open") setAside.push({ ref, reason: `it is ${i.state}` });
    else if (i.claim) setAside.push({ ref, reason: `it has a live claim (${i.claim})` });
    else if (i.duplicateOf) setAside.push({ ref, reason: `duplicate of ${i.duplicateOf}` });
    else {
      const repo = ref.split("#")[0];
      byRepo.set(repo, [
        ...(byRepo.get(repo) ?? []),
        { ref, number: Number(ref.split("#")[1]), kind: i.kind, title: i.title, buildsOn: i.buildsOn ?? [], notes: i.notes ?? "" },
      ]);
    }
  }
  const mode = named.map((r) => (judgments.collect as Record<string, string>)[r]).find(Boolean);
  const wrong = mode === "alwaysWrong" || (mode === "wrongOnce" && !reasonOf(call.prompt));
  const lanes = [...byRepo.entries()]
    .map(([repo, list]) => ({
      repo,
      layer: repos[repo]?.layer ?? 9,
      issues: wrong
        ? [...list].sort((a, b) => a.number - b.number)
        : [...list].sort((a, b) => (a.kind === b.kind ? a.number - b.number : a.kind === "bug" ? -1 : 1)),
    }))
    .sort((a, b) => a.layer - b.layer);
  if (wrong && mode === "alwaysWrong") setAside.push({ ref: named[0], reason: "looks like a duplicate" });
  const md = lanes.map((l) => `## ${l.repo} (layer ${l.layer})\n${l.issues.map((i, k) => `${k + 1}. ${i.ref} ${i.kind}: ${i.title}`).join("\n")}`);
  await call.files.write("/lanes.md", enc(`${md.join("\n\n")}\n\n## Set aside\n${setAside.map((s) => `- ${s.ref}: ${s.reason}`).join("\n")}\n`));
  return {
    outputs: { lanes, setAside, rootTicket: root, rootKind: root === "none" ? "none" : tickets[root].kind },
    summary: `${lanes.length} lane(s), ${setAside.length} set aside`,
  };
}

export async function Prepare(call: Call) {
  const { lanes, workspace } = call.inputs;
  const out = [];
  for (const lane of parse(lanes) as { repo: string }[]) {
    const r = repos[lane.repo];
    if (!r?.origin) throw new Error(`cannot clone ${lane.repo}: no origin`);
    out.push({
      repo: lane.repo,
      checkout: `${workspace}/checkouts/${lane.repo.replace("/", "__")}`,
      deferredBugs: r.deferredBugs,
      release:
        r.release === "changesets"
          ? "changesets: a `version packages` PR; the publish job runs on its merge commit; a first publish is done by hand (PUBLISHING.md)"
          : "no PUBLISHING.md and no publish job in ci.yml",
      newPackages: r.published ? [] : [r.package],
    });
  }
  await call.files.write("/prepare.md", enc(out.map((r) => `- ${r.repo}: ${r.checkout}; ${r.release}`).join("\n") + "\n"));
  return { outputs: { repos: out }, summary: `${out.length} repositories prepared` };
}

export async function Release(call: Call) {
  const cur = parse(call.inputs.currentRepo) as { repo: string; pr: number; newPackages: string[] };
  const r = repos[cur.repo];
  if (r.release !== "changesets") throw new Error(`${cur.repo} has no publish job`);
  if (cur.newPackages?.length)
    return {
      outputs: {
        releaseResult: {
          status: "firstPublish",
          versions: [],
          comment: `Waiting on human: first publish of ${cur.newPackages[0]}`,
          steps: `Publish ${cur.newPackages[0]}@${r.version} by hand (npm publish --access public), add its npm trusted publisher for ${cur.repo}, then merge version PR #${cur.pr}.`,
        },
      },
      summary: "first publish needed",
    };
  if (!r.trusted)
    return {
      outputs: {
        releaseResult: {
          status: "trustMissing",
          versions: [],
          recordPosted: true,
          comment: `The publish job got a 404 for ${r.package}: npm has no trusted publisher for ${cur.repo}.\n\nnpm trust github ${r.package} --repo ${cur.repo} --workflow ci.yml\n\nThen re-run the failed publish job.`,
          steps: `Run \`npm trust github ${r.package} --repo ${cur.repo} --workflow ci.yml\`, then re-run the failed publish job.`,
        },
      },
      summary: "trusted publisher missing",
    };
  const [maj, min] = r.version.split(".").map(Number);
  return {
    outputs: { releaseResult: { status: "released", versions: [`${r.package}@${maj}.${min + 1}.0`], comment: "", recordPosted: true } },
    summary: "released",
  };
}

export async function Handoff(call: Call) {
  const { rootTicket, rootKind } = call.inputs;
  const results = (parse(call.inputs.results) ?? []) as { repo: string; ref: string; pr?: number; status: string; findingsFixed: { id: string; title: string }[]; filed: string[] }[];
  const releases = (parse(call.inputs.releases) ?? []) as { repo: string; status: string; versions?: string[] }[];
  const waiting = (parse(call.inputs.waiting) ?? []) as { ref: string; pr?: number; steps: string }[];
  const setAside = (parse(call.inputs.setAside) ?? []) as { ref: string; reason: string }[];
  const rel = (repo: string) => {
    const r = releases.find((x) => x.repo === repo);
    return r ? (r.versions?.join(", ") || r.status) : "none";
  };
  const fixed = results.flatMap((r) => r.findingsFixed.map((f) => `- ${r.ref}: ${f.id} ${f.title}`));
  const filed = results.flatMap((r) => r.filed.map((f) => `- ${f} (while working ${r.ref})`));
  const list = waiting.map((w, k) => `${k + 1}. Waiting on human: ${w.ref}${w.pr ? ` (PR #${w.pr})` : ""}: ${w.steps}`);
  const progress = [
    `Progress: ${results.filter((r) => r.status === "merged").length} merged, ${waiting.length} waiting on human.`,
    "",
    "| Issue | Pull request | Status | Release |",
    "| --- | --- | --- | --- |",
    ...results.map((r) => `| ${r.ref} | ${r.pr ? `#${r.pr}` : "-"} | ${r.status} | ${rel(r.repo)} |`),
    ...releases.filter((x) => !results.some((r) => r.repo === x.repo)).map((x) => `| ${x.repo} | - | - | ${rel(x.repo)} |`),
    "",
    "Gate findings fixed before merging:",
    ...(fixed.length ? fixed : ["- none"]),
    "",
    "Issues filed:",
    ...(filed.length ? filed : ["- none"]),
    "",
    "Set aside:",
    ...(setAside.length ? setAside.map((s) => `- ${s.ref}: ${s.reason}`) : ["- none"]),
    "",
    "Waiting on human:",
    ...(list.length ? list : ["- none"]),
    "",
  ].join("\n");
  const report = waiting.length
    ? `Waiting on human: ${waiting.length} item(s) blocked on you.\n${list.join("\n")}\n\nDone: ${results.filter((r) => r.status === "merged").map((r) => r.ref).join(", ") || "nothing merged"}.\n`
    : `Nothing is blocked on you. Merged: ${results.map((r) => r.ref).join(", ") || "nothing"}.\n`;
  await call.files.write("/progress.md", enc(progress));
  await call.files.write("/report.md", enc(report));
  const mode = (judgments.handoff as Record<string, string>)[rootTicket];
  const wrong = mode === "alwaysWrong" || (mode === "wrongOnce" && !reasonOf(call.prompt));
  const right = !waiting.length || rootKind === "none" ? "none" : rootKind === "wayfinder" ? "comment" : "label";
  return { outputs: { labelAction: wrong ? "label" : right, noteNeeded: false }, summary: "drafted" };
}

export async function Post(call: Call) {
  const { rootTicket, labelAction, noteNeeded } = call.inputs;
  const waiting = (parse(call.inputs.waiting) ?? []) as { ref: string; pr?: number }[];
  const ops: string[] = [];
  if (rootTicket !== "none") ops.push(`comment ${rootTicket} Progress`);
  for (const w of waiting) ops.push(`comment ${w.ref}${w.pr ? ` (PR #${w.pr})` : ""} Waiting on human`);
  if (noteNeeded === true) ops.push(`comment ${rootTicket} note`);
  if (labelAction === "label") ops.push(`label ${rootTicket} ready-for-human`);
  if (labelAction === "comment") ops.push(`comment ${rootTicket} Waiting on human`);
  await call.files.write("/posted.md", enc(ops.join("\n") + "\n"));
  return { outputs: { posted: ops }, summary: `${ops.length} operations` };
}
