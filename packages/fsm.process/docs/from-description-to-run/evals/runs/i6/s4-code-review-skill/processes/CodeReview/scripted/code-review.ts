// Stand-ins of CodeReview's agent states. They read only what the real agent gets in its prompt
// (repo, fixedPoint, commits, tracker, specPath, specHint, specRound) and know the fake repository
// from repo.json, the same JSON fixtures/setup.sh builds the repository and the tracker from.
import fake from "./repo.json";

type Call = { prompt: string };
const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};

type Commit = { subject: string; tag?: string; files: Record<string, string> };
const history: Commit[] = [...(fake.base as Commit[]), ...(fake.feature as Commit[])];
const head = history.length - 1;
// Where each ref points in the history (an index), as git rev-parse would resolve it.
const refs: Record<string, number> = { main: fake.base.length - 1, HEAD: head, [fake.branch]: head };
history.forEach((c, i) => { if (c.tag) refs[c.tag] = i; });
const files = () => Object.assign({}, ...history.map((c) => c.files)) as Record<string, string>;

export async function Pin(call: Call) {
  const fixedPoint = String(input(call.prompt, "fixedPoint") ?? "");
  const at = refs[fixedPoint];
  if (at === undefined) return { outputs: { pinStatus: "badRef" }, summary: `${fixedPoint} does not resolve` };
  if (at === head) return { outputs: { pinStatus: "emptyDiff" }, summary: "empty diff" };
  const commits = history.slice(at + 1).reverse().map((c, i) => `c${head - i} ${c.subject}`).join("\n");
  return {
    outputs: { pinStatus: "ok", diffCommand: `git diff ${fixedPoint}...HEAD`, commits },
    summary: `pinned ${fixedPoint}`,
  };
}

export async function FindSpec(call: Call) {
  const commits = String(input(call.prompt, "commits") ?? "");
  const specPath = input(call.prompt, "specPath") as string | undefined;
  const specHint = input(call.prompt, "specHint") as string | undefined;
  const foundRound = input(call.prompt, "specRound");
  const tracker = fake.tracker as Record<string, string>;
  const all = files();
  for (const m of commits.matchAll(/#(\d+)/g)) {
    if (tracker[m[1]]) return { outputs: { specStatus: "found", spec: { source: `issue #${m[1]}`, text: tracker[m[1]] }, foundRound }, summary: `issue #${m[1]}` };
  }
  for (const p of [specPath, specHint]) {
    if (p && all[p]) return { outputs: { specStatus: "found", spec: { source: p, text: all[p] }, foundRound }, summary: p };
  }
  const specFile = Object.keys(all).find((p) => /^(docs|specs|\.scratch)\//.test(p) && /slug/i.test(p));
  if (specFile) return { outputs: { specStatus: "found", spec: { source: specFile, text: all[specFile] }, foundRound }, summary: specFile };
  const specMissReason = specHint
    ? `${specHint} does not exist in the repository`
    : "no issue reference in the commits, no spec path given, no spec file under docs/, specs/ or .scratch/";
  return { outputs: { specStatus: "notFound", specMissReason, foundRound }, summary: specMissReason };
}

export async function FindStandards(_call: Call) {
  const standardsSources = Object.keys(files()).filter((p) => /^(CODING_STANDARDS|CONTRIBUTING)\.md$|style/i.test(p));
  return { outputs: { standardsSources }, summary: standardsSources.join(", ") };
}
