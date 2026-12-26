// Triage's triggers: one per leaf, named as the state. People's answers, decisions from data, and the
// checks of what the triage agent wrote (three failures of one state end on checkFailed).
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { value?: any; reason?: string } };
type View = { get(key: any): unknown };

const STATE_ROLES = ["needs-triage", "needs-info", "ready-for-agent", "ready-for-human", "wontfix"];
const CATEGORY_ROLES = ["bug", "enhancement"];
const ROUTES = ["attention", "readyList", "triage", "override", "unclear"];
const RESULTS = ["confirmed", "failed", "insufficient"];
const BUCKETS = ["unlabeled", "needs-triage", "needs-info"];
const AGENT = "ready-for-agent";
const HUMAN = "ready-for-human";
const INFO = "needs-info";
const NEEDS_TRIAGE = "needs-triage";
const WONTFIX = "wontfix";

// ---- Reading what an agent typed

const text = (v: unknown): string => (typeof v === "string" ? v : v === undefined || v === null ? "" : String(v));
/** An identifier or a word: no quotes, no spaces. */
const word = (v: unknown): string => text(v).replace(/["'`\s]/g, "");
/** A structured value, which may arrive as JSON text: parsed once. */
function data(v: unknown): any {
  if (typeof v !== "string" || !/^\s*[[{]/.test(v)) return v;
  try {
    return JSON.parse(v);
  } catch {
    return undefined;
  }
}
const list = (v: unknown): any[] => {
  const a = data(v);
  return Array.isArray(a) ? a : [];
};
const isList = (v: unknown): boolean => Array.isArray(data(v));
const record = (v: unknown): Record<string, any> => {
  const o = data(v);
  return o && typeof o === "object" && !Array.isArray(o) ? o : {};
};
/** true or false, also as text; undefined for anything else. */
const bool = (v: unknown): boolean | undefined => {
  const w = word(v).toLowerCase();
  return w === "true" ? true : w === "false" ? false : undefined;
};
/** Text compared without Markdown marks, spacing, case or curly quotes. */
const plain = (v: unknown): string =>
  text(v).replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[*_`>#]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
const holds = (whole: unknown, part: unknown): boolean => plain(part) !== "" && plain(whole).includes(plain(part));
const isNone = (v: unknown): boolean => /^(none)?\.?$/i.test(word(v));
/** The question of an entry: `{ question, answer }`, or the bare text. */
const questionOf = (q: any): string => text(q && typeof q === "object" ? q.question : q);

/** The body under a `## <title>` heading, up to the next heading of that level or above; undefined without it. */
function section(md: string, title: string): string | undefined {
  const lines = md.split("\n");
  const at = lines.findIndex((l) => /^#{1,2}\s/.test(l) && plain(l) === plain(title));
  if (at < 0) return undefined;
  const rest = lines.slice(at + 1);
  const end = rest.findIndex((l) => /^#{1,2}\s/.test(l));
  return (end < 0 ? rest : rest.slice(0, end)).join("\n").trim();
}
/** The value of a `<Name>: <value>` line. */
const lineValue = (md: string, name: string): string =>
  (new RegExp(`^[\\s*_-]*${name}[*_]*:[*_]*[ \\t]*(.+)$`, "im").exec(md)?.[1] ?? "").replace(/[*`]/g, "").trim();
const missingSections = (md: string, file: string, titles: string[]): string[] =>
  titles.filter((t) => !section(md, t)).map((t) => `${file} has no text under a heading "## ${t}"`);

// ---- The bounded send-back: one counter per checked state, reset by the state's success

function sendBack(d: View, counter: string, problems: string[], held?: unknown) {
  const tries = Number(d.get(`var:${counter}`) ?? 0) + 1;
  const shown = problems.length > 6 ? [...problems.slice(0, 6), `and ${problems.length - 6} more`] : problems;
  const reason = `Check: ${shown.join("; ").replace(/\s+/g, " ")}.`;
  if (tries < 3) return { event: "revise", facts: { reason }, assign: { [counter]: tries } };
  // A step that acted on the tracker says what the tracker holds, never that nothing was done.
  return { event: "checkFailed", facts: held === undefined ? { reason } : { reason, trackerHolds: held } };
}

// ---- What an item carries after a step acted on it

function roleProblems(applied: any, state: string, category: string, closed: boolean, comment: boolean): string[] {
  const a = record(applied);
  const problems: string[] = [];
  if (word(a.stateRole) !== state) problems.push(`appliedRoles.stateRole must be ${state} alone, not "${text(a.stateRole)}"`);
  if (category && word(a.categoryRole) !== category)
    problems.push(`appliedRoles.categoryRole must be ${category} alone, not "${text(a.categoryRole)}"`);
  if (bool(a.closed) === undefined) problems.push("appliedRoles.closed must be true or false");
  else if (closed && bool(a.closed) !== true) problems.push("the item must be closed, and appliedRoles.closed is not true");
  if (comment && !text(a.commentLink).trim()) problems.push("appliedRoles.commentLink must be the link of the posted comment");
  return problems;
}
/** A comment's text: the disclaimer on its first line, then something. */
function commentProblems(md: string, file: string, disclaimer: unknown): string[] {
  const first = text(disclaimer).trim();
  const body = md.trimStart();
  if (!body) return [`${file} is empty`];
  if (body.split("\n")[0].trim() !== first) return [`${file} must start with the line ${first}`];
  return body.slice(first.length).trim() ? [] : [`${file} holds nothing after the disclaimer`];
}
const directed = (d: View) => {
  const v = record(d.get("var:direction"));
  return { state: word(v.state), category: word(v.category) };
};

// ==== Configure

export const ReadConfig = observe({ watch: ["var:trackerConfig", "var:labelMapping", "var:readConfigTries"] }, (d) => {
  const config = record(d.get("var:trackerConfig"));
  const problems: string[] = [];
  if (!text(config.tool).trim()) problems.push("trackerConfig.tool must name the tracker's tool");
  if (bool(config.prsInScope) === undefined) problems.push("trackerConfig.prsInScope must be true or false");
  if (!text(config.external).trim()) problems.push("trackerConfig.external must say who counts as external");
  if (!text(config.bareNumbers).trim()) problems.push("trackerConfig.bareNumbers must say how a bare number resolves");
  const given = d.get("var:labelMapping");
  if (given !== undefined && given !== null) {
    const mapping = record(given);
    const unknown = Object.keys(mapping).filter((k) => ![...STATE_ROLES, ...CATEGORY_ROLES].includes(k));
    if (!Object.keys(mapping).length) problems.push("labelMapping must be an object of role names to label strings, or not be returned");
    if (unknown.length) problems.push(`labelMapping has keys that are no role: ${unknown.join(", ")}`);
  }
  return problems.length ? sendBack(d, "readConfigTries", problems) : { event: "configRead", assign: { readConfigTries: 0 } };
});

// An incomplete mapping counts as missing: a role without its label could not be applied.
export const CheckMapping = observe({ watch: ["var:labelMapping"] }, (d) => {
  const mapping = record(d.get("var:labelMapping"));
  return [...CATEGORY_ROLES, ...STATE_ROLES].every((r) => text(mapping[r]).trim()) ? "mapped" : "unmapped";
});

export const TellSetup = observe({ watch: ["file:/setup-message.md", "var:tellSetupTries"] }, (d) => {
  const md = text(d.get("file:/setup-message.md"));
  const problems: string[] = [];
  if (!md.includes("/setup-matt-pocock-skills")) problems.push("setup-message.md does not name /setup-matt-pocock-skills");
  if (!/label mapping/i.test(md) || !/missing/i.test(md)) problems.push("setup-message.md does not say that the label mapping is missing");
  return problems.length ? sendBack(d, "tellSetupTries", problems) : { event: "told", assign: { tellSetupTries: 0 } };
});

// ==== Interpret

export const InterpretRequest = observe(
  { watch: ["var:route", "var:itemNumber", "var:itemType", "var:requestedState", "var:interpretTries"] },
  (d) => {
    const route = word(d.get("var:route"));
    const problems: string[] = [];
    if (!ROUTES.includes(route)) problems.push(`route must be one of ${ROUTES.join(", ")}, not "${route}"`);
    if (route === "triage" || route === "override") {
      const number = word(d.get("var:itemNumber"));
      const type = word(d.get("var:itemType"));
      if (!/^[A-Za-z0-9][\w.-]*$/.test(number)) problems.push(`itemNumber must be the bare number without #, not "${number}"`);
      if (type !== "issue" && type !== "pr") problems.push(`itemType must be issue or pr, not "${type}"`);
    }
    if (route === "override") {
      const state = word(d.get("var:requestedState"));
      if (!STATE_ROLES.includes(state)) problems.push(`requestedState must be one of ${STATE_ROLES.join(", ")}, not "${state}"`);
    }
    return problems.length ? sendBack(d, "interpretTries", problems) : { event: "interpreted", assign: { interpretTries: 0 } };
  },
);

export const RouteRequest = observe({ watch: ["var:route"] }, (d) => {
  const route = word(d.get("var:route"));
  if (route === "attention") return "attention";
  if (route === "readyList") return "readyList";
  if (route === "triage") return "triage";
  if (route === "override") return "override";
  return "unclear";
});

export const AskRephrase = observe({ watch: ["form:rephrase"] }, (d) => {
  const r = d.get("form:rephrase") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { declinedQuestion: "rephrase" } };
  if (r?.status !== "answered") return undefined;
  return { event: "rephrased", assign: { rephrasedRequest: text(r.answer?.value?.request).trim() } };
});

// ==== The two lists

export const ListReady = observe({ watch: ["file:/ready.md", "var:readyItems", "var:listReadyTries"] }, (d) => {
  const md = text(d.get("file:/ready.md"));
  const problems: string[] = [];
  if (!isList(d.get("var:readyItems"))) problems.push("readyItems must be a list");
  const items = list(d.get("var:readyItems"));
  const lines = md.split("\n").filter((l) => /^\s*[-*]\s/.test(l));
  if (section(md, `Ready for agents (${items.length})`) === undefined)
    problems.push(`ready.md has no heading "## Ready for agents (${items.length})", the count of readyItems`);
  if (!items.length && !/^\s*none\b/im.test(md)) problems.push('ready.md must say "None" when no item is ready');
  if (lines.length !== items.length) problems.push(`ready.md lists ${lines.length} items and readyItems ${items.length}`);
  for (const i of items) {
    const n = word(i?.number).replace(/^#/, "");
    if (!n || !text(i?.title).trim() || !["issue", "pr"].includes(word(i?.type)))
      problems.push(`the readyItems entry ${JSON.stringify(i)} needs a number, a title and a type (issue or pr)`);
    else if (!lines.some((l) => new RegExp(`#${n}\\b`).test(l))) problems.push(`ready.md does not list #${n}`);
  }
  return problems.length ? sendBack(d, "listReadyTries", problems) : { event: "listed", assign: { listReadyTries: 0 } };
});

const BUCKET_TITLES: Record<string, string> = {
  unlabeled: "Unlabeled",
  "needs-triage": "needs-triage",
  "needs-info": "needs-info with new reporter activity",
};
function attentionProblems(md: string, candidates: any[], prsInScope: boolean): string[] {
  const problems: string[] = [];
  for (const c of candidates) {
    const name = `the candidates entry #${word(c?.number)}`;
    if (!word(c?.number) || !text(c?.author).trim() || !text(c?.summary).trim()) problems.push(`${name} needs a number, an author and a summary`);
    if (!BUCKETS.includes(word(c?.bucket))) problems.push(`${name} needs a bucket: ${BUCKETS.join(", ")}`);
    if (!["issue", "pr"].includes(word(c?.type))) problems.push(`${name} needs a type: issue or pr`);
    if (Number.isNaN(Date.parse(text(c?.date)))) problems.push(`${name} needs a date`);
    if (bool(c?.external) === undefined) problems.push(`${name} needs external: true or false`);
    if (word(c?.type) === "pr" && !prsInScope) problems.push(`${name} is a PR, and PRs are not in scope`);
    else if (word(c?.type) === "pr" && bool(c?.external) !== true) problems.push(`${name} is a collaborator's PR, which the list leaves out`);
  }
  for (const bucket of BUCKETS) {
    const wanted = candidates.filter((c) => word(c?.bucket) === bucket);
    const title = `${BUCKET_TITLES[bucket]} (${wanted.length})`;
    const body = section(md, title);
    if (body === undefined) {
      problems.push(`attention.md has no heading "## ${title}", with the count of candidates in it`);
      continue;
    }
    const lines = body.split("\n").filter((l) => /^\s*[-*]\s/.test(l));
    if (lines.length !== wanted.length) problems.push(`"${title}" lists ${lines.length} items`);
    // Oldest first, in the file and in candidates alike.
    const dates = wanted.map((c) => Date.parse(text(c?.date)));
    if (dates.some((t, i) => i > 0 && t < dates[i - 1])) problems.push(`"${title}" is not oldest first`);
    wanted.forEach((c, i) => {
      const line = lines[i] ?? "";
      const n = word(c?.number).replace(/^#/, "");
      if (!new RegExp(`#${n}\\b`).test(line)) problems.push(`line ${i + 1} of "${title}" is not #${n}`);
      else if (!holds(line, c?.summary)) problems.push(`the line of #${n} has not its one-line summary`);
      else if (prsInScope && !line.includes(word(c?.type) === "pr" ? "[PR]" : "[issue]")) problems.push(`the line of #${n} has no [PR] or [issue] tag`);
    });
  }
  return problems;
}
export const ListAttention = observe(
  { watch: ["file:/attention.md", "var:candidates", "var:trackerConfig", "var:listAttentionTries"] },
  (d) => {
    const candidates = list(d.get("var:candidates"));
    const inScope = bool(record(d.get("var:trackerConfig")).prsInScope) === true;
    const problems = isList(d.get("var:candidates"))
      ? attentionProblems(text(d.get("file:/attention.md")), candidates, inScope)
      : ["candidates must be a list"];
    if (problems.length) return sendBack(d, "listAttentionTries", problems);
    return candidates.length
      ? { event: "itemsFound", assign: { listAttentionTries: 0 } }
      : { event: "nothingFound", assign: { listAttentionTries: 0 } };
  },
);

export const PickItem = observe({ watch: ["form:pick", "var:candidates"] }, (d) => {
  const r = d.get("form:pick") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { note: "" } }; // the list was shown: the run ends listed
  if (r?.status !== "answered") return undefined;
  const typed = text(r.answer?.value?.number).trim();
  const number = word(typed).replace(/^.*#/, "");
  const found = list(d.get("var:candidates")).find((c) => word(c?.number).replace(/^#/, "") === number);
  if (!found) return { event: "notListed", assign: { note: `"${typed}" is not in the list. Which of its items should I triage?` } };
  const triage = "triage";
  return { event: "picked", assign: { itemNumber: number, itemType: word(found.type), route: triage, note: "" } };
});

export const NothingPicked = observe({ watch: ["state:visit"] }, () => "nothingPicked");

// ==== OpenItem

/** The roles the item's labels map to, in the roles' own order. */
const rolesOf = (labels: string[], mapping: Record<string, any>, roles: string[]): string[] =>
  roles.filter((r) => labels.includes(text(mapping[r]).trim().toLowerCase()));
const sameRoles = (given: any[], roles: string[]): boolean => given.map(word).sort().join() === [...roles].sort().join();

export const ReadItem = observe(
  {
    watch: [
      "file:/item.json", "file:/diff.patch", "var:labelMapping", "var:itemNumber", "var:itemType", "var:stateRoles",
      "var:categoryRoles", "var:priorNotes", "var:reporterReplied", "var:grilled", "var:readItemTries",
    ],
  },
  (d) => {
    const item = record(d.get("file:/item.json"));
    const problems: string[] = [];
    if (!Object.keys(item).length) problems.push("item.json is not a JSON object");
    else {
      const number = word(d.get("var:itemNumber")).replace(/^#/, "");
      if (word(item.number).replace(/^#/, "") !== number) problems.push(`item.json must be item ${number}`);
      if (typeof item.body !== "string") problems.push("item.json.body must be the item's text");
      for (const key of ["comments", "labels"]) if (!Array.isArray(item[key])) problems.push(`item.json.${key} must be a list`);
      if (!text(item.author).trim() || typeof item.author !== "string") problems.push("item.json.author must be a login");
      for (const key of ["createdAt", "updatedAt"]) if (Number.isNaN(Date.parse(text(item[key])))) problems.push(`item.json.${key} must be a date`);
    }
    if (word(d.get("var:itemType")) === "pr" && !text(d.get("file:/diff.patch")).trim()) problems.push("diff.patch must hold the PR's diff");
    for (const key of ["stateRoles", "categoryRoles", "priorNotes"] as const)
      if (!isList(d.get(`var:${key}`))) problems.push(`${key} must be a list`);
    const labels = list(item.labels).map((l) => text(l && typeof l === "object" ? l.name : l).trim().toLowerCase());
    const mapping = record(d.get("var:labelMapping"));
    const states = rolesOf(labels, mapping, STATE_ROLES);
    const categories = rolesOf(labels, mapping, CATEGORY_ROLES);
    if (!sameRoles(list(d.get("var:stateRoles")), states)) problems.push(`stateRoles must be the state roles its labels map to: [${states.join(", ")}]`);
    if (!sameRoles(list(d.get("var:categoryRoles")), categories))
      problems.push(`categoryRoles must be the category roles its labels map to: [${categories.join(", ")}]`);
    const notes = list(d.get("var:priorNotes"));
    if (notes.some((n) => Number.isNaN(Date.parse(text(n?.createdAt))) || !text(n?.body).trim()))
      problems.push("each priorNotes entry needs the comment's createdAt and body");
    const replied = bool(d.get("var:reporterReplied"));
    const last = Math.max(...notes.map((n) => Date.parse(text(n?.createdAt))));
    const answered = notes.length > 0 && list(item.comments).some((c) => text(c?.author) === text(item.author) && Date.parse(text(c?.createdAt)) > last);
    if (replied === undefined) problems.push("reporterReplied must be true or false");
    else if (replied !== answered) problems.push(`reporterReplied is ${replied}, but the comments say ${answered}`);
    if (bool(d.get("var:grilled")) === undefined) problems.push("grilled must be true or false");
    return problems.length ? sendBack(d, "readItemTries", problems) : { event: "read", assign: { readItemTries: 0 } };
  },
);

export const CheckStateRoles = observe({ watch: ["var:stateRoles", "var:route"] }, (d) => {
  const roles = list(d.get("var:stateRoles")).map(word);
  if (roles.length > 1) return "conflicting";
  const currentState = roles[0] ?? "";
  return word(d.get("var:route")) === "override"
    ? { event: "consistentForOverride", assign: { currentState } }
    : { event: "consistentForTriage", assign: { currentState } };
});

export const SettleStateRole = observe({ watch: ["form:stateRole", "var:stateRoles", "var:route"] }, (d) => {
  const r = d.get("form:stateRole") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { declinedQuestion: "stateRole" } };
  if (r?.status !== "answered") return undefined;
  const currentState = word(r.answer?.value?.state);
  if (!list(d.get("var:stateRoles")).map(word).includes(currentState))
    return { event: "notCarried", assign: { note: `The item does not carry ${currentState}.` } };
  return word(d.get("var:route")) === "override"
    ? { event: "settledForOverride", assign: { currentState, note: "" } }
    : { event: "settledForTriage", assign: { currentState, note: "" } };
});

export const TriageCleared = observe({ watch: ["state:visit"] }, () => "triageCleared");
export const OverrideCleared = observe({ watch: ["state:visit"] }, () => "overrideCleared");

// ==== Evaluate

export const CheckPriorNotes = observe({ watch: ["var:priorNotes"] }, (d) => (list(d.get("var:priorNotes")).length ? "notesFound" : "noNotes"));

export const ResumeNotes = observe(
  {
    watch: [
      "file:/updated-picture.md", "var:resolvedQuestions", "var:returnedToTriage", "var:currentState",
      "var:reporterReplied", "var:resumeNotesTries",
    ],
  },
  (d) => {
    const md = text(d.get("file:/updated-picture.md"));
    const problems = missingSections(md, "updated-picture.md", ["Established so far", "Answered by the reporter", "Still open"]);
    if (!isList(d.get("var:resolvedQuestions"))) problems.push("resolvedQuestions must be a list");
    for (const q of list(d.get("var:resolvedQuestions"))) {
      if (!questionOf(q).trim() || !text(q?.answer).trim()) problems.push("each resolvedQuestions entry needs a question and its answer");
      else if (!holds(section(md, "Answered by the reporter"), q.question) || !holds(section(md, "Answered by the reporter"), q.answer))
        problems.push(`"Answered by the reporter" has not the question "${q.question}" with its answer`);
      else if (holds(section(md, "Still open"), q.question)) problems.push(`"Still open" repeats the answered question "${q.question}"`);
    }
    const due = word(d.get("var:currentState")) === INFO && bool(d.get("var:reporterReplied")) === true;
    if (bool(d.get("var:returnedToTriage")) !== due)
      problems.push(due ? "the reporter replied to a needs-info item: return it to needs-triage and returnedToTriage true" : "the item does not go back to needs-triage: returnedToTriage must be false");
    if (problems.length) return sendBack(d, "resumeNotesTries", problems, { returnedToTriage: d.get("var:returnedToTriage") ?? null });
    // currentState stays the role the item was opened with: returnedToTriage tells the return.
    return { event: "resumed", assign: { resumeNotesTries: 0 } };
  },
);

export const GatherContext = observe(
  { watch: ["file:/context.md", "var:searchedIn", "var:implementation", "var:resemblingRejections", "var:gatherContextTries"] },
  (d) => {
    const md = text(d.get("file:/context.md"));
    const problems = missingSections(md, "context.md", ["Relevant code", "ADRs", "Existing implementation", "Prior rejections"]);
    const searched = list(d.get("var:searchedIn"));
    if (!searched.length) problems.push("searchedIn must list at least one place searched");
    for (const place of searched) if (!holds(section(md, "Existing implementation"), place)) problems.push(`"Existing implementation" does not name the place searched ${text(place)}`);
    const implementation = d.get("var:implementation");
    if (!text(implementation).trim()) problems.push("implementation must be a location, or none");
    else if (!isNone(implementation) && !holds(section(md, "Existing implementation"), implementation))
      problems.push(`"Existing implementation" does not name ${text(implementation)}`);
    if (!isList(d.get("var:resemblingRejections"))) problems.push("resemblingRejections must be a list");
    for (const r of list(d.get("var:resemblingRejections"))) if (!holds(section(md, "Prior rejections"), r)) problems.push(`"Prior rejections" does not name ${text(r)}`);
    return problems.length ? sendBack(d, "gatherContextTries", problems) : { event: "gathered", assign: { gatherContextTries: 0 } };
  },
);

export const Recommend = observe(
  {
    watch: [
      "file:/recommendation.md", "var:recommendedCategory", "var:recommendedState", "var:openQuestions", "var:implementation",
      "var:searchedIn", "var:resemblingRejections", "var:resolvedQuestions", "var:recommendTries",
    ],
  },
  (d) => {
    const md = text(d.get("file:/recommendation.md"));
    const category = word(d.get("var:recommendedCategory"));
    const state = word(d.get("var:recommendedState"));
    const implementation = d.get("var:implementation");
    const problems = missingSections(md, "recommendation.md", ["Reasoning", "Codebase summary", "Searched", "Prior rejections", "Open questions"]);
    if (!CATEGORY_ROLES.includes(category)) problems.push(`recommendedCategory must be bug or enhancement, not "${category}"`);
    if (!STATE_ROLES.includes(state)) problems.push(`recommendedState must be one of ${STATE_ROLES.join(", ")}, not "${state}"`);
    if (word(lineValue(md, "Category")) !== category) problems.push(`recommendation.md has no line "Category: ${category}"`);
    if (word(lineValue(md, "State")) !== state) problems.push(`recommendation.md has no line "State: ${state}"`);
    const built = lineValue(md, "Already implemented");
    if (isNone(implementation) ? !/^no\b/i.test(built) : !/^yes\b/i.test(built) || !holds(built, implementation))
      problems.push(`recommendation.md must say "Already implemented: ${isNone(implementation) ? "no" : `yes, at ${text(implementation)}`}"`);
    if (!isNone(implementation) && state !== WONTFIX) problems.push("an existing implementation makes recommendedState wontfix");
    for (const p of list(d.get("var:searchedIn"))) if (!holds(section(md, "Searched"), p)) problems.push(`"Searched" does not name ${text(p)}`);
    for (const r of list(d.get("var:resemblingRejections"))) if (!holds(section(md, "Prior rejections"), r)) problems.push(`"Prior rejections" does not name ${text(r)}`);
    if (!isList(d.get("var:openQuestions"))) problems.push("openQuestions must be a list");
    const resolved = list(d.get("var:resolvedQuestions")).map((q) => plain(questionOf(q)));
    for (const q of list(d.get("var:openQuestions"))) {
      if (!holds(section(md, "Open questions"), questionOf(q))) problems.push(`"Open questions" does not hold "${questionOf(q)}"`);
      if (resolved.includes(plain(questionOf(q)))) problems.push(`openQuestions asks again what is resolved: "${questionOf(q)}"`);
    }
    return problems.length ? sendBack(d, "recommendTries", problems) : { event: "recommended", assign: { recommendTries: 0 } };
  },
);

export const Direct = observe({ watch: ["form:direction"] }, (d) => {
  const r = d.get("form:direction") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { declinedQuestion: "direction" } };
  const v = r?.answer?.value;
  if (!v) return undefined;
  return { event: "directed", assign: { direction: { category: v.category, state: v.state, note: text(v.note).trim() } } };
});

export const CheckImplemented = observe({ watch: ["var:implementation", "var:direction"] }, (d) =>
  !isNone(d.get("var:implementation")) && directed(d).state === WONTFIX ? "implemented" : "notImplemented",
);

// ==== VerifyClaim

export const ChooseVerification = observe({ watch: ["var:itemType", "var:direction"] }, (d) => {
  if (word(d.get("var:itemType")) === "pr") return "pullRequest";
  return directed(d).category === "bug" ? "bugIssue" : "enhancementIssue";
});

function verificationProblems(md: string, result: string, ran: string): string[] {
  const problems = missingSections(md, "verification.md", [ran, "What happened"]);
  if (!RESULTS.includes(result)) problems.push(`verificationResult must be one of ${RESULTS.join(", ")}, not "${result}"`);
  if (word(lineValue(md, "Result")) !== result) problems.push(`verification.md has no line "Result: ${result}"`);
  if (result === "confirmed" && isNone(lineValue(md, "Code path"))) problems.push('a confirmed claim needs a line "Code path: <file and function>" in verification.md');
  if (result === "insufficient" && word(lineValue(md, "Recommendation")) !== INFO) problems.push('insufficient detail needs a line "Recommendation: needs-info" in verification.md');
  return problems;
}
export const ReproduceBug = observe({ watch: ["file:/verification.md", "var:verificationResult", "var:reproduceBugTries"] }, (d) => {
  const problems = verificationProblems(text(d.get("file:/verification.md")), word(d.get("var:verificationResult")), "Steps run");
  return problems.length ? sendBack(d, "reproduceBugTries", problems) : { event: "verified", assign: { reproduceBugTries: 0 } };
});
export const ConfirmDiff = observe({ watch: ["file:/verification.md", "var:verificationResult", "var:confirmDiffTries"] }, (d) => {
  const problems = verificationProblems(text(d.get("file:/verification.md")), word(d.get("var:verificationResult")), "Commands run");
  return problems.length ? sendBack(d, "confirmDiffTries", problems) : { event: "verified", assign: { confirmDiffTries: 0 } };
});

export const CheckVerification = observe({ watch: ["var:verificationResult"] }, (d) => {
  const result = word(d.get("var:verificationResult"));
  return result === "confirmed" ? "confirmed" : result === "failed" ? "refuted" : "insufficient";
});

export const RedirectClaim = observe({ watch: ["form:redirect", "var:direction"] }, (d) => {
  const r = d.get("form:redirect") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { declinedQuestion: "redirect" } };
  const v = r?.answer?.value;
  if (!v) return undefined;
  const before = record(d.get("var:direction"));
  const direction = { category: v.category || before.category, state: v.state, note: text(v.note).trim() || text(before.note) };
  return v.next === "applyNow" ? { event: "outcomeDirected", assign: { direction } } : { event: "evaluationContinued", assign: { direction } };
});

export const ClaimSettled = observe({ watch: ["state:visit"] }, () => "claimSettled");

// ==== ShapeRequest

export const CheckShape = observe({ watch: ["var:openQuestions"] }, (d) => (list(d.get("var:openQuestions")).length ? "questionsOpen" : "inShape"));

export const GrillRound = observe(
  {
    watch: [
      "var:grillingDecisions", "var:roundQuestions", "var:recordedDecisions", "var:resolvedQuestions", "var:keptDecisions", "var:grillRoundTries",
    ],
  },
  (d) => {
    const problems: string[] = [];
    for (const key of ["grillingDecisions", "roundQuestions", "recordedDecisions"] as const)
      if (!isList(d.get(`var:${key}`))) problems.push(`${key} must be a list`);
    const decisions = list(d.get("var:grillingDecisions"));
    const questions = list(d.get("var:roundQuestions"));
    if (decisions.some((q) => !questionOf(q).trim() || !text(q?.answer).trim())) problems.push("each grillingDecisions entry needs a question and its answer");
    const decided = decisions.map((q) => plain(questionOf(q)));
    // keptDecisions is the trigger's own copy of the last accepted round: no decision may get lost.
    for (const q of list(d.get("var:keptDecisions"))) if (!decided.includes(plain(questionOf(q)))) problems.push(`grillingDecisions lost the decision on "${questionOf(q)}"`);
    const resolved = [...decided, ...list(d.get("var:resolvedQuestions")).map((q) => plain(questionOf(q)))];
    for (const q of questions) {
      if (!questionOf(q).trim()) problems.push("roundQuestions has an empty question");
      else if (resolved.includes(plain(questionOf(q)))) problems.push(`roundQuestions asks again what is resolved: "${questionOf(q)}"`);
    }
    for (const f of list(d.get("var:recordedDecisions")))
      if (!text(f?.file).trim() || !/^[0-9a-f]{7,40}$/i.test(word(f?.commit))) problems.push("each recordedDecisions entry needs a file and the hexadecimal id of its pushed commit");
    if (problems.length) return sendBack(d, "grillRoundTries", problems, { recordedDecisions: list(d.get("var:recordedDecisions")) });
    return questions.length
      ? { event: "questionsOpen", assign: { grillRoundTries: 0, keptDecisions: decisions } }
      : { event: "inShape", assign: { grillRoundTries: 0, keptDecisions: decisions } };
  },
);

/** The answers, one per line in the questions' order, or by their number when every line has one. */
function pairAnswers(questions: string[], typed: string): Array<{ question: string; answer: string }> {
  const lines = typed.split("\n").map((l) => l.trim()).filter(Boolean);
  const numbered = lines.map((l) => /^#?(\d+)\s*[.):]\s*(.+)$/.exec(l));
  const byNumber = numbered.length > 0 && numbered.every((m) => m && Number(m[1]) >= 1 && Number(m[1]) <= questions.length);
  const answers: string[] = questions.map(() => "");
  lines.forEach((line, i) => {
    const m = numbered[i];
    const at = byNumber && m ? Number(m[1]) - 1 : Math.min(i, questions.length - 1);
    if (at >= 0) answers[at] = [answers[at], byNumber && m ? m[2] : line].filter(Boolean).join(" ");
  });
  return questions.map((question, i) => ({ question, answer: answers[i] })).filter((a) => a.answer);
}
export const AnswerRound = observe({ watch: ["form:round", "var:roundQuestions", "var:direction"] }, (d) => {
  const r = d.get("form:round") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { declinedQuestion: "round" } };
  const v = r?.answer?.value;
  if (!v) return undefined;
  const roundAnswers = pairAnswers(list(d.get("var:roundQuestions")).map(questionOf), text(v.answers));
  if (v.next === "answer") return { event: "answered", assign: { roundAnswers } }; // unanswered questions stay open
  const before = record(d.get("var:direction"));
  // No later round records these answers: they go on in the direction's note, which every outcome step reads.
  const note = [text(before.note), ...roundAnswers.map((a) => `${a.question} ${a.answer}`)].filter(Boolean).join("\n");
  return { event: "grillingEnded", assign: { roundAnswers, direction: { ...before, state: v.state || before.state, note } } };
});

export const Shaped = observe({ watch: ["state:visit"] }, () => "shaped");

// ==== The outcome

export const RouteOutcome = observe({ watch: ["var:direction"] }, (d) => {
  const { state } = directed(d);
  if (state === AGENT) return "readyForAgent";
  if (state === HUMAN) return "readyForHuman";
  if (state === INFO) return "needsInfo";
  if (state === WONTFIX) return "wontfix";
  return "needsTriage";
});

/** A confirmed verification's code path belongs in the brief. */
const verificationUsed = (d: View, md: string, file: string): string[] => {
  const v = text(d.get("file:/verification.md"));
  const path = lineValue(v, "Code path");
  return word(lineValue(v, "Result")) === "confirmed" && !holds(md, path) ? [`${file} does not use the confirmed verification: name its code path, ${path}`] : [];
};
export const PostAgentBrief = observe(
  { watch: ["file:/agent-brief.md", "file:/verification.md", "var:disclaimer", "var:direction", "var:appliedRoles", "var:agentBriefTries"] },
  (d) => {
    const md = text(d.get("file:/agent-brief.md"));
    const applied = d.get("var:appliedRoles");
    const problems = [
      ...commentProblems(md, "agent-brief.md", d.get("var:disclaimer")),
      ...verificationUsed(d, md, "agent-brief.md"),
      ...roleProblems(applied, AGENT, directed(d).category, false, true), // no direction after an override: no category to check
    ];
    return problems.length ? sendBack(d, "agentBriefTries", problems, applied ?? null) : { event: "posted", assign: { agentBriefTries: 0 } };
  },
);
export const PostHumanBrief = observe(
  { watch: ["file:/human-brief.md", "file:/verification.md", "var:disclaimer", "var:direction", "var:appliedRoles", "var:humanBriefTries"] },
  (d) => {
    const md = text(d.get("file:/human-brief.md"));
    const applied = d.get("var:appliedRoles");
    const problems = [
      ...commentProblems(md, "human-brief.md", d.get("var:disclaimer")),
      ...missingSections(md, "human-brief.md", ["Why this can't be delegated"]),
      ...verificationUsed(d, md, "human-brief.md"),
      ...roleProblems(applied, HUMAN, directed(d).category, false, true),
    ];
    return problems.length ? sendBack(d, "humanBriefTries", problems, applied ?? null) : { event: "posted", assign: { humanBriefTries: 0 } };
  },
);

function notesProblems(md: string, decisions: any[], resolved: any[]): string[] {
  const at = md.search(/what we[’']ve established so far/i);
  const need = md.search(/what we still need from you/i);
  if (at < 0 || need < at) return ['triage-notes.md must follow the template: "What we\'ve established so far", then "What we still need from you"'];
  const problems: string[] = [];
  const bullets = (t: string) => t.split("\n").filter((l) => /^\s*[-*]\s+\S/.test(l));
  const established = md.slice(at, need);
  const questions = bullets(md.slice(need));
  if (!bullets(established).length) problems.push('"What we\'ve established so far" has no point');
  for (const q of decisions) if (!holds(established, q?.answer)) problems.push(`"What we've established so far" lacks what was decided on "${questionOf(q)}"`);
  if (!questions.length) problems.push('"What we still need from you" has no question');
  for (const q of questions) {
    if (/^\s*[-*]\s+(could you |can you )?(please )?(provide|give|share|add)( us)?( some)? more (info|information|details?)\W*$/i.test(q)) problems.push(`"${q.trim()}" is not a specific question`);
    if ([...decisions, ...resolved].some((r) => holds(q, questionOf(r)))) problems.push(`the notes ask again what is resolved: "${q.trim()}"`);
  }
  return problems;
}
export const PostTriageNotes = observe(
  {
    watch: [
      "file:/triage-notes.md", "var:disclaimer", "var:direction", "var:grillingDecisions", "var:resolvedQuestions", "var:appliedRoles", "var:triageNotesTries",
    ],
  },
  (d) => {
    const md = text(d.get("file:/triage-notes.md"));
    const applied = d.get("var:appliedRoles");
    const problems = [
      ...commentProblems(md, "triage-notes.md", d.get("var:disclaimer")),
      ...notesProblems(md, list(d.get("var:grillingDecisions")), list(d.get("var:resolvedQuestions"))),
      ...roleProblems(applied, INFO, directed(d).category, false, true),
    ];
    return problems.length ? sendBack(d, "triageNotesTries", problems, applied ?? null) : { event: "posted", assign: { triageNotesTries: 0 } };
  },
);

export const RouteWontfix = observe({ watch: ["var:implementation", "var:direction"] }, (d) => {
  if (!isNone(d.get("var:implementation"))) return "implemented";
  return directed(d).category === "bug" ? "bugRejected" : "enhancementRejected";
});

export const CloseImplemented = observe(
  { watch: ["file:/closing-comment.md", "var:disclaimer", "var:implementation", "var:direction", "var:appliedRoles", "var:closeImplementedTries"] },
  (d) => {
    const md = text(d.get("file:/closing-comment.md"));
    const applied = d.get("var:appliedRoles");
    const problems = [
      ...commentProblems(md, "closing-comment.md", d.get("var:disclaimer")),
      ...(holds(md, d.get("var:implementation")) ? [] : [`closing-comment.md does not name the implementation, ${text(d.get("var:implementation"))}`]),
      ...roleProblems(applied, WONTFIX, directed(d).category, true, true),
    ];
    return problems.length ? sendBack(d, "closeImplementedTries", problems, applied ?? null) : { event: "closed", assign: { closeImplementedTries: 0 } };
  },
);
export const RejectBug = observe(
  { watch: ["file:/closing-comment.md", "var:disclaimer", "var:appliedRoles", "var:rejectBugTries"] },
  (d) => {
    const applied = d.get("var:appliedRoles");
    const problems = [
      ...commentProblems(text(d.get("file:/closing-comment.md")), "closing-comment.md", d.get("var:disclaimer")),
      ...roleProblems(applied, WONTFIX, "bug", true, true),
    ];
    return problems.length ? sendBack(d, "rejectBugTries", problems, applied ?? null) : { event: "closed", assign: { rejectBugTries: 0 } };
  },
);
export const RejectEnhancement = observe(
  {
    watch: [
      "file:/rejection-record.md", "file:/closing-comment.md", "var:disclaimer", "var:outOfScopeDir", "var:rejectionRecord", "var:appliedRoles", "var:rejectEnhancementTries",
    ],
  },
  (d) => {
    const md = text(d.get("file:/closing-comment.md"));
    const applied = d.get("var:appliedRoles");
    const pushed = record(d.get("var:rejectionRecord"));
    const folder = text(d.get("var:outOfScopeDir")).replace(/^\.\//, "").replace(/\/*$/, "/");
    const problems = [
      ...commentProblems(md, "closing-comment.md", d.get("var:disclaimer")),
      ...roleProblems(applied, WONTFIX, "enhancement", true, true),
    ];
    if (!text(d.get("file:/rejection-record.md")).trim()) problems.push("rejection-record.md is empty");
    if (!word(pushed.path).replace(/^\.\//, "").startsWith(folder)) problems.push(`rejectionRecord.path must be a file under ${folder}`);
    if (!/^[0-9a-f]{7,40}$/i.test(word(pushed.commit))) problems.push("rejectionRecord.commit must be the hexadecimal id of the pushed commit");
    if (!word(pushed.link)) problems.push("rejectionRecord.link must be the record's link");
    else if (!md.includes(word(pushed.link))) problems.push(`closing-comment.md does not hold the record's link, ${word(pushed.link)}`);
    return problems.length
      ? sendBack(d, "rejectEnhancementTries", problems, { appliedRoles: applied ?? null, rejectionRecord: pushed })
      : { event: "closed", assign: { rejectEnhancementTries: 0 } };
  },
);

export const KeepInTriage = observe(
  { watch: ["file:/progress-comment.md", "var:disclaimer", "var:direction", "var:appliedRoles", "var:keepInTriageTries"] },
  (d) => {
    const md = text(d.get("file:/progress-comment.md"));
    const applied = d.get("var:appliedRoles");
    const commented = Boolean(md.trim()); // the comment is optional: its file and its link come together
    const problems = roleProblems(applied, NEEDS_TRIAGE, directed(d).category, false, commented);
    if (commented) problems.push(...commentProblems(md, "progress-comment.md", d.get("var:disclaimer")));
    else if (text(record(applied).commentLink).trim()) problems.push("a comment was posted: progress-comment.md must hold its text");
    return problems.length ? sendBack(d, "keepInTriageTries", problems, applied ?? null) : { event: "kept", assign: { keepInTriageTries: 0 } };
  },
);

// ==== Override

export const CheckTransition = observe(
  { watch: ["var:stateRoles", "var:currentState", "var:requestedState", "var:requestedComment"] },
  (d) => {
    const from = word(d.get("var:currentState"));
    const to = word(d.get("var:requestedState"));
    const carried = list(d.get("var:stateRoles")).map(word);
    const comment = text(d.get("var:requestedComment")).trim();
    const overridePlan = {
      removeStateRoles: carried.filter((r) => r !== to),
      addStateRoles: carried.includes(to) ? [] : [to],
      comment: isNone(comment) ? "" : comment,
      close: to === WONTFIX,
    };
    const listed = from === "" || (from === NEEDS_TRIAGE && to !== NEEDS_TRIAGE) || (from === INFO && to === NEEDS_TRIAGE);
    return listed ? { event: "usual", assign: { overridePlan } } : { event: "unusual", assign: { overridePlan } };
  },
);

// An approval's reject is a no to the move, as a decline is.
export const AskUnusual = observe({ watch: ["form:confirmUnusual"] }, (d) => {
  const r = d.get("form:confirmUnusual") as Request | undefined;
  if (r?.status === "declined" || r?.answer?.value?.decision === "reject") return { event: "declined", assign: { declinedQuestion: "confirmUnusual" } };
  return r?.status === "answered" ? { event: "confirmed", assign: { overrideConfirmed: true } } : undefined;
});
export const ConfirmOverride = observe({ watch: ["form:confirmOverride"] }, (d) => {
  const r = d.get("form:confirmOverride") as Request | undefined;
  if (r?.status === "declined" || r?.answer?.value?.decision === "reject") return { event: "declined", assign: { declinedQuestion: "confirmOverride" } };
  return r?.status === "answered" ? { event: "confirmed", assign: { overrideConfirmed: true } } : undefined;
});

export const CheckBriefNeeded = observe({ watch: ["var:requestedState", "var:grilled"] }, (d) =>
  word(d.get("var:requestedState")) === AGENT && bool(d.get("var:grilled")) !== true ? "briefUndecided" : "briefNotNeeded",
);

export const AskBrief = observe({ watch: ["form:brief"] }, (d) => {
  const r = d.get("form:brief") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { declinedQuestion: "brief" } };
  if (r?.status !== "answered") return undefined;
  return r.answer?.value?.choice === "write"
    ? { event: "briefWanted", assign: { briefWanted: true } }
    : { event: "briefWaived", assign: { briefWanted: false } };
});

export const ApplyOverride = observe(
  { watch: ["file:/override-comment.md", "var:disclaimer", "var:requestedState", "var:overridePlan", "var:appliedRoles", "var:applyOverrideTries"] },
  (d) => {
    const state = word(d.get("var:requestedState"));
    const plan = record(d.get("var:overridePlan"));
    const applied = d.get("var:appliedRoles");
    const md = text(d.get("file:/override-comment.md"));
    const problems = roleProblems(applied, state, "", state === WONTFIX, Boolean(plan.comment));
    if (plan.comment) {
      problems.push(...commentProblems(md, "override-comment.md", d.get("var:disclaimer")));
      if (!holds(md, plan.comment)) problems.push("override-comment.md does not hold the comment the maintainer confirmed");
    } else if (md.trim() || text(record(applied).commentLink).trim()) problems.push("overridePlan has no comment: none may be posted");
    if (problems.length) return sendBack(d, "applyOverrideTries", problems, applied ?? null);
    const assign = { applyOverrideTries: 0 };
    if (state === AGENT) return { event: "readyForAgent", assign };
    if (state === HUMAN) return { event: "readyForHuman", assign };
    if (state === INFO) return { event: "needsInfo", assign };
    if (state === WONTFIX) return { event: "wontfix", assign };
    return { event: "needsTriage", assign };
  },
);

// ==== Ends: the step before each one has checked what the item carries

export const ReadyForAgent = observe({ watch: ["state:visit"] }, () => ({ event: "readyForAgent", assign: { status: AGENT } }));
export const ReadyForHuman = observe({ watch: ["state:visit"] }, () => ({ event: "readyForHuman", assign: { status: HUMAN } }));
export const InfoRequested = observe({ watch: ["state:visit"] }, () => ({ event: "infoRequested", assign: { status: INFO } }));
export const Wontfix = observe({ watch: ["state:visit"] }, () => ({ event: "wontfix", assign: { status: WONTFIX } }));
export const KeptInTriage = observe({ watch: ["state:visit"] }, () => ({ event: "keptInTriage", assign: { status: NEEDS_TRIAGE } }));
export const Listed = observe({ watch: ["state:visit"] }, () => ({ event: "listed", assign: { status: "listed" } }));
export const SetupNeeded = observe({ watch: ["state:visit"] }, () => ({ event: "setupNeeded", assign: { status: "setupNeeded" } }));
export const Stopped = observe({ watch: ["state:visit"] }, () => ({ event: "stopped", assign: { status: "stopped" } }));
