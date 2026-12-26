// Triage's stand-ins, one per agent state, exported under its name. They decide from the call's inputs
// and from tracker.json, the small copy of the tracker, the repository and the agent's judgments per item.
// What the real agent would change on the tracker shows in the comment files and in appliedRoles.
import world from "./tracker.json";

type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
type Item = Record<string, any>;
const data = world as Record<string, any>;

const write = (call: Call, path: string, s: string) => call.files.write(path, [new TextEncoder().encode(`${s.trim()}\n`)]);
async function read(call: Call, path: string): Promise<string> {
  const decoder = new TextDecoder();
  let s = "";
  for await (const chunk of call.files.read(path)) s += decoder.decode(chunk, { stream: true });
  return s + decoder.decode();
}
const reasonOf = (call: Call): string => /## How the previous visit ended\n\n(.*)/.exec(call.prompt)?.[1] ?? "";
/** Whether this draft is the one that fails its check: `once` until the check's reason came, or `always`. */
function slips(call: Call, number: string, state: string): boolean {
  const kind = data.slips[number]?.[state];
  return kind === "always" || (kind === "once" && !reasonOf(call).startsWith("Check: "));
}
const lastSegment = (path: unknown): string => String(path ?? "").replace(/\/+$/, "").split("/").pop() ?? "";
/** A resource the caller named that is not there stops the agent. */
function reach(path: unknown, what: string) {
  if (/^(missing|no-such.*)$/.test(lastSegment(path))) throw new Error(`${what} ${path} does not exist`);
}
/** The tracker's repository: the config's, else the origin of the folder. */
const slugOf = (call: Call): string => call.inputs.trackerConfig?.repo ?? data.slug;
function itemsOf(call: Call): Record<string, Item> {
  reach(call.inputs.repository, "the repository");
  const kind = data.repositories[slugOf(call)];
  if (!kind) throw new Error(`the tracker has no repository ${slugOf(call)}`);
  return kind === "none" ? {} : data.items;
}
function itemOf(call: Call, number: unknown): Item {
  const n = String(number).replace(/\D/g, "");
  const item = itemsOf(call)[n];
  if (!item) throw new Error(`the tracker has no item #${n}`);
  return item;
}
const bullets = (list: unknown[], none = "None."): string => (list.length ? list.map((x) => `- ${x}`).join("\n") : none);
const question = (q: any): string => (q && typeof q === "object" ? q.question : String(q));
const same = (a: unknown, b: unknown): boolean => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
/** A commit id, the same on every visit. */
function commitOf(s: string): string {
  let h = 7;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h.toString(16).padStart(8, "0").repeat(5);
}
const rolesOf = (labels: string[], mapping: Record<string, string>, roles: string[]) => roles.filter((r) => labels.includes(mapping[r]));
const CATEGORIES = ["bug", "enhancement"];
const STATES = ["needs-triage", "needs-info", "ready-for-agent", "ready-for-human", "wontfix"];

async function openItem(call: Call): Promise<Item> {
  return JSON.parse(await read(call, "/item.json"));
}
const judge = (item: Item): Item => {
  const j = data.judgments[item.number];
  if (!j) throw new Error(`no judgment on item #${item.number}`);
  return j;
};
/** What the item carries once the step has acted. */
function applied(call: Call, stateRole: string, categoryRole: string, closed: boolean, comment: string | undefined) {
  const n = String(call.inputs.itemNumber);
  const kind = call.inputs.itemType === "pr" ? "pull" : "issues";
  const commentLink = comment ? `https://github.com/${slugOf(call)}/${kind}/${n}#issuecomment-1${n}` : "";
  return { stateRole, categoryRole, closed, commentLink };
}

// ---- Shared by several states

