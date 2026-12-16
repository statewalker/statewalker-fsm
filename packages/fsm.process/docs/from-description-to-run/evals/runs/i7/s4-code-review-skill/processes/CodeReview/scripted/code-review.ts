// Scripted stand-ins of the CodeReview agent states. They decide only from the inputs the real
// agent gets (fixedPoint, commits, specPath, tracker, repo), and read the fakes through the JSON
// copies that fixtures/setup.sh builds the fake repository and tracker from.
import repo from "./repo.json";
import tracker from "./tracker.json";

type Call = { prompt: string; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const enc = (s: string) => [new TextEncoder().encode(s)];
const input = (prompt: string, name: string) => {
  const line = new RegExp("^- variable `" + name + "` = (.*)$", "m").exec(prompt)?.[1] ?? "";
  for (let end = line.length; end > 0; end = line.lastIndexOf(" — ", end - 1))
    try { return JSON.parse(line.slice(0, end)); } catch {}
  return undefined;
};

// The fake repository's history (setup.sh fixes the dates, so these SHAs are stable).
const SHAS = ["08a9ace", "46fc749", "e7d8cdf"];
const BASE: Record<string, { sha: string; from: number }> = {
  main: { sha: "cb3dfa0", from: 0 },
  v1: { sha: "08a9ace", from: 1 },
  v2: { sha: "46fc749", from: 2 },
  HEAD: { sha: "e7d8cdf", from: 3 },
};

function unreadable(path: unknown) {
  return typeof path !== "string" || /missing/.test(path);
}

export async function Pin(call: Call) {
  const repoPath = input(call.prompt, "repo");
  if (unreadable(repoPath)) throw new Error(`${repoPath} is not a git repository`);
  const fp = String(input(call.prompt, "fixedPoint") ?? "");
  const base = BASE[fp];
  if (!base) return { outputs: { pinStatus: "badRef" }, summary: `${fp} does not resolve.` };
  if (base.from >= repo.commits.length) return { outputs: { pinStatus: "emptyDiff" }, summary: "The diff is empty." };
  const commits = repo.commits
    .map((c, i) => `${SHAS[i]} ${c.message}`)
    .slice(base.from)
    .reverse()
    .join("\n");
  return {
    outputs: { pinStatus: "ok", diffCommand: `git diff ${fp}...HEAD`, commits, baseSha: base.sha, branch: repo.branch },
    summary: `Pinned ${fp}.`,
  };
}

const allFiles = (): Record<string, string> => {
  const files: Record<string, string> = { ...repo.main.files };
  for (const c of repo.commits) Object.assign(files, c.files);
  return files;
};

export async function FindSpec(call: Call) {
  if (unreadable(input(call.prompt, "repo")) || unreadable(input(call.prompt, "tracker")))
    throw new Error("The repository or the tracker doc cannot be read.");
  const round = input(call.prompt, "specRound") ?? 1;
  const commits = String(input(call.prompt, "commits") ?? "");
  const issues = tracker.issues as Record<string, string>;
  const refs = [...commits.matchAll(/#(\d+)/g)].map((m) => m[1]).filter((n) => issues[n]);
  if (refs.length) {
    await call.files.write("/spec.md", enc(refs.map((n) => issues[n]).join("\n")));
    return { outputs: { searchedRound: round, specSource: "issue", specRef: refs.map((n) => `#${n}`).join(", ") }, summary: "Spec from the issue." };
  }
  const path = input(call.prompt, "specPath") as string | undefined;
  const files = allFiles();
  if (path && files[path]) {
    await call.files.write("/spec.md", enc(files[path]));
    return { outputs: { searchedRound: round, specSource: "path", specRef: path }, summary: `Spec from ${path}.` };
  }
  const branch = String(input(call.prompt, "branch") ?? "").split("/").pop() ?? "";
  const match = Object.keys(files).find((f) => /^(docs|specs|\.scratch)\//.test(f) && branch && f.includes(branch));
  if (match) {
    await call.files.write("/spec.md", enc(files[match]));
    return { outputs: { searchedRound: round, specSource: "file", specRef: match }, summary: `Spec from ${match}.` };
  }
  return { outputs: { searchedRound: round, specSource: "none" }, summary: "No spec found." };
}

export async function FindStandards(call: Call) {
  if (unreadable(input(call.prompt, "repo"))) throw new Error("The repository cannot be read.");
  const standardsFiles = Object.keys(allFiles()).filter((f) => /(CODING_STANDARDS|CONTRIBUTING|STYLE)\.md$/.test(f));
  return { outputs: { standardsFiles }, summary: `${standardsFiles.length} standards files.` };
}
