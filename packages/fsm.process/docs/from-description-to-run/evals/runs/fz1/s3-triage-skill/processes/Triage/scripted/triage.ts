// Triage's stand-ins, exported under the state's name: they play the triage agent offline.
// They read the outside world from world.json, a copy of the fakes: the working tree by the last segment of `repository`,
// the tracker by the name its config gives. They judge by judgments.json, keyed by what the agent reads. A slip there is a first try that misses a
// rule the state's check holds; the next visit follows the reason.
import judgments from "./judgments.json";
import world from "./world.json";

type Json = Record<string, any>;
type Call = {
  prompt: string;
  inputs: Json;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};

const CATEGORIES = ["bug", "enhancement"];
const STATES = ["needs-triage", "needs-info", "ready-for-agent", "ready-for-human", "wontfix"];
const NORMAL: Record<string, string[]> = {
  unlabeled: ["needs-triage"],
  "needs-triage": ["needs-info", "ready-for-agent", "ready-for-human", "wontfix"],
  "needs-info": ["needs-triage"],
};
const ONLY_REPORTER = "only the reporter can answer";

async function read(call: Call, path: string): Promise<string> {
  const decoder = new TextDecoder();
  let out = "";
  for await (const chunk of call.files.read(`/${path}`)) out += decoder.decode(chunk, { stream: true });
  return out + decoder.decode();
}
async function readJson(call: Call, path: string): Promise<Json | undefined> {
  const raw = await read(call, path);
  return raw.trim() ? JSON.parse(raw) : undefined;
}
const write = (call: Call, path: string, content: string) => call.files.write(`/${path}`, [new TextEncoder().encode(content)]);
const writeJson = (call: Call, path: string, value: unknown) => write(call, path, `${JSON.stringify(value, null, 2)}\n`);
const done = (summary: string) => ({ outputs: {}, summary });

/** The check's reason this state came back with. */
const checkReason = (call: Call) => /## How the previous visit ended\n\n(Check: .*)/.exec(call.prompt)?.[1];
/** Whether this try misses the state's rule: the first one, or every one. */
function slips(call: Call, state: string, ...keys: string[]): boolean {
  const kind = keys.map((k) => (judgments.slips as Json)[k]?.[state]).find(Boolean);
  return kind === "always" || (kind === "once" && !checkReason(call));
}

function repositoryAt(path: unknown): Json {
  const name = String(path).split("/").filter(Boolean).at(-1) ?? "";
  const repo = (world.repos as Json)[name];
  if (!repo) throw new Error(`no repository at ${path}`);
  return repo;
}
/** The tracker that setup.json names; it throws where `gh` could not resolve the repository. */
function trackerAt(setup: Json): Json {
  const tracker = (world.trackers as Json)[setup.trackerRepository];
  if (!tracker) throw new Error(`the tracker has no repository ${setup.trackerRepository}`);
  return tracker;
}
/** A guide's text, by its absolute path or relative to the repository; undefined when there is none. */
function guideAt(path: unknown, repo: Json): string | undefined {
  const p = String(path);
  return p.startsWith("/") ? Object.entries(world.guides as Json).find(([end]) => p.endsWith(`/${end}`))?.[1] : repo.files[p];
}
const keyOf = (item: Json) => `${item.repository}#${item.number}`;
function judgmentOf(item: Json): Json {
  const j = (judgments.items as Json)[keyOf(item)];
  if (!j) throw new Error(`no judgment of ${keyOf(item)}`);
  return j;
}

