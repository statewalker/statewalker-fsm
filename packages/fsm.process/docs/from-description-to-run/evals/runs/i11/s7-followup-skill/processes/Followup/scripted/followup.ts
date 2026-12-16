// Scripted stand-ins for Followup's agent states. They read the fake tracker from world.json (the
// same JSON fixtures/setup.sh writes the fake from) and decide only from their declared inputs.
import world from "./world.json";

type Call = { prompt: string; inputs: Record<string, any>; files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
type W = { projects: { repo: string; layer: number }[]; tickets: Record<string, { wayfinder: boolean; links: string[] }>;
  issues: Record<string, { title: string; kind: string; state: string; claim?: string; duplicateOf?: string; buildsOn: string[]; risk: string }>;
  repos: Record<string, { packages: { name: string; version: string; isNew?: boolean }[]; deferred: string[]; release: string }> };
const w = world as unknown as W;
const enc = (s: string) => [new TextEncoder().encode(s)];
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1];
const repoOf = (ref: string) => ref.split("#")[0];
const num = (ref: string) => Number(ref.split("#")[1]);

export async function Collect(call: Call) {
  if (/\/missing\/?$/.test(String(call.inputs.tracker))) throw new Error("the tracker cannot be read");
  const refs = String(call.inputs.request).match(/[\w.-]+\/[\w.-]+#\d+/g) ?? [];
  const root = refs.length === 1 && w.tickets[refs[0]] ? refs[0] : "";
  const found = root ? w.tickets[root].links : refs;
  const setAside: { ref: string; reason: string }[] = [];
  const keep: string[] = [];
  for (const ref of found) {
    const i = w.issues[ref];
    if (!i) setAside.push({ ref, reason: "not found in the tracker" });
    else if (i.state !== "open") setAside.push({ ref, reason: "closed" });
    else if (i.claim) setAside.push({ ref, reason: `live claim: ${i.claim}` });
    else if (i.duplicateOf) setAside.push({ ref, reason: `duplicate of ${i.duplicateOf}` });
    else keep.push(ref);
  }
  const resent = reasonOf(call.prompt) !== undefined;
  const repos = [...new Set(keep.map(repoOf))];
  const layer = (r: string) => w.projects.find((p) => p.repo === r)?.layer ?? 99;
  repos.sort((a, b) => layer(a) - layer(b));
  const lanes = repos.map((repo) => {
    const items = keep.filter((r) => repoOf(r) === repo).sort((a, b) => num(a) - num(b));
    const bugs = items.filter((r) => w.issues[r].kind === "bug");
    const feats = items.filter((r) => w.issues[r].kind !== "bug");
    let ordered = [...bugs, ...feats];
    if (resent) {
      // dependencies first: an issue another builds on comes before it
      const out: string[] = [];
      const visit = (r: string, depth = 0) => {
        if (out.includes(r) || depth > 10) return;
        for (const dep of w.issues[r].buildsOn) if (ordered.includes(dep)) visit(dep, depth + 1);
        if (!out.includes(r)) out.push(r);
      };
      ordered.forEach((r) => visit(r));
      ordered = out;
      const cyc = ordered.filter((r) => w.issues[r].buildsOn.some((d) => w.issues[d]?.buildsOn.includes(r)));
      if (cyc.length) ordered = [...ordered.filter((r) => !cyc.includes(r)), ...cyc.sort((a, b) => num(a) - num(b))]; // the stand-in misses the cycle
    }
    return { repo, layer: layer(repo), issues: ordered.map((ref) => ({ ref, title: w.issues[ref].title, kind: w.issues[ref].kind, buildsOn: w.issues[ref].buildsOn, risk: w.issues[ref].risk })) };
  });
  return { outputs: { lanes, setAside, found, rootTicket: root, rootWayfinder: root ? w.tickets[root].wayfinder : false }, summary: `${lanes.length} lanes, ${setAside.length} set aside` };
}

export async function Prepare(call: Call) {
  const lanes: { repo: string }[] = call.inputs.laneList ?? [];
  const prepared = lanes.map(({ repo }) => ({
    repo, checkout: `${call.inputs.checkouts}/${repo.split("/")[1]}`, deferredBugs: w.repos[repo]?.deferred ?? [],
    release: { versionPr: "changesets: version packages PR on changeset-release/main", publishJob: "publish job in .github/workflows/ci.yml on push to main", firstPublish: "a human publishes 0.1.0 by hand and adds the npm trusted publisher" },
  }));
  return { outputs: { prepared }, summary: `${prepared.length} repositories prepared` };
}

export async function Publish(call: Call) {
  const t = call.inputs.releaseTarget as { repo: string; versionPr: string; packages: { name: string; version: string; isNew?: boolean }[] };
  const fresh = t.packages.filter((p) => p.isNew);
  const lines: string[] = [];
  let status = "published";
  let versions: string[] = [];
  if (fresh.length) {
    status = "firstPublish";
    lines.push(`Left version PR #${t.versionPr} on ${t.repo} open.`);
    for (const p of fresh) lines.push(`Comment on #${t.versionPr}: Waiting on human: first publish of ${p.name}: run \`npm publish --access public\` for ${p.name}@${p.version} from main, then add the npm trusted publisher for ${t.repo} (PUBLISHING.md, "First publish").`);
  } else if (w.repos[t.repo]?.release === "notTrusted") {
    status = "trustMissing";
    lines.push(`Merged version PR #${t.versionPr} on ${t.repo}; the publish job failed with 404 for ${t.packages.map((p) => p.name).join(", ")}.`);
    lines.push(`Comment on #${t.versionPr}: Waiting on human: npm has no trusted publisher for ${t.repo}. Run:`);
    for (const p of t.packages) lines.push(`    npm trust github ${p.name} --repository ${t.repo} --workflow ci.yml`);
    lines.push("Then re-run the failed publish job.");
  } else {
    lines.push(`Merged version PR #${t.versionPr} on ${t.repo}; the publish job on the merge commit is green.`);
    versions = t.packages.map((p) => `${p.name}@${p.version}`);
    lines.push(`npm view confirms: ${versions.join(", ")}.`);
  }
  await call.files.write("/posted.md", enc(lines.join("\n") + "\n"));
  return { outputs: { releaseStatus: status, versions, releasedRepo: t.repo }, summary: status };
}

export async function DraftHandoff(call: Call) {
  const results: { repo: string; stopped?: boolean; issues: { ref: string; status: string; pr?: string; fixed?: { id: string; row?: string }[]; filed?: string[] }[] }[] = call.inputs.laneResults ?? [];
  const releases: Record<string, { status: string; versions?: string[] }> = call.inputs.releases ?? {};
  const setAside: { ref: string; reason: string }[] = call.inputs.setAsideList ?? [];
  const waiting: { ref: string; what: string }[] = call.inputs.waiting ?? [];
  const rel = (repo: string) => releases[repo] ? `${releases[repo].status}${releases[repo].versions?.length ? ` (${releases[repo].versions!.join(", ")})` : ""}` : "none";
  const table = ["| Issue | Pull request | Release |", "| --- | --- | --- |",
    ...results.flatMap((l) => l.issues.map((i) => `| ${i.ref} | ${i.pr ? `#${i.pr} ${i.status}` : i.status} | ${i.status === "merged" ? rel(l.repo) : "-"} |`)),
    ...setAside.map((s) => `| ${s.ref} | set aside: ${s.reason} | - |`)];
  const waitLines = waiting.map((x, n) => `Waiting on human: ${n + 1}. ${x.ref}: ${x.what}`);
  const progress = ["Progress:", "", ...table, "", ...(waitLines.length ? waitLines : ["Nothing waits on a human."])].join("\n") + "\n";
  await call.files.write("/progress.md", enc(progress));
  const noteNeeded = results.some((l) => l.issues.some((i) => i.status === "notStarted"));
  if (noteNeeded) {
    const fixed = results.flatMap((l) => l.issues.flatMap((i) => (i.fixed ?? []).map((f) => `- ${i.ref}: ${f.id} ${f.row ?? ""}`)));
    const filed = results.flatMap((l) => l.issues.flatMap((i) => i.filed ?? []));
    const note = ["# Handoff", "", ...table, "", "## Gate findings fixed before merging", "", ...(fixed.length ? fixed : ["- none"]),
      "", "## Issues filed", "", ...(filed.length ? filed.map((f) => `- ${f}`) : ["- none"]),
      "", "## Waiting on human", "", ...waiting.map((x, n) => `${n + 1}. ${x.ref}: ${x.what}`)].join("\n") + "\n";
    await call.files.write("/handoff.md", enc(note));
  }
  return { outputs: { noteNeeded }, summary: noteNeeded ? "checkpoint and note" : "checkpoint" };
}

export async function PostHandoff(call: Call) {
  const root = String(call.inputs.rootTicket);
  const waiting: { ref: string; what: string }[] = call.inputs.waiting ?? [];
  const lines = [`Commented on ${root}: the Progress: checkpoint (progress.md).`];
  if (call.inputs.noteNeeded === true) lines.push(`Committed handoffs/${root.replace(/\W+/g, "-")}.md in the session's root pull request.`, `Commented on ${root}: Handoff note: handoffs/${root.replace(/\W+/g, "-")}.md`);
  let labelled = "none";
  if (waiting.length && call.inputs.rootWayfinder === true) {
    labelled = "wayfinder-comment";
    lines.push(`Commented on ${root}: Waiting on human: ${waiting.map((x) => x.ref).join("; ")}`);
  } else if (waiting.length) {
    labelled = "ready-for-human";
    lines.push(`Labelled ${root} ready-for-human.`);
  }
  await call.files.write("/posted.md", enc(lines.join("\n") + "\n"));
  return { outputs: { labelled }, summary: labelled };
}