async function verify(call: Call, state: string, ran: string) {
  reach(call.inputs.repository, "the repository");
  const item = await openItem(call);
  // An item the maintainer calls a bug, whose report holds no steps, cannot be reproduced.
  const v = judge(item).verification ?? { result: "insufficient", ran: ["none: the report gives no steps"], happened: "There is nothing to reproduce." };
  const lines = [`Result: ${v.result}`];
  if (v.codePath) lines.push(`Code path: ${v.codePath}`);
  if (v.result === "insufficient" && !slips(call, item.number, state)) lines.push("Recommendation: needs-info");
  await write(call, "/verification.md", `${lines.join("\n")}\n\n## ${ran}\n\n${bullets(v.ran)}\n\n## What happened\n\n${v.happened}`);
  return { outputs: { verificationResult: v.result }, summary: `${v.result}: ${v.happened}` };
}

/** What was settled: the grilling's decisions, and what the maintainer added to the direction. */
const decided = (call: Call): string[] => [
  ...(call.inputs.grillingDecisions ?? []).map((d: any) => `${d.question} ${d.answer}`),
  ...String(call.inputs.direction?.note ?? "").split("\n").filter(Boolean),
];
/** The code path of a confirmed verification, as verification.md gives it. */
async function confirmedPath(call: Call): Promise<string> {
  const v = await read(call, "/verification.md");
  return /^Result: confirmed/m.test(v) ? (/^Code path: (.*)$/m.exec(v)?.[1] ?? "") : "";
}
async function briefBody(call: Call, item: Item): Promise<string> {
  const path = await confirmedPath(call);
  return [
    `## Summary\n\n${item.title}`,
    `## Current behavior\n\n${item.body}`,
    `## Verification\n\n${path ? `Confirmed at ${path}.` : "Not confirmed by a run."}`,
    `## Decisions\n\n${bullets(decided(call))}`,
    "## Acceptance criteria\n\n- The behavior described above holds, and a test shows it.",
  ].join("\n\n");
}
const categoryOf = (call: Call, item: Item): string => call.inputs.direction?.category ?? rolesOf(item.labels, call.inputs.labelMapping, CATEGORIES)[0] ?? "";

async function close(call: Call, comment: string, state: string, category: string) {
  const item = await openItem(call);
  // A slip here leaves the item open: the check compares what the tracker holds.
  const closed = !slips(call, item.number, state);
  await write(call, "/closing-comment.md", `${call.inputs.disclaimer}\n\n${comment}`);
  return applied(call, "wontfix", category, closed, comment);
}

// ==== Configure

export async function ReadConfig(call: Call) {
  const { repository, issueTracker, trackerConfigPath, labelMappingPath } = call.inputs;
  reach(repository, "the repository");
  const none = {
    tool: issueTracker, prsInScope: false, external: "not said: there is no tracker config", bareNumbers: "not said: look the number up on the tracker",
  };
  const found = data.configs[lastSegment(trackerConfigPath)];
  if (trackerConfigPath && !found) throw new Error(`the tracker config ${trackerConfigPath} does not exist`);
  const outputs: Record<string, unknown> = { trackerConfig: trackerConfigPath ? { tool: issueTracker, ...found } : none };
  const labels = data.labels[lastSegment(labelMappingPath)];
  if (labels) outputs.labelMapping = labels; // no such file: nothing to return
  return { outputs, summary: outputs.labelMapping ? "Read the config and the labels." : "Read the config; there is no label mapping." };
}

export async function TellSetup(call: Call) {
  const at = call.inputs.labelMappingPath ? ` at ${call.inputs.labelMappingPath}` : "";
  await write(call, "/setup-message.md", `The label mapping of the triage roles is missing or incomplete${at}.\n\nPlease run /setup-matt-pocock-skills, then ask for the triage again.`);
  return { outputs: {}, summary: "Asked for the setup." };
}

// ==== Interpret