/** The label of each role: a table's rows, or the sentence that says the labels are the role names themselves. */
function labelsIn(mapping: string): Json {
  const roles = [...CATEGORIES, ...STATES];
  const out: Json = {};
  for (const row of mapping.split("\n").filter((l) => l.trim().startsWith("|"))) {
    const [role, label] = row.split("|").slice(1).map((c) => c.trim().replace(/^`|`$/g, ""));
    if (roles.includes(role) && label) out[role] = label;
  }
  const same = /role names themselves:(.*)/.exec(mapping)?.[1] ?? "";
  for (const [, name] of same.matchAll(/`([^`]+)`/g)) if (roles.includes(name)) out[name] = name;
  return out;
}
const rolesOf = (labels: string[], mapping: Json, roles: string[]) => roles.filter((r) => labels.includes(mapping[r]));
const byAge = (a: Json, b: Json) => Date.parse(a.createdAt) - Date.parse(b.createdAt);
const isNotes = (c: Json) => /^## Triage Notes/m.test(c.body);
/** The list items under a bold heading that starts with `title`. */
function pointsUnder(md: string, title: string): string[] {
  const rest = md.split(`**${title}`)[1]?.split("\n").slice(1).join("\n").split("\n**")[0] ?? "";
  return rest.split("\n").filter((l) => l.startsWith("- ")).map((l) => l.slice(2).trim());
}

// ---- Request ----

export async function CheckSetup(call: Call) {
  const { trackerConfig, labelMapping } = call.inputs;
  const repo = repositoryAt(call.inputs.repository);
  const config = repo.files[trackerConfig];
  const mapping = repo.files[labelMapping];
  const labels = labelsIn(mapping ?? "");
  const unmapped = [...CATEGORIES, ...STATES].filter((r) => !labels[r]);
  const missing = [
    ...(config ? [] : [trackerConfig]),
    ...(mapping ? (unmapped.length ? [`${labelMapping} (no label for ${unmapped.join(", ")})`] : []) : [labelMapping]),
  ];
  if (missing.length) {
    await writeJson(call, "setup.json", { complete: false, missing });
    return done("The setup is missing.");
  }
  const trackerRepository = /\bof `([^`\s]+\/[^`\s]+)`/.exec(config)?.[1] ?? "";
  if (slips(call, "CheckSetup", trackerRepository)) delete labels.wontfix;
  await writeJson(call, "setup.json", {
    complete: true,
    missing: [],
    trackerRepository,
    prsInScope: /request surface: \**yes\b/i.test(config),
    external: /^[-*]?\s*External: (.*)$/m.exec(config)?.[1] ?? null,
    labels,
  });
  return done("The setup is complete.");
}

/** The nearest state role a request's wording names. */
function stateIn(words: string): string | undefined {
  const named = STATES.find((s) => words.includes(s));
  if (named) return named;
  if (/ready for (an )?agents?/.test(words)) return "ready-for-agent";
  if (/ready for (a )?(human|person|people)/.test(words)) return "ready-for-human";
  return undefined;
}

export async function InterpretRequest(call: Call) {
  const request = String(call.inputs.request);
  const words = request.toLowerCase();
  const known = (judgments.requests as Json)[request];
  const numbers = [...words.matchAll(/#(\d+)/g)].map((m) => Number(m[1]));
  const state = stateIn(words);
  const reason = /already (there|exists|implemented)/.test(words)
    ? "alreadyImplemented"
    : /rejected bug|works as intended/.test(words)
      ? "rejectedBug"
      : /rejected enhancement|out of scope/.test(words)
        ? "rejectedEnhancement"
        : null;
  const out: Json = { route: "unclear", itemNumber: null, state: null, reason: null, reasonWords: null };
  if (known) Object.assign(out, { route: known.route, state: checkReason(call) ? known.state : known.first });
  else if (numbers.length === 1 && state && /\b(move|close|mark|set|put)\b/.test(words)) {
    // What follows a colon is the maintainer's word for the comment.
    Object.assign(out, { route: "override", itemNumber: numbers[0], state, reason: state === "wontfix" ? reason : null, reasonWords: /: (.+)$/.exec(request)?.[1] ?? null });
  } else if (numbers.length === 1 && !state && /\b(look at|triage|evaluate)\b/.test(words)) Object.assign(out, { route: "triage", itemNumber: numbers[0] });
  else if (!numbers.length && state) Object.assign(out, { route: "roleList", state });
  else if (!numbers.length && /attention/.test(words)) out.route = "attention";
  await writeJson(call, "request.json", out);
  return done(`Read as ${out.route}.`);
}

// ---- Lists ----

export async function QueryTracker(call: Call) {
  const setup = (await readJson(call, "setup.json")) as Json;
  const { route, state } = call.inputs.triageRequest;
  repositoryAt(call.inputs.repository);
  const open = trackerAt(setup).items
    .filter((i: Json) => i.open && (i.kind !== "PR" || (setup.prsInScope && !["OWNER", "MEMBER", "COLLABORATOR"].includes(i.authorAssociation))))
    .sort(byAge);
  const entry = (i: Json, dates: Json = {}) => ({
    number: i.number,
    kind: i.kind,
    tag: setup.prsInScope ? `[${i.kind}]` : null,
    title: i.title,
    author: i.author,
    createdAt: i.createdAt,
    ...(i.kind === "PR" ? { external: true } : {}),
    about: i.body.split(/(?<=[.!?])\s/)[0],
    ...dates,
  });
  const carrying = (role: string) => open.filter((i: Json) => i.labels.includes(setup.labels[role]));
  const bucket = (name: string, items: Json[]) => ({ name, count: items.length, items });
  const answered = carrying("needs-info").flatMap((i: Json) => {
    const lastNotesAt = i.comments.filter(isNotes).at(-1)?.createdAt;
    const reporterActivityAt = i.comments.filter((c: Json) => c.author === i.author).at(-1)?.createdAt;
    return Date.parse(reporterActivityAt) > Date.parse(lastNotesAt) ? [entry(i, { lastNotesAt, reporterActivityAt })] : [];
  });
  const buckets =
    route === "roleList"
      ? [bucket(state, carrying(state).map((i: Json) => entry(i)))]
      : [
          bucket("unlabeled", open.filter((i: Json) => !rolesOf(i.labels, setup.labels, STATES).length).map((i: Json) => entry(i))),
          bucket("needs-triage", carrying("needs-triage").map((i: Json) => entry(i))),
          bucket("needs-info", answered),
        ];
  if (slips(call, "QueryTracker", setup.trackerRepository)) buckets[0].count += 1;
  await writeJson(call, "list.json", { repository: setup.trackerRepository, prsInScope: setup.prsInScope, buckets });
  return done(`Listed ${buckets.map((b) => `${b.count} ${b.name}`).join(", ")}.`);
}

export async function PresentList(call: Call) {
  const list = (await readJson(call, "list.json")) as Json;
  const line = (i: Json) => `- ${i.tag ? `${i.tag} ` : ""}#${i.number} (${i.createdAt.slice(0, 10)}): ${i.title}. ${i.about}`;
  const parts = list.buckets.map((b: Json) => `## ${b.name} (${b.count})\n\n${b.items.map(line).join("\n") || "None."}\n`);
  if (slips(call, "PresentList", list.repository)) parts.pop();
  await write(call, "list.md", parts.join("\n") || "Nothing.\n");
  return done("Wrote the list.");
}

