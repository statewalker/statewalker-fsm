// Stand-ins of CodeReview's agent states. They cannot run git: they read the same fake the fixtures
// are built from (fake.json), keyed by the repository's folder name, as the real agent reads the repo.
import fake from "./fake.json";

type Call = { prompt: string; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
type Commit = { message: string; refs: string[]; files: Record<string, string> };
type Repo = { branch: string; commits: Commit[] };

const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};
const repoOf = (prompt: string): Repo => {
  const p = String(input(prompt, "repo") ?? "");
  const r = (fake.repos as Record<string, Repo>)[p.split("/").filter(Boolean).pop() ?? ""];
  if (!r) throw new Error(`${p} is not a git repository`);
  return r;
};
const filesOf = (r: Repo) => Object.assign({}, ...r.commits.map((c) => c.files)) as Record<string, string>;
const enc = (s: string) => [new TextEncoder().encode(s)];

// The index of the commit a ref names, or -1.
const resolve = (r: Repo, ref: string) => {
  const last = r.commits.length - 1;
  if (ref === "HEAD" || ref === r.branch) return last;
  const back = /^HEAD~(\d+)$/.exec(ref);
  if (back) return last - Number(back[1]);
  return r.commits.findIndex((c) => c.refs.includes(ref));
};

export async function Pin(call: Call) {
  const r = repoOf(call.prompt);
  const fp = String(input(call.prompt, "fixedPoint") ?? "");
  const at = resolve(r, fp);
  if (at < 0) return { outputs: { pinStatus: "badRef" }, summary: `${fp} does not resolve.` };
  const after = r.commits.slice(at + 1);
  if (!after.length) return { outputs: { pinStatus: "emptyDiff" }, summary: `No changes since ${fp}.` };
  const commits = after.map((c, i) => `c${at + 2 + i} ${c.message}`).reverse().join("\n");
  return { outputs: { pinStatus: "ok", diffCommand: `git diff ${fp}...HEAD`, commits }, summary: `${after.length} commits.` };
}

export async function FindSpec(call: Call) {
  const r = repoOf(call.prompt);
  const round = input(call.prompt, "specRound") ?? 1;
  const commits = String(input(call.prompt, "commits") ?? "");
  const tracker = input(call.prompt, "tracker") as string | undefined;
  const specPath = input(call.prompt, "specPath") as string | undefined;
  const found = async (source: string, text: string) => {
    await call.files.write("/spec.md", enc(text));
    return { outputs: { specSource: source, searchedRound: round }, summary: `Spec: ${source}.` };
  };
  // 1. Issue references, fetched through the tracker doc.
  const ref = /#(\d+)/.exec(commits);
  if (ref && tracker) {
    if (!tracker.endsWith(`tracker/${fake.tracker.doc}`)) throw new Error(`The tracker doc ${tracker} cannot be read.`);
    const issue = (fake.tracker.issues as Record<string, string>)[ref[1]];
    if (issue) return found(`issue #${ref[1]}`, issue);
  }
  // 2. A path the user passed.
  const files = filesOf(r);
  if (specPath && specPath in files) return found(specPath, files[specPath]);
  // 3. A spec file under docs/, specs/ or .scratch/ matching the branch name.
  const feature = r.branch.split("/").pop() ?? r.branch;
  const doc = Object.keys(files).find((p) => /^(docs|specs|\.scratch)\//.test(p) && p.includes(feature));
  if (doc) return found(doc, files[doc]);
  return { outputs: { specSource: "none", searchedRound: round }, summary: "No spec found." };
}

export async function FindStandards(call: Call) {
  const files = filesOf(repoOf(call.prompt));
  const list = Object.keys(files).filter((p) => /(CODING_STANDARDS|CONTRIBUTING|STYLE|style)/.test(p));
  return { outputs: { standardsSources: list.length ? list.join("\n") : "none" }, summary: `${list.length} sources.` };
}