const WORDED: Array<[RegExp, string]> = [
  [/ready[- ]for[- ](an? )?(afk )?agents?/i, "ready-for-agent"],
  [/ready[- ]for[- ](an? )?humans?/i, "ready-for-human"],
  [/needs?[- ]info/i, "needs-info"],
  [/needs?[- ]triage/i, "needs-triage"],
  [/won'?t ?fix|\bclose\b/i, "wontfix"],
];
/** The comment they asked for: all that follows "with the comment:", quoted or not, else the quoted words. */
function commentIn(said: string): string {
  const after = /with the comment:\s*([\s\S]+)$/i.exec(said)?.[1].trim();
  if (after) return /^["“]([^"“”]+)["”]\.?$/.exec(after)?.[1] ?? after;
  return /["“]([^"”]+)["”]/.exec(said)?.[1] ?? "";
}
export async function InterpretRequest(call: Call) {
  const said = String(call.inputs.rephrasedRequest || call.inputs.request);
  const number = /#(\d+)/.exec(said)?.[1] ?? /\b(\d+)\b/.exec(said)?.[1];
  if (number) {
    const itemType = itemOf(call, number).type;
    const [order] = said.split(/["“]|with the comment:/i); // the comment's own words order nothing
    const state = WORDED.find(([words]) => words.test(order))?.[1];
    if (state && /\b(move|mark|set|label|close|put|make|send|return)\b/i.test(order)) {
      const comment = commentIn(said);
      return { outputs: { route: "override", itemNumber: number, itemType, requestedState: state, requestedComment: comment }, summary: `Move #${number} to ${state}.` };
    }
    return { outputs: { route: "triage", itemNumber: number, itemType }, summary: `Triage #${number}.` };
  }
  const route = /ready[- ]for[- ](an? )?(afk )?agent|pick up/i.test(said) ? "readyList" : /attention|triage|review|new|waiting|look at/i.test(said) ? "attention" : "unclear";
  return { outputs: { route }, summary: `Read as ${route}.` };
}

// ==== The two lists

export async function ListReady(call: Call) {
  const { labelMapping } = call.inputs;
  const readyItems = Object.entries(itemsOf(call))
    .filter(([, i]) => i.state === "open" && i.labels.includes(labelMapping["ready-for-agent"]))
    .map(([number, i]) => ({ number, title: i.title, type: i.type }));
  const lines = readyItems.map((i) => `#${i.number} [${i.type === "pr" ? "PR" : "issue"}] ${i.title}`);
  await write(call, "/ready.md", `## Ready for agents (${readyItems.length})\n\n${bullets(lines)}`);
  return { outputs: { readyItems }, summary: `${readyItems.length} items are ready.` };
}

const isNotes = (body: string): boolean => /^## Triage Notes/m.test(body);
const priorNotesOf = (i: Item) => i.comments.filter((c: Item) => isNotes(c.body));
function repliedTo(i: Item): boolean {
  const last = priorNotesOf(i).at(-1);
  return Boolean(last) && i.comments.some((c: Item) => c.author === i.author && c.createdAt > last.createdAt);
}
const TITLES: Array<[string, string]> = [
  ["unlabeled", "Unlabeled"],
  ["needs-triage", "needs-triage"],
  ["needs-info", "needs-info with new reporter activity"],
];
export async function ListAttention(call: Call) {
  const { trackerConfig, labelMapping } = call.inputs;
  const bucketOf = (i: Item): string | undefined => {
    const states = rolesOf(i.labels, labelMapping, STATES);
    if (!states.length) return "unlabeled"; // no state role: nobody has triaged it
    if (states.includes("needs-triage")) return "needs-triage";
    return states.includes("needs-info") && repliedTo(i) ? "needs-info" : undefined;
  };
  const all = Object.entries(itemsOf(call))
    .filter(([, i]) => i.state === "open" && bucketOf(i) && (i.type === "issue" || (trackerConfig.prsInScope && i.external)))
    .map(([number, i]) => ({ number, type: i.type, bucket: bucketOf(i) as string, author: i.author, external: i.external, date: i.createdAt, summary: i.title }))
    .sort((a, b) => (a.date < b.date ? -1 : 1));
  const candidates = TITLES.flatMap(([bucket]) => all.filter((c) => c.bucket === bucket));
  const parts = TITLES.map(([bucket, title]) => {
    const own = candidates.filter((c) => c.bucket === bucket);
    const tag = (type: string) => (trackerConfig.prsInScope ? `${type === "pr" ? "[PR]" : "[issue]"} ` : "");
    return `## ${title} (${own.length})\n\n${bullets(own.map((c) => `#${c.number} ${tag(c.type)}${c.date.slice(0, 10)}: ${c.summary}`))}`;
  });
  await write(call, "/attention.md", parts.join("\n\n"));
  return { outputs: { candidates }, summary: `${candidates.length} items need attention.` };
}

// ==== OpenItem

export async function ReadItem(call: Call) {
  const { labelMapping, itemNumber } = call.inputs;
  const { diff, external, ...item } = itemOf(call, itemNumber);
  await write(call, "/item.json", JSON.stringify({ number: String(itemNumber), ...item }, null, 2));
  if (diff) await write(call, "/diff.patch", diff);
  const outputs = {
    stateRoles: rolesOf(item.labels, labelMapping, STATES),
    categoryRoles: rolesOf(item.labels, labelMapping, CATEGORIES),
    priorNotes: priorNotesOf(item).map((c: Item) => ({ createdAt: c.createdAt, body: c.body })),
    reporterReplied: repliedTo(item),
    grilled: item.comments.some((c: Item) => /grilling session/i.test(c.body)),
  };
  return { outputs, summary: `Read #${itemNumber}: ${item.title}.` };
}

// ==== Evaluate

/** The bullets between two titles of the notes' template. */
const pointsOf = (body: string, from: RegExp, to?: RegExp): string[] => {
  const start = body.search(from);
  if (start < 0) return [];
  const rest = body.slice(start);
  const end = to ? rest.search(to) : -1;
  return (end < 0 ? rest : rest.slice(0, end)).split("\n").filter((l) => l.startsWith("- ")).map((l) => l.slice(2));
};
export async function ResumeNotes(call: Call) {
  const { priorNotes, currentState, reporterReplied } = call.inputs;
  const answers: Record<string, string> = judge(await openItem(call)).answered ?? {};
  const bodies: string[] = priorNotes.map((n: Item) => n.body);
  const once = (points: string[]) => [...new Set(points)]; // later notes repeat points and questions
  const established = once(bodies.flatMap((b) => pointsOf(b, /What we've established/, /What we still need/)));
  const asked = once(bodies.flatMap((b) => pointsOf(b, /What we still need/))).filter((q) => !/^(nothing|none)\.?$/i.test(q));
  const resolvedQuestions = asked.filter((q) => reporterReplied && answers[q]).map((q) => ({ question: q, answer: answers[q] }));
  const open = asked.filter((q) => !resolvedQuestions.some((r) => r.question === q));
  const returnedToTriage = currentState === "needs-info" && reporterReplied === true;
  await write(call, "/updated-picture.md", [
    `## Established so far\n\n${bullets(established)}`,
    `## Answered by the reporter\n\n${bullets(resolvedQuestions.map((r) => `${r.question} ${r.answer}`))}`,
    `## Still open\n\n${bullets(open)}`,
  ].join("\n\n"));
  return { outputs: { resolvedQuestions, returnedToTriage }, summary: `${resolvedQuestions.length} questions answered, ${open.length} open.` };
}

export async function GatherContext(call: Call) {
  reach(call.inputs.repository, "the repository");
  reach(call.inputs.skillDir, "the skill's folder");
  const j = judge(await openItem(call));
  const built = j.implementation === "none" ? "None found." : `Found at ${j.implementation}.`;
  await write(call, "/context.md", [
    `## Relevant code\n\n${j.relevantCode}`,
    `## ADRs\n\n${j.adrs}`,
    `## Existing implementation\n\n${built} Searched by domain concept in:\n\n${bullets(j.searchedIn)}`,
    `## Prior rejections\n\n${bullets(j.resemblingRejections)}`,
  ].join("\n\n"));
  return { outputs: { searchedIn: j.searchedIn, implementation: j.implementation, resemblingRejections: j.resemblingRejections }, summary: built };
}

export async function Recommend(call: Call) {
  const { searchedIn, implementation, resemblingRejections, resolvedQuestions } = call.inputs;
  const item = await openItem(call);
  const j = judge(item);
  const built = implementation !== "none";
  // A category that is no role is what the check sends back.
  const category = slips(call, item.number, "Recommend") ? "unclear" : j.category;
  const state = built ? "wontfix" : j.state;
  const openQuestions = j.openQuestions.filter((q: string) => !(resolvedQuestions ?? []).some((r: any) => same(question(r), q)));
  await write(call, "/recommendation.md", [
    `Category: ${category}\nState: ${state}\nAlready implemented: ${built ? `yes, at ${implementation}` : "no"}`,
    `## Reasoning\n\n${j.reasoning}`,
    `## Codebase summary\n\n${j.relevantCode}`,
    `## Searched\n\n${bullets(searchedIn)}`,
    `## Prior rejections\n\n${bullets(resemblingRejections)}`,
    `## Open questions\n\n${bullets(openQuestions)}`,
  ].join("\n\n"));
  return { outputs: { recommendedCategory: category, recommendedState: state, openQuestions }, summary: `Recommend ${category}, ${state}.` };
}

// ==== VerifyClaim

export const ReproduceBug = (call: Call) => verify(call, "ReproduceBug", "Steps run");
export const ConfirmDiff = (call: Call) => verify(call, "ConfirmDiff", "Commands run");

// ==== ShapeRequest

/** An answer that decides nothing leaves its question open. */
const undecided = (answer: unknown): boolean => /\bnot decided yet\b/i.test(String(answer));
export async function GrillRound(call: Call) {
  const { openQuestions, resolvedQuestions, grillingDecisions, roundAnswers } = call.inputs;
  const item = await openItem(call);
  const j = judge(item);
  const decisions: Array<{ question: string; answer: string }> = [...(grillingDecisions ?? [])];
  for (const a of roundAnswers ?? []) if (!undecided(a.answer) && !decisions.some((d) => same(d.question, a.question))) decisions.push(a);
  const resolved = [...decisions, ...(resolvedQuestions ?? [])].map(question);
  const isOpen = (q: string) => !resolved.some((r) => same(r, q));
  const rounds: string[][] = j.rounds ?? [openQuestions.map(question)];
  const roundQuestions = rounds.map((r) => r.filter(isOpen)).find((r) => r.length) ?? [];
  const recordedDecisions = decisions
    .filter((d) => j.records?.[d.question])
    .map((d) => ({ file: j.records[d.question], commit: commitOf(`${item.number} ${d.question}`) }));
  return { outputs: { grillingDecisions: decisions, roundQuestions, recordedDecisions }, summary: `${decisions.length} decided, ${roundQuestions.length} asked.` };
}

// ==== The outcome

export async function PostAgentBrief(call: Call) {
  reach(call.inputs.skillDir, "the skill's folder");
  const item = await openItem(call);
  const body = await briefBody(call, item);
  await write(call, "/agent-brief.md", slips(call, item.number, "PostAgentBrief") ? body : `${call.inputs.disclaimer}\n\n${body}`);
  return { outputs: { appliedRoles: applied(call, "ready-for-agent", categoryOf(call, item), false, body) }, summary: "Posted the agent brief." };
}

export async function PostHumanBrief(call: Call) {
  reach(call.inputs.skillDir, "the skill's folder");
  const item = await openItem(call);
  const why = `## Why this can't be delegated\n\n${judge(item).humanReason ?? "It needs a maintainer's judgment call."}`;
  const body = await briefBody(call, item);
  const parts = slips(call, item.number, "PostHumanBrief") ? [call.inputs.disclaimer, body] : [call.inputs.disclaimer, body, why];
  await write(call, "/human-brief.md", parts.join("\n\n"));
  return { outputs: { appliedRoles: applied(call, "ready-for-human", categoryOf(call, item), false, body) }, summary: "Posted the human brief." };
}

export async function PostTriageNotes(call: Call) {
  const { openQuestions, resolvedQuestions, grillingDecisions, roundQuestions, direction } = call.inputs;
  const item = await openItem(call);
  const picture = await read(call, "/updated-picture.md");
  const earlier = pointsOf(picture, /## Established so far/, /## Answered/);
  const known = [...(resolvedQuestions ?? []), ...(grillingDecisions ?? [])];
  const isOpen = (q: string) => !known.some((k) => same(question(k), q)) && !String(direction?.note ?? "").includes(q);
  const asked = (roundQuestions?.length ? roundQuestions : openQuestions).map(question).filter(isOpen);
  const established = [`The request: ${item.title}.`, ...earlier, ...(resolvedQuestions ?? []).map((k: any) => `${k.question} ${k.answer}`), ...decided(call)];
  const path = await confirmedPath(call);
  if (path) established.push(`The claim is confirmed at ${path}.`);
  const questions = slips(call, item.number, "PostTriageNotes")
    ? ["Please provide more info"]
    : asked.length ? asked : [judge(item).questionToReporter ?? `What exactly do you do, step by step, when you need "${item.title}"?`];
  await write(call, "/triage-notes.md", `${call.inputs.disclaimer}\n\n## Triage Notes\n\n**What we've established so far:**\n\n${bullets(established)}\n\n**What we still need from you (@${item.author}):**\n\n${bullets(questions)}`);
  return { outputs: { appliedRoles: applied(call, "needs-info", categoryOf(call, item), false, "notes") }, summary: "Posted the triage notes." };
}

export async function CloseImplemented(call: Call) {
  const { implementation, direction } = call.inputs;
  const appliedRoles = await close(call, `Thank you for the request. This already exists: ${implementation}.`, "CloseImplemented", direction.category);
  return { outputs: { appliedRoles }, summary: "Closed as already implemented." };
}
export async function RejectBug(call: Call) {
  const why = String(call.inputs.direction.note || "we do not plan to change this behavior").replace(/\.\s*$/, "");
  const appliedRoles = await close(call, `Thank you for the report. We looked into it and will not act on it: ${why}.`, "RejectBug", "bug");
  return { outputs: { appliedRoles }, summary: "Closed the rejected bug." };
}
export async function RejectEnhancement(call: Call) {
  const { outOfScopeDir, skillDir, direction } = call.inputs;
  reach(skillDir, "the skill's folder");
  const item = await openItem(call);
  const slug = item.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const path = `${String(outOfScopeDir).replace(/\/*$/, "/")}${slug}.md`;
  const link = `https://github.com/${slugOf(call)}/blob/main/${path}`;
  const why = direction.note || judge(item).reasoning;
  await write(call, "/rejection-record.md", `# ${item.title}\n\nRejected: ${why}\n\nRequested in #${item.number}.`);
  const appliedRoles = await close(call, `Thank you for the idea. We decided not to do this; the reasons are recorded here: ${link}`, "RejectEnhancement", "enhancement");
  return { outputs: { rejectionRecord: { path, commit: commitOf(path), link }, appliedRoles }, summary: "Recorded the rejection and closed." };
}

export async function KeepInTriage(call: Call) {
  const item = await openItem(call);
  const points = [...decided(call)];
  const progress = judge(item).progress;
  if (progress) points.push(progress);
  if (points.length) await write(call, "/progress-comment.md", `${call.inputs.disclaimer}\n\nWhere the evaluation stands:\n\n${bullets(points)}`);
  return { outputs: { appliedRoles: applied(call, "needs-triage", categoryOf(call, item), false, points[0]) }, summary: "Kept in triage." };
}

// ==== Override

export async function ApplyOverride(call: Call) {
  const { itemNumber, requestedState, overridePlan, labelMapping, disclaimer } = call.inputs;
  const item = itemOf(call, itemNumber);
  if (overridePlan.comment) await write(call, "/override-comment.md", `${disclaimer}\n\n${overridePlan.comment}`);
  const category = rolesOf(item.labels, labelMapping, CATEGORIES)[0] ?? "";
  // A slip leaves the old state label beside the new one.
  const kept = slips(call, String(itemNumber), "ApplyOverride") ? rolesOf(item.labels, labelMapping, STATES).filter((r) => r !== requestedState) : [];
  const stateRole = [requestedState, ...kept].join(", ");
  return { outputs: { appliedRoles: applied(call, stateRole, category, overridePlan.close, overridePlan.comment) }, summary: `Moved #${itemNumber} to ${requestedState}.` };
}