// ---- The item ----

export async function FetchItem(call: Call) {
  const setup = (await readJson(call, "setup.json")) as Json;
  const { itemNumber } = call.inputs.triageRequest;
  repositoryAt(call.inputs.repository);
  const found = trackerAt(setup).items.find((i: Json) => i.number === itemNumber);
  if (!found) throw new Error(`no issue or PR #${itemNumber} in ${setup.trackerRepository}`);
  const stateRoles = rolesOf(found.labels, setup.labels, STATES);
  const item: Json = {
    repository: setup.trackerRepository,
    number: found.number,
    kind: found.kind,
    url: `https://github.com/${setup.trackerRepository}/${found.kind === "PR" ? "pull" : "issues"}/${found.number}`,
    title: found.title,
    body: found.body,
    author: found.author,
    createdAt: found.createdAt,
    updatedAt: found.updatedAt,
    open: found.open,
    labels: found.labels,
    categoryRoles: rolesOf(found.labels, setup.labels, CATEGORIES),
    stateRoles: slips(call, "FetchItem", `${setup.trackerRepository}#${itemNumber}`) ? [] : stateRoles,
    comments: found.comments,
    diff: found.diff ?? null,
  };
  await writeJson(call, "item.json", item);
  return done(`Read ${keyOf(item)}.`);
}

