// Followup's stand-ins: they read the fake tracker through the JSON copy beside them (fixtures/setup.sh writes the fake from it).
import world from "./followup.json";
import mistakes from "./collect-mistakes.json";

type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const enc = (s: string) => [new TextEncoder().encode(s)];
async function readText(call: Call, path: string) {
  let out = "";
  try {
    for await (const c of call.files.read(path)) out += new TextDecoder().decode(c);
  } catch {
    return "";
  }
  return out;
}
const W = world as any;
const last = (p: string) => p.split("/").filter(Boolean).pop() ?? "";
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1];

export async function Collect(call: Call) {
  const request = String(call.inputs.request ?? "").trim();
  const ticket = W.tickets[request];
  const refs: string[] = ticket ? ticket.links : request.split(/[\s,]+/).filter((r: string) => /#\d+$/.test(r));
  const known = refs.filter((r) => W.issues[r]);
  if (!known.length) throw new Error(`no readable issue in ${request}`); // the real agent writes nothing: failed
  const found = known.map((ref) => {
    const i = W.issues[ref];
    return { ref, state: i.state ?? "open", claimed: Boolean(i.claim), duplicateOf: i.duplicateOf ?? "" };
  });
  const setAside = found
    .filter((f) => f.state !== "open" || f.claimed || f.duplicateOf)
    .map((f) => ({
      ref: f.ref,
      reason: f.state !== "open" ? "closed" : f.claimed ? `live claim: ${W.issues[f.ref].claim}` : `duplicate of ${f.duplicateOf}`,
    }));
  const keep = found.filter((f) => !setAside.some((s) => s.ref === f.ref)).map((f) => f.ref);
  const num = (r: string) => Number(r.split("#")[1]);
  const reason = reasonOf(call.prompt);
  // The table's mistake: order by number alone on the first visit; a check's reason makes it apply the rules.
  const naive = (mistakes as any).byNumberFirst.includes(request) && !reason;
  const order = (list: string[]) => {
    const sorted = [...list].sort((a, b) => num(a) - num(b));
    if (naive) return sorted;
    const bugs = sorted.filter((r) => W.issues[r].kind === "bug");
    const features = sorted.filter((r) => W.issues[r].kind !== "bug");
    const topo = (xs: string[]) => {
      const out: string[] = [];
      const visit = (r: string, seen: string[]) => {
        if (out.includes(r) || seen.includes(r)) return; // a cycle: left in number order
        for (const dep of W.issues[r].dependsOn ?? []) if (xs.includes(dep)) visit(dep, [...seen, r]);
        if (!out.includes(r)) out.push(r);
      };
      xs.forEach((r) => visit(r, []));
      return out;
    };
    return [...topo(bugs), ...topo(features)];
  };
  const repos = [...new Set(keep.map((r) => r.split("#")[0]))];
  const layer = (repo: string) => W.projects.find((p: any) => p.repo === repo)?.layer ?? 99;
  repos.sort((a, b) => layer(a) - layer(b) || a.localeCompare(b));
  const lanes = repos.map((repo) => ({
    repo,
    layer: layer(repo),
    issues: order(keep.filter((r) => r.startsWith(`${repo}#`))).map((ref) => {
      const i = W.issues[ref];
      return { ref, number: num(ref), title: i.title, kind: i.kind, dependsOn: i.dependsOn ?? [], risk: i.risk ?? "", notes: "" };
    }),
  }));
  await call.files.write("/lanes.json", enc(JSON.stringify(lanes, null, 2)));
  return { outputs: { found, setAside }, summary: `${lanes.length} lanes, ${setAside.length} set aside.` };
}

export async function Prepare(call: Call) {
  const lanes = JSON.parse((await readText(call, "/lanes.json")) || "[]");
  const originsDir = String(call.inputs.originsDir ?? "");
  const repos = lanes.map((l: any) => {
    const r = W.repos[l.repo];
    if (!r) throw new Error(`no origin for ${l.repo} under ${last(originsDir)}`); // the clone fails for the real agent too
    return {
      repo: l.repo,
      origin: `${originsDir}/${l.repo.replace("/", "__")}.git`,
      deferredBugs: r.deferred.map((d: any) => `${l.repo}#${d.number}`),
      release: {
        versionPr: "The release workflow opens \"version packages\" from the changesets on main.",
        publishJob: "publish, on every push to main",
        firstPublish: "A human publishes the first version by hand and adds the npm trusted publisher.",
        packages: r.packages,
      },
    };
  });
  await call.files.write("/repos.json", enc(JSON.stringify(repos, null, 2)));
  return { outputs: {}, summary: `${repos.length} repositories prepared.` };
}

export async function Handoff(call: Call) {
  const s = JSON.parse((await readText(call, "/summary.json")) || "{}");
  const request = String(call.inputs.request ?? "").trim();
  const ticket = W.tickets[request];
  const declined = call.inputs.status === "declined";
  const waiting = [
    ...(s.waiting ?? []).map((w: any) => `${w.ref}: ${w.steps}`),
    ...(declined ? (s.blocked ?? []).flatMap((b: any) => (b.remaining ?? []).map((i: any) => `${i.ref}: needs another branch name before work can start`)) : []),
  ];
  const wayfinder = Boolean(ticket && (ticket.labels.includes("wayfinder") || /^Wayfinder/.test(ticket.title)));
  const table = (s.rows ?? []).map((r: any) => `| ${r.issue} | #${r.pr} | ${typeof r.release === "string" ? r.release : JSON.stringify(r.release)} |`);
  const parts = [
    ...(waiting.length ? ["## Waiting on human", "", ...waiting.map((w, i) => `${i + 1}. ${w}`), ""] : []),
    "## Progress", "", "| issue | pull request | release |", "| --- | --- | --- |", ...table, "",
    "## Fixed before merging", "", ...(s.fixedFindings ?? []).map((f: string) => `- ${f}`), "",
    "## Filed", "", ...(s.filed ?? []).map((f: string) => `- ${f}`), "",
    "## Set aside", "", ...(s.setAside ?? []).map((x: any) => `- ${x.ref}: ${x.reason}`), "",
  ];
  await call.files.write("/report.md", enc(parts.join("\n")));
  // The note only when the issues cannot hold what is left: here, when more than one entry waits.
  const note = waiting.length > 1;
  if (note) await call.files.write("/handoffs/followup.md", enc(parts.join("\n")));
  return {
    outputs: {
      checkpoint: ticket ? `${request}/comment-1` : "none",
      wayfinder,
      labelled: Boolean(ticket) && waiting.length > 0 && !wayfinder,
      notePath: note ? "handoffs/followup.md" : "",
    },
    summary: `Checkpointed; ${waiting.length} waiting.`,
  };
}