export async function ReviewPriorNotes(call: Call) {
  const item = (await readJson(call, "item.json")) as Json;
  const prior = item.comments.filter(isNotes);
  const judged = (judgments.items as Json)[keyOf(item)]?.notes ?? {};
  const established = prior.flatMap((c: Json) => pointsUnder(c.body, "What we've established so far"));
  // What the reporter wrote after some notes, up to the next ones, answers them, unless the judgment says otherwise.
  const questions = prior.flatMap((c: Json) => {
    const later = item.comments.slice(item.comments.indexOf(c) + 1);
    const next = later.findIndex(isNotes);
    const reply = (next < 0 ? later : later.slice(0, next)).filter((x: Json) => x.author === item.author).map((x: Json) => x.body).join(" ");
    return pointsUnder(c.body, "What we still need from you").map((question) => ({
      question,
      status: reply ? "answered" : "outstanding",
      answer: reply || null,
      ...judged[question],
    }));
  });
  const show = (rows: string[]) => rows.map((r) => `- ${r}`).join("\n") || "None.";
  const answered = questions.filter((q: Json) => q.status !== "outstanding").map((q: Json) => `${q.question} ${q.answer}`);
  const open = questions.filter((q: Json) => q.status === "outstanding").map((q: Json) => q.question);
  await writeJson(call, "notes.json", { established, questions: slips(call, "ReviewPriorNotes", keyOf(item)) ? [] : questions });
  await write(call, "picture.md", `## Established so far\n\n${show(established)}\n\n## Answered since\n\n${show(answered)}\n\n## Still outstanding\n\n${show(open)}\n`);
  return done(`${answered.length} answered, ${open.length} outstanding.`);
}

export async function GatherContext(call: Call) {
  const item = (await readJson(call, "item.json")) as Json;
  const { adrFolder, glossaryPath, outOfScopeFolder } = call.inputs;
  const repo = repositoryAt(call.inputs.repository);
  const j = judgmentOf(item);
  const glossary = [...(repo.files[glossaryPath] ?? "").matchAll(/^- \*\*([^*]+)\*\*/gm)].map((m) => m[1]);
  const said = `${item.title} ${item.body}`.toLowerCase();
  const inside = (folder: string) => Object.keys(repo.files).filter((p) => p.startsWith(`${String(folder).replace(/\/+$/, "")}/`));
  const rejectionsRead = inside(outOfScopeFolder);
  await writeJson(call, "context.json", {
    codePaths: j.codePaths,
    adrs: inside(adrFolder).map((path) => ({ path, note: repo.files[path].split("\n")[0].replace(/^# /, "") })),
    terms: glossary.filter((t) => said.includes(t.toLowerCase())),
    searched: slips(call, "GatherContext", keyOf(item)) ? [] : j.searched,
    implemented: j.implemented ?? false,
    location: j.location ?? null,
    rejectionsRead,
    rejections: (j.rejections ?? []).filter((r: Json) => rejectionsRead.includes(r.path)),
  });
  return done("Gathered the context.");
}

export async function Recommend(call: Call) {
  const item = (await readJson(call, "item.json")) as Json;
  const context = (await readJson(call, "context.json")) as Json;
  const j = judgmentOf(item);
  const list = (rows: string[]) => rows.map((r) => `- ${r}`).join("\n") || "None.";
  const lines = [
    `**Category:** ${j.category}`,
    `**State:** ${slips(call, "Recommend", keyOf(item)) ? "unsure" : j.state}`,
    ...(j.state === "wontfix" ? [`**Reason:** ${j.reason}`] : []),
    `\n## Reasoning\n\n${j.why} The item is ${call.inputs.currentState} now.`,
    `\n## Where I looked\n\n${list(context.searched.map((s: Json) => `${s.where}: ${s.concept}`))}`,
    `\n## Resembling rejections\n\n${list(context.rejections.map((r: Json) => `${r.path}: ${r.resemblance}`))}`,
    `\n## Codebase summary\n\n**Already implemented:** ${context.implemented ? `yes, ${context.location}` : "no"}`,
    `\n${list(context.codePaths.map((p: Json) => `${p.path}: ${p.note}`))}`,
  ];
  await write(call, "recommendation.md", `${lines.join("\n")}\n`);
  return done(`Recommended ${j.state}.`);
}

export async function VerifyClaim(call: Call) {
  const item = (await readJson(call, "item.json")) as Json;
  repositoryAt(call.inputs.repository);
  const found = judgmentOf(item).verification;
  if (!found) throw new Error(`nothing to verify ${keyOf(item)} with`);
  await writeJson(call, "verification.json", { ...found, ...(slips(call, "VerifyClaim", keyOf(item)) ? { codePath: null } : {}) });
  return done(`The claim: ${found.result}.`);
}

// ---- Grilling ----

export async function AskRound(call: Call) {
  const item = (await readJson(call, "item.json")) as Json;
  // A last round without answers is this state's own earlier try.
  const earlier = ((await readJson(call, "rounds.json"))?.rounds ?? []).filter((r: Json) => r.answers?.length);
  const round = earlier.length + 1;
  const questions = judgmentOf(item).grilling?.[round - 1] ?? [`What is still undecided about "${item.title}" after round ${round - 1}?`];
  const resolved = (await readJson(call, "notes.json"))?.questions?.[0]?.question;
  await writeJson(call, "rounds.json", {
    rounds: [...earlier, { round, questions: slips(call, "AskRound", keyOf(item)) && resolved ? [resolved, ...questions] : questions }],
  });
  return done(`Asked round ${round}.`);
}

export async function RecordRound(call: Call) {
  const item = (await readJson(call, "item.json")) as Json;
  const { rounds } = (await readJson(call, "rounds.json")) as Json;
  const { answers, inShape } = call.inputs.roundAnswers;
  const files = repositoryAt(call.inputs.repository).files;
  const last = rounds.at(-1);
  const given = String(answers).split("\n").map((a) => a.trim()).filter(Boolean);
  const own = last.questions.map((_: string, i: number) => {
    const a = i === last.questions.length - 1 ? given.slice(i).join(" ") : given[i];
    return a.toLowerCase().includes(ONLY_REPORTER) ? ONLY_REPORTER : a;
  });
  const decisions = last.questions.flatMap((q: string, i: number) => {
    if (own[i] === ONLY_REPORTER) return [];
    const kind = (judgments.decisions as Json)[q] ?? { settles: "other" };
    const adrs = String(call.inputs.adrFolder).replace(/\/+$/, "");
    const file = kind.settles === "term" ? call.inputs.glossaryPath : kind.settles === "architecture" ? `${adrs}/${kind.adr}` : null;
    return [{ decision: kind.term ? `${kind.term}: ${own[i]}` : `${q} ${own[i]}`, settles: kind.settles, file }];
  });
  // What the real agent changes in the repository is described here: the files, new or edited.
  const filesChanged = [...new Set(decisions.map((x: Json) => x.file).filter(Boolean))];
  const recorded = { ...last, answers: own, inShape, decisions, filesChanged, changes: filesChanged.map((f) => `${files[f as string] ? "edited" : "wrote"} ${f}`) };
  if (slips(call, "RecordRound", keyOf(item))) recorded.filesChanged = [];
  await writeJson(call, "rounds.json", { rounds: [...rounds.slice(0, -1), recorded] });
  return done(`Recorded round ${last.round}: ${decisions.length} decision(s).`);
}

// ---- Override ----

export async function AssessOverride(call: Call) {
  const item = (await readJson(call, "item.json")) as Json;
  const { state, reason } = call.inputs.triageRequest;
  const current = call.inputs.currentState;
  const own = item.categoryRoles;
  const category = own.length === 1 ? own[0] : judgmentOf(item).category;
  const replied = item.comments.length > 0 && item.comments.at(-1).author === item.author;
  const why = !item.open
    ? "The item is closed."
    : !NORMAL[current]?.includes(state)
      ? `An item normally does not go from ${current} to ${state}.`
      : current === "needs-info" && !replied
        ? "The reporter has not replied yet."
        : null;
  const questions = [
    ...(why ? [{ about: "transition", question: `${why} Go ahead?` }] : []),
    ...(state === "wontfix" && !reason ? [{ about: "reason", question: "Why is it a wontfix: already implemented, a rejected bug or a rejected enhancement?" }] : []),
    ...(own.length !== 1 ? [{ about: "category", question: `The item carries ${own.length ? "both category roles" : "no category role"}. Is ${category} right?` }] : []),
    ...(state === "ready-for-agent" ? [{ about: "brief", question: "Write an agent brief?" }] : []),
  ];
  if (slips(call, "AssessOverride", keyOf(item))) questions.pop();
  await writeJson(call, "override.json", { state, category, reason: reason ?? null, unusual: why !== null, why, questions });
  return done(`${questions.length} question(s).`);
}

// ---- The comment ----

/** What a comment is written from: the input files, else what the item and the code show. */
async function material(call: Call) {
  const { direction, repository } = call.inputs;
  const repo = repositoryAt(repository);
  const item = (await readJson(call, "item.json")) as Json;
  const j = judgmentOf(item);
  const context = (await readJson(call, "context.json")) ?? { codePaths: j.codePaths, implemented: j.implemented, location: j.location };
  const verification = await readJson(call, "verification.json");
  const rounds: Json[] = ((await readJson(call, "rounds.json"))?.rounds ?? []).filter((r: Json) => r.answers?.length);
  const notes = await readJson(call, "notes.json");
  const questions: Json[] = notes?.questions ?? [];
  const decisions: string[] = rounds.flatMap((r) => r.decisions.map((x: Json) => x.decision));
  const answers: string[] = questions.filter((q) => q.status !== "outstanding").map((q) => q.answer);
  const tried: string[] = (verification?.steps ?? []).map((s: Json) => `Tried: ${s.did}. Result: ${s.gave}.`);
  return { repo, item, j, category: direction.category ?? j.category, context, verification, rounds, established: (notes?.established ?? []) as string[], questions, decisions, answers, tried };
}
const bulleted = (rows: string[]) => rows.map((r) => `- ${r}`).join("\n");
/** The comment under its disclaimer, with the maintainer's additions; a slip forgets the disclaimer. */
async function comment(call: Call, state: string, item: Json, parts: string[], given: { disclaimer: string; additions?: string }) {
  const body = [...parts, ...(given.additions ? [`Maintainer's note: ${given.additions}`] : [])].join("\n\n");
  await write(call, "comment.md", `${slips(call, state, keyOf(item)) ? "" : `${given.disclaimer}\n\n`}${body}\n`);
  return done(`Drafted the comment on ${keyOf(item)}.`);
}
/** A brief's parts: by the guide's headings when there is a guide, else the standard ones. */
function briefParts(title: string, m: Awaited<ReturnType<typeof material>>, guide: string | undefined): string[] {
  const paths = m.context.codePaths.map((p: Json) => `\`${p.path}\`: ${p.note}`);
  if (guide) {
    // The guide wants behavior, not line numbers.
    const at = m.verification?.result === "confirmed" ? [`Confirmed in \`${m.verification.codePath.split(":")[0]}\`.`] : [];
    const settled = [...m.answers, ...m.decisions];
    const b = m.j.brief ?? { summary: `${m.item.title}.`, current: m.item.body, desired: m.item.title, criteria: [`"${m.item.title}" is settled`], outOfScope: "Everything else." };
    return [
      `## ${title}`,
      `**Category:** ${m.category}`,
      `**Summary:** ${b.summary}`,
      `**Current behavior:** ${b.current}`,
      `**Desired behavior:** ${b.desired}${settled.length ? `\n\n${bulleted(settled)}` : ""}`,
      `**Key interfaces:**\n\n${bulleted(paths)}`,
      `**Acceptance criteria:**\n\n${b.criteria.map((c: string) => `- [ ] ${c}`).join("\n")}`,
      `**Verification:**\n\n${bulleted([...m.tried, ...at, "Run `npm test`."])}`,
      `**Out of scope:** ${b.outOfScope}`,
    ];
  }
  const confirmed = m.verification?.result === "confirmed" ? [`Confirmed at \`${m.verification.codePath}\`.`] : [];
  return [
    `## ${title}`,
    `**Problem:** ${m.item.title}. ${m.item.body}`,
    `**Context and code paths:**\n\n${bulleted([...paths, ...confirmed, ...m.answers, ...m.decisions])}`,
    `**Acceptance criteria:**\n\n- [ ] "${m.item.title}" is settled as described above.\n- [ ] A test covers it.`,
    `**Verification:**\n\n${bulleted([...m.tried, "Run the tests."])}`,
  ];
}

export async function WriteAgentBrief(call: Call) {
  const { direction, disclaimer } = call.inputs;
  const m = await material(call);
  return comment(call, "WriteAgentBrief", m.item, briefParts("Agent Brief", m, guideAt(call.inputs.agentBriefGuide, m.repo)), { disclaimer, additions: direction.additions });
}

export async function WriteHumanBrief(call: Call) {
  const { direction, disclaimer } = call.inputs;
  const m = await material(call);
  const why = m.item.kind === "PR" ? "Merging it is a person's judgment call." : `It takes a judgment call: ${m.j.why}`;
  return comment(call, "WriteHumanBrief", m.item, [...briefParts("Human Brief", m, guideAt(call.inputs.agentBriefGuide, m.repo)), `**Why this can't be delegated:** ${why}`], { disclaimer, additions: direction.additions });
}

export async function WriteTriageNotes(call: Call) {
  const { direction, disclaimer } = call.inputs;
  const m = await material(call);
  const left = m.rounds.flatMap((r) => r.questions.filter((_: string, i: number) => r.answers[i] === ONLY_REPORTER));
  const settled = m.rounds.flatMap((r) => r.questions.filter((_: string, i: number) => r.answers[i] !== ONLY_REPORTER));
  const wanted: string[] = m.j.ask ?? m.questions.filter((q) => q.status === "outstanding").map((q) => q.question);
  const open = [...new Set([...wanted, ...left])].filter((q) => !settled.includes(q));
  const established = [...new Set([...m.established, ...m.tried, ...m.answers, ...m.decisions])];
  const parts = [
    "## Triage Notes",
    `**What we've established so far:**\n\n${bulleted(established.length ? established : [m.j.why])}`,
    `**What we still need from you (@${m.item.author}):**\n\n${bulleted(open.length ? open : [`Which exact command shows "${m.item.title}"?`])}`,
  ];
  return comment(call, "WriteTriageNotes", m.item, parts, { disclaimer, additions: direction.additions });
}

export async function PointToImplementation(call: Call) {
  const { direction, disclaimer } = call.inputs;
  const m = await material(call);
  const { files } = m.repo;
  // Without a found implementation, the code path that does the nearest thing, when the file exists.
  const location = m.context.implemented ? m.context.location : m.context.codePaths[0]?.path;
  if (!files[location]) throw new Error(`no implementation found for ${keyOf(m.item)}`);
  return comment(call, "PointToImplementation", m.item, [`Thank you, @${m.item.author}. This already exists: it lives in \`${location}\`. ${m.j.why}`], { disclaimer, additions: direction.additions });
}

export async function ExplainRejection(call: Call) {
  const { direction, disclaimer } = call.inputs;
  const m = await material(call);
  const parts = [`Thank you for the report, @${m.item.author}.`, `**Why we won't action this:** ${m.j.why}`];
  return comment(call, "ExplainRejection", m.item, parts, { disclaimer, additions: direction.additions });
}

export async function RecordRejection(call: Call) {
  const { direction, disclaimer, outOfScopeFolder, outOfScopeGuide } = call.inputs;
  const m = await material(call);
  const { files } = m.repo;
  const idea = m.j.rejection ?? {};
  const title = idea.title ?? m.item.title;
  const slug = idea.record ?? title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const path = `${String(outOfScopeFolder).replace(/\/+$/, "")}/${slug}.md`;
  const scope = idea.scope ?? `"${title}" is out of scope.`;
  // A file that records the idea already gets this request's number; a new one follows the guide, when there is one.
  const text = files[path]
    ? files[path].replace(/^(\*\*Prior requests:\*\*.*)$/m, `$1, #${m.item.number}`)
    : guideAt(outOfScopeGuide, m.repo)
      ? `# ${title}\n\n${scope}\n\n**Reason:** ${m.j.why}\n\n**Prior requests:** #${m.item.number}\n`
      : `# ${title}\n\n${scope}\n\n## Why this is out of scope\n\n${m.j.why}\n\n## Prior requests\n\n- #${m.item.number}: ${m.item.title}\n`;
  await writeJson(call, "rejection.json", { path, text });
  const parts = [`Thank you for the idea, @${m.item.author}. It is out of scope: ${m.j.why} The decision is recorded in [${path}](${path}).`];
  return comment(call, "RecordRejection", m.item, parts, { disclaimer, additions: direction.additions });
}

export async function WriteProgress(call: Call) {
  const { direction, disclaimer } = call.inputs;
  const m = await material(call);
  const parts = ["## Triage Progress", `**What we've established so far:**\n\n${bulleted([...m.tried, ...m.answers, ...m.decisions])}`];
  return comment(call, "WriteProgress", m.item, parts, { disclaimer, additions: direction.additions });
}

// ---- Applying it ----

// applied.json describes what the real agent changes on the tracker.
export async function ApplyOutcome(call: Call) {
  const item = (await readJson(call, "item.json")) as Json;
  const setup = (await readJson(call, "setup.json")) as Json;
  const draft = await read(call, "comment.md");
  const rejection = await readJson(call, "rejection.json");
  const rounds: Json[] = (await readJson(call, "rounds.json"))?.rounds ?? [];
  const { direction } = call.inputs;
  repositoryAt(call.inputs.repository);
  const tracker = trackerAt(setup);
  const wanted: string[] = [direction.state, ...(direction.category ? [direction.category] : [])];
  const absent = wanted.map((r) => setup.labels[r]).filter((l) => !tracker.labels.includes(l));
  if (absent.length) throw new Error(`the tracker has no label ${absent.join(", ")}`);
  const uncommittedFiles = [...new Set([...(rejection ? [rejection.path] : []), ...rounds.flatMap((r) => r.filesChanged ?? [])])];
  // An automation of the tracker puts this item's labels back after every edit: read back, they are the old ones.
  const sticky = tracker.sticky.includes(item.number);
  const carried: string[] = [...item.categoryRoles, ...item.stateRoles];
  const drop = carried.filter((r) => !wanted.includes(r) && (STATES.includes(r) || direction.category));
  const closes = direction.state === "wontfix";
  const actions = [
    ...(draft ? ["posted comment.md"] : []),
    ...wanted.filter((r) => !carried.includes(r)).map((r) => `added the label "${setup.labels[r]}"`),
    ...drop.map((r) => `removed the label "${setup.labels[r]}"`),
    ...(closes && item.open ? ["closed the item"] : []),
    ...(!closes && !item.open ? ["reopened the item"] : []),
    ...(sticky ? ["read back: the labels are the old ones again"] : []),
  ];
  const forgets = slips(call, "ApplyOutcome", keyOf(item));
  await writeJson(call, "applied.json", {
    number: item.number,
    categoryRoles: direction.category && !sticky ? [direction.category] : item.categoryRoles,
    stateRoles: sticky ? item.stateRoles : [direction.state],
    open: !closes,
    commentId: draft && !forgets ? String(900000 + item.number) : null,
    commentFirstLine: draft && !forgets ? draft.split("\n")[0] : null,
    uncommittedFiles,
    actions,
  });
  return done(`${keyOf(item)} is ${direction.state}.`);
}
