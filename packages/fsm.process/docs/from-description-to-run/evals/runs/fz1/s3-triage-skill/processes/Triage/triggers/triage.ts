// Triage's triggers: one per leaf, named as the state.
// An agent's trigger checks the facts of its outcome that later steps read: a failing one goes back with a
// "Check: …" reason, and ends on checkFailed the third time (ApplyOutcome: the second, see there).
import { observe } from "@statewalker/fsm.process/triggers";

type View = { get(key: any): unknown };
type Json = Record<string, any>;
type Request = { status: string; answer?: { value?: Json; reason?: string } };

const CATEGORIES = ["bug", "enhancement"];
const STATES = ["needs-triage", "needs-info", "ready-for-agent", "ready-for-human", "wontfix"];
const REASONS = ["alreadyImplemented", "rejectedBug", "rejectedEnhancement"];
const ROUTES = ["attention", "roleList", "triage", "override", "unclear"];
const RESULTS = ["confirmed", "failed", "insufficientDetail"];
const QUESTION_STATUSES = ["resolved", "answered", "outstanding"];
const ATTENTION_BUCKETS = ["unlabeled", "needs-triage", "needs-info"];
// The transitions the source calls normal; any other must be flagged as unusual.
const USUAL: Record<string, string[]> = {
  unlabeled: ["needs-triage"],
  "needs-triage": ["needs-info", "ready-for-agent", "ready-for-human", "wontfix"],
  "needs-info": ["needs-triage"],
};
// The maintainer's forms offer the wontfix reasons as separate outcomes.
const OUTCOMES: Record<string, { state: string; reason?: string }> = {
  "wontfix-already-implemented": { state: "wontfix", reason: "alreadyImplemented" },
  "wontfix-rejected-bug": { state: "wontfix", reason: "rejectedBug" },
  "wontfix-rejected-enhancement": { state: "wontfix", reason: "rejectedEnhancement" },
};
const VERIFIED_STATES = ["ready-for-agent", "ready-for-human", "needs-info"];
const SETUP_COMMAND = "/setup-matt-pocock-skills";

// ---- Reading what an agent typed ----

const text = (v: unknown): string => (typeof v === "string" ? v : v === undefined || v === null ? "" : String(v));
const word = (v: unknown): string => text(v).replace(/["'`\s]/g, "");
/** Letters and digits only, so Markdown, quotes and line breaks do not count in a comparison. */
const bare = (v: unknown): string => text(v).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const has = (whole: unknown, part: unknown): boolean => ` ${bare(whole)} `.includes(` ${bare(part)} `);
const rows = (v: unknown): any[] => (Array.isArray(v) ? v : []);
const flag = (v: unknown): boolean | undefined => {
  const w = word(v).toLowerCase();
  return w === "true" ? true : w === "false" ? false : undefined;
};
const number = (v: unknown): number => Number(word(v).replace(/^#/, "") || Number.NaN);
const time = (v: unknown): number => Date.parse(text(v));

/** A JSON file's object; undefined when it is absent, empty or no JSON object. */
function readJson(d: View, path: string): Json | undefined {
  const raw = text(d.get(`file:/${path}`)).trim();
  if (!raw) return undefined;
  try {
    const value = JSON.parse(raw);
    return typeof value === "object" && value !== null && !Array.isArray(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

/** The same text for two values equal as JSON, whatever the order of their keys. */
function canonical(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonical).join(",")}]`;
  if (typeof v !== "object" || v === null) return JSON.stringify(v ?? null);
  const entries = Object.entries(v).filter(([, x]) => x !== undefined && x !== null);
  return `{${entries.sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => `${k}:${canonical(x)}`).join(",")}}`;
}

/** The canonical roles among `roles` that the labels stand for, by the setup's mapping. */
function rolesOf(labels: unknown, mapping: Json, roles: string[]): string[] {
  const carried = rows(labels).map((l) => text(l?.name ?? l).trim().toLowerCase());
  return roles.filter((r) => carried.includes(text(mapping?.[r]).trim().toLowerCase()));
}
const same = (a: unknown[], b: unknown[]): boolean => canonical([...a].sort()) === canonical([...b].sort());

// ---- Going back ----

/** The step after a failed check: back to the agent, or checkFailed at the third failure. */
function sendBack(d: View, counter: string, problems: string[]) {
  const tries = Number(d.get(`var:${counter}`) ?? 0) + 1;
  const reason = `Check: ${problems.join("; ")}.`;
  if (tries >= 3) return { event: "checkFailed", facts: { reason }, assign: { status: reason } };
  return { event: "revise", facts: { reason }, assign: { [counter]: tries } };
}

// ---- Checks of comments ----

/** The lines a Markdown text uses as headings: `## X`, `**X**`, `**X:** …`. */
const headings = (md: string): string[] =>
  md.split("\n").flatMap((l) => {
    const m = /^\s*(?:#{1,6}\s+(.+)|\*\*([^*]+)\*\*)/.exec(l);
    return m ? [bare(m[1] ?? m[2])] : [];
  });

/** What follows the first heading matching `title`, up to the next one: a `#` heading's part keeps its bold lines. */
function section(md: string, title: RegExp): string {
  const lines = md.split("\n");
  const at = lines.findIndex((l) => headings(l).some((h) => title.test(h)));
  if (at < 0) return "";
  const rest = lines.slice(at + 1);
  const hash = /^\s*#{1,6}\s/;
  const end = rest.findIndex((l) => (hash.test(lines[at]) ? hash.test(l) : headings(l).length > 0));
  const inline = lines[at].replace(/^\s*(?:#{1,6}\s+.+|\*\*[^*]+\*\*:?)/, "");
  return [inline, ...(end < 0 ? rest : rest.slice(0, end))].join("\n").trim();
}
const bullets = (md: string): string[] =>
  md.split("\n").flatMap((l) => {
    const m = /^\s*(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s*)?(.*\S)/.exec(l);
    return m ? [m[1]] : [];
  });

/** What every comment must hold: the disclaimer first, a body, the maintainer's additions. */
function commentProblems(comment: string, d: View): string[] {
  const problems: string[] = [];
  const disclaimer = text(d.get("var:disclaimer")).trim();
  if (comment.split("\n")[0].trim() !== disclaimer) problems.push(`the first line of comment.md is not the disclaimer "${disclaimer}"`);
  if (!bare(comment.split("\n").slice(1).join("\n"))) problems.push("comment.md holds nothing after the disclaimer");
  const additions = text((d.get("var:direction") as Json | undefined)?.additions);
  if (bare(additions) && !has(comment, additions)) problems.push(`comment.md does not quote direction.additions word for word: "${additions}"`);
  return problems;
}

/** The structure of a brief: the standard parts, or a guide's own with acceptance criteria. */
function briefProblems(comment: string, d: View): string[] {
  const problems = commentProblems(comment, d);
  const found = headings(comment);
  const standard = [/problem/, /context|code path/, /acceptance criteria/, /verification/].every((p) => found.some((h) => p.test(h)));
  if (!standard && found.length < 4) problems.push("comment.md has neither the guide's sections nor Problem, Context and code paths, Acceptance criteria and Verification");
  if (!bullets(section(comment, /acceptance criteria/)).length) problems.push('comment.md lists nothing under "Acceptance criteria"');
  const verification = readJson(d, "verification.json");
  const codePath = text(verification?.codePath).split(":")[0].trim();
  if (word(verification?.result) === "confirmed" && codePath && !comment.includes(codePath)) problems.push(`comment.md does not cite the confirmed code path ${codePath}`);
  return problems;
}

const onlyReporter = (answer: unknown): boolean => has(answer, "only the reporter can answer");
/** The grilling rounds that were answered and recorded. */
const recordedRounds = (d: View): Json[] => rows(readJson(d, "rounds.json")?.rounds).filter((r) => rows(r?.answers).length);
const decisionTexts = (d: View): string[] => recordedRounds(d).flatMap((r) => rows(r.decisions).map((x) => text(x?.decision)));

// ---- Request ----

export const CheckSetup = observe({ watch: ["file:/setup.json", "var:checkSetupTries"] }, (d) => {
  const setup = readJson(d, "setup.json");
  const problems: string[] = [];
  const complete = flag(setup?.complete);
  if (!setup) problems.push("setup.json is not a JSON object");
  else if (complete === undefined) problems.push("complete is not true or false");
  else if (!complete) {
    const missing = rows(setup.missing).map((m) => text(m)).filter((m) => m.trim());
    if (missing.length)
      return {
        event: "setupIncomplete",
        assign: { checkSetupTries: 0, status: `The triage setup is missing: ${missing.join(", ")}. Run ${SETUP_COMMAND}, then ask again.` },
      };
    problems.push("complete is false but missing names no file");
  } else {
    if (!text(setup.trackerRepository).trim()) problems.push("trackerRepository is empty");
    if (flag(setup.prsInScope) === undefined) problems.push("prsInScope is not true or false");
    else if (flag(setup.prsInScope) && !text(setup.external).trim()) problems.push("external does not say who counts as external");
    const roles = [...CATEGORIES, ...STATES];
    const unmapped = roles.filter((r) => !text(setup.labels?.[r]).trim());
    if (unmapped.length) problems.push(`labels names no label for ${unmapped.join(", ")}`);
    else if (new Set(roles.map((r) => text(setup.labels[r]).trim().toLowerCase())).size < roles.length) problems.push("labels gives one label to two roles");
  }
  if (!problems.length) return { event: "setupComplete", assign: { checkSetupTries: 0 } };
  return sendBack(d, "checkSetupTries", problems);
});

export const InterpretRequest = observe({ watch: ["file:/request.json", "var:interpretRequestTries"] }, (d) => {
  const r = readJson(d, "request.json");
  const problems: string[] = [];
  const route = word(r?.route);
  const itemNumber = number(r?.itemNumber);
  const state = word(r?.state);
  const reason = word(r?.reason);
  const onItem = route === "triage" || route === "override";
  const onRole = route === "roleList" || route === "override";
  if (!r) problems.push("request.json is not a JSON object");
  else {
    if (!ROUTES.includes(route)) problems.push(`route must be one of ${ROUTES.join(", ")}, not "${route}"`);
    if (onItem && !(Number.isInteger(itemNumber) && itemNumber > 0)) problems.push("itemNumber is not the number of an issue or PR");
    if (onRole && !STATES.includes(state)) problems.push(`state must be one of ${STATES.join(", ")}, not "${state}"`);
    if (reason && !REASONS.includes(reason)) problems.push(`reason must be null or one of ${REASONS.join(", ")}, not "${reason}"`);
  }
  if (problems.length) return sendBack(d, "interpretRequestTries", problems);
  const closing = route === "override" && state === "wontfix";
  const triageRequest = {
    route,
    ...(onItem ? { itemNumber } : {}),
    ...(onRole ? { state } : {}),
    ...(closing && reason ? { reason } : {}),
    ...(route === "override" && text(r?.reasonWords).trim() ? { reasonWords: text(r?.reasonWords).trim() } : {}),
  };
  return { event: "interpreted", assign: { triageRequest, interpretRequestTries: 0 } };
});

export const RouteRequest = observe({ watch: ["var:triageRequest"] }, (d) => {
  const route = (d.get("var:triageRequest") as Json | undefined)?.route;
  if (route === "attention" || route === "roleList") return "listRequested";
  return route === "triage" || route === "override" ? "itemRequested" : "unclear";
});

export const ClarifyRequest = observe({ watch: ["form:clarify"] }, (d) => {
  const r = d.get("form:clarify") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { status: "Stopped in ClarifyRequest: the maintainer did not say which triage action was meant.", note: "" } };
  const v = r?.answer?.value;
  if (r?.status !== "answered" || !v) return undefined;
  const route = text(v.action);
  const missing: string[] = [];
  if ((route === "triage" || route === "override") && !v.itemNumber) missing.push("the issue or PR number");
  if ((route === "roleList" || route === "override") && !v.state) missing.push("the state role");
  if (missing.length) return { event: "unusable", assign: { note: `The action "${route}" also needs ${missing.join(" and ")}.` } };
  if (route === "attention") return { event: "listChosen", assign: { triageRequest: { route }, note: "" } };
  if (route === "roleList") return { event: "listChosen", assign: { triageRequest: { route, state: v.state }, note: "" } };
  const triageRequest = { route, itemNumber: v.itemNumber, ...(route === "override" ? { state: v.state } : {}) };
  return { event: "itemNamed", assign: { triageRequest, note: "" } };
});

// ---- Lists ----

/** The problems of list.json against the asked list and the setup. */
function listProblems(list: Json | undefined, setup: Json | undefined, request: Json | undefined): string[] {
  if (!list) return ["list.json is not a JSON object"];
  const problems: string[] = [];
  const expected = request?.route === "roleList" ? [text(request.state)] : ATTENTION_BUCKETS;
  const buckets = rows(list.buckets);
  const names = buckets.map((b) => word(b?.name));
  if (canonical(names) !== canonical(expected)) problems.push(`buckets must be ${expected.join(", ")} in this order, not "${names.join(", ")}"`);
  const prs = flag(setup?.prsInScope) === true;
  if (flag(list.prsInScope) !== prs) problems.push(`prsInScope must be ${prs}, as in setup.json`);
  for (const b of buckets) {
    const items = rows(b?.items);
    const name = word(b?.name);
    if (Number(b?.count) !== items.length) problems.push(`${name}: count is ${b?.count} but items holds ${items.length}`);
    if (items.some((x) => !(number(x?.number) > 0) || !text(x?.title).trim())) problems.push(`${name}: an item has no number or no title`);
    if (items.some((x) => Number.isNaN(time(x?.createdAt)))) problems.push(`${name}: an item has no createdAt date`);
    if (items.some((x, i) => i > 0 && time(items[i - 1]?.createdAt) > time(x?.createdAt))) problems.push(`${name}: the items are not oldest first`);
    const kinds = items.map((x) => word(x?.kind).toLowerCase());
    if (kinds.some((k) => k !== "pr" && k !== "issue")) problems.push(`${name}: an item's kind is not PR or issue`);
    if (!prs && kinds.includes("pr")) problems.push(`${name}: holds a PR although PRs are out of scope`);
    if (prs && items.some((x, i) => text(x?.tag).trim().toLowerCase() !== `[${kinds[i]}]`)) problems.push(`${name}: an item is not tagged [PR] or [issue] by its kind`);
    if (items.some((x, i) => kinds[i] === "pr" && flag(x?.external) !== true)) problems.push(`${name}: holds a PR not marked external`);
    // Only the attention list wants needs-info items the reporter came back to.
    if (request?.route !== "roleList" && name === "needs-info" && items.some((x) => !(time(x?.reporterActivityAt) > time(x?.lastNotesAt))))
      problems.push("needs-info: an item has no reporterActivityAt later than its lastNotesAt");
  }
  return problems;
}

export const QueryTracker = observe({ watch: ["file:/list.json", "file:/setup.json", "var:triageRequest", "var:queryTrackerTries"] }, (d) => {
  const problems = listProblems(readJson(d, "list.json"), readJson(d, "setup.json"), d.get("var:triageRequest") as Json | undefined);
  if (problems.length) return sendBack(d, "queryTrackerTries", problems);
  return { event: "queried", assign: { queryTrackerTries: 0 } };
});

export const PresentList = observe({ watch: ["file:/list.md", "file:/list.json", "var:triageRequest", "var:presentListTries"] }, (d) => {
  const md = text(d.get("file:/list.md"));
  const list = readJson(d, "list.json");
  const problems: string[] = [];
  let total = 0;
  for (const b of rows(list?.buckets)) {
    const name = word(b?.name);
    const items = rows(b?.items);
    total += items.length;
    const lines = md.split("\n");
    const at = lines.findIndex((l) => /^#{1,6}\s/.test(l) && l.toLowerCase().includes(`${name} (`));
    if (at < 0 || !lines[at].includes(`(${items.length})`)) {
      problems.push(`list.md has no heading "## ${name} (${items.length})"`);
      continue;
    }
    const rest = lines.slice(at + 1);
    const end = rest.findIndex((l) => /^#{1,6}\s/.test(l));
    const shown = (end < 0 ? rest : rest.slice(0, end)).filter((l) => /^\s*[-*]\s.*#\d+/.test(l));
    const numbers = shown.map((l) => Number(/#(\d+)/.exec(l)?.[1]));
    if (canonical(numbers) !== canonical(items.map((x) => number(x?.number)))) problems.push(`${name}: list.md must show one line per item in the order of list.json (${items.map((x) => `#${number(x?.number)}`).join(", ") || "none"})`);
    else if (shown.some((l) => !bare(l.slice(l.indexOf("#")).replace(/^#\d+\s*(\([^)]*\))?/, "")))) problems.push(`${name}: a line has no summary`);
    else if (flag(list?.prsInScope) && shown.some((l, i) => !l.toLowerCase().includes(`[${word(items[i]?.kind).toLowerCase()}]`))) problems.push(`${name}: a line does not carry its [PR] or [issue] tag`);
  }
  if (problems.length) return sendBack(d, "presentListTries", problems);
  if ((d.get("var:triageRequest") as Json | undefined)?.route === "roleList") return { event: "roleListPresented", assign: { presentListTries: 0 } };
  return { event: total ? "attentionPresented" : "emptyPresented", assign: { presentListTries: 0 } };
});

export const PickItem = observe({ watch: ["form:pick", "file:/list.json"] }, (d) => {
  const r = d.get("form:pick") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { status: "The list was shown; the maintainer picked no item.", note: "" } };
  if (r?.status !== "answered") return undefined;
  const itemNumber = Number(r.answer?.value?.itemNumber);
  const listed = rows(readJson(d, "list.json")?.buckets).flatMap((b) => rows(b?.items).map((x) => number(x?.number)));
  if (!listed.includes(itemNumber)) return { event: "unusable", assign: { note: `#${itemNumber} is not on the list. Pick one of ${listed.map((n) => `#${n}`).join(", ")}.` } };
  return { event: "picked", assign: { triageRequest: { route: "triage", itemNumber }, note: "" } };
});

export const Listed = observe({ watch: ["state:visit"] }, () => "listed");

// ---- The item ----

export const FetchItem = observe({ watch: ["file:/item.json", "file:/setup.json", "var:triageRequest", "var:fetchItemTries"] }, (d) => {
  const item = readJson(d, "item.json");
  const setup = readJson(d, "setup.json");
  if (!item) return sendBack(d, "fetchItemTries", ["item.json is not a JSON object"]);
  const problems: string[] = [];
  const asked = (d.get("var:triageRequest") as Json | undefined)?.itemNumber;
  const kind = word(item.kind).toLowerCase();
  if (number(item.number) !== Number(asked)) problems.push(`number is ${item.number}, not the asked ${asked}`);
  if (text(item.repository).trim().toLowerCase() !== text(setup?.trackerRepository).trim().toLowerCase()) problems.push(`repository is not ${setup?.trackerRepository}`);
  if (kind !== "issue" && kind !== "pr") problems.push('kind is not "issue" or "PR"');
  if (kind === "pr" && !text(item.diff).trim()) problems.push("diff is empty although the item is a PR");
  if (!text(item.title).trim()) problems.push("title is empty");
  if (typeof item.body !== "string") problems.push('body is not a text ("" when the item has none)');
  if (!word(item.author)) problems.push("author is empty");
  if (Number.isNaN(time(item.createdAt)) || Number.isNaN(time(item.updatedAt))) problems.push("createdAt or updatedAt is not a date");
  if (flag(item.open) === undefined) problems.push("open is not true or false");
  if (!Array.isArray(item.comments)) problems.push("comments is not a list");
  else if (item.comments.some((c: Json) => !word(c?.author) || Number.isNaN(time(c?.createdAt)) || typeof c?.body !== "string")) problems.push("a comment has no author, createdAt or body");
  if (!Array.isArray(item.labels)) problems.push("labels is not a list");
  // The roles follow from the labels and the setup's mapping.
  const states = rolesOf(item.labels, setup?.labels ?? {}, STATES);
  const categories = rolesOf(item.labels, setup?.labels ?? {}, CATEGORIES);
  if (!same(rows(item.stateRoles).map(word), states)) problems.push(`stateRoles must be [${states.join(", ")}] by the label mapping`);
  if (!same(rows(item.categoryRoles).map(word), categories)) problems.push(`categoryRoles must be [${categories.join(", ")}] by the label mapping`);
  if (problems.length) return sendBack(d, "fetchItemTries", problems);
  if (states.length > 1) return { event: "fetched", assign: { fetchItemTries: 0 } }; // the maintainer settles the current state
  return { event: "fetched", assign: { currentState: states[0] ?? "unlabeled", fetchItemTries: 0 } };
});

export const CheckRoles = observe({ watch: ["file:/item.json", "var:triageRequest"] }, (d) => {
  if (rows(readJson(d, "item.json")?.stateRoles).length > 1) return "conflicting";
  return (d.get("var:triageRequest") as Json | undefined)?.route === "override" ? "clearForOverride" : "clearForTriage";
});

export const SettleConflict = observe({ watch: ["form:settle", "var:triageRequest"] }, (d) => {
  const r = d.get("form:settle") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { status: "Stopped in SettleConflict: the item's state roles still conflict." } };
  const state = r?.answer?.value?.state;
  if (r?.status !== "answered" || !state) return undefined;
  const override = (d.get("var:triageRequest") as Json | undefined)?.route === "override";
  return { event: override ? "settledForOverride" : "settledForTriage", assign: { currentState: state } };
});

// ---- Evaluation ----

const isNotes = (c: Json): boolean => /^#{1,6}\s*Triage Notes\b/im.test(text(c?.body)); // a quoted copy ("> ##") is a reply
/** The questions the item's triage notes asked the reporter. */
const askedInNotes = (item: Json | undefined): string[] =>
  rows(item?.comments).filter(isNotes).flatMap((c) => bullets(section(text(c.body), /still need from you/)));

export const CheckPriorNotes = observe({ watch: ["file:/item.json"] }, (d) => (rows(readJson(d, "item.json")?.comments).some(isNotes) ? "notesFound" : "noNotes"));

export const ReviewPriorNotes = observe({ watch: ["file:/notes.json", "file:/picture.md", "file:/item.json", "var:reviewPriorNotesTries"] }, (d) => {
  const notes = readJson(d, "notes.json");
  const picture = text(d.get("file:/picture.md"));
  const problems: string[] = [];
  const questions = rows(notes?.questions);
  if (!notes) problems.push("notes.json is not a JSON object");
  else {
    for (const q of questions) {
      if (!QUESTION_STATUSES.includes(word(q?.status))) problems.push(`the status of "${text(q?.question)}" must be one of ${QUESTION_STATUSES.join(", ")}`);
      else if (word(q.status) !== "outstanding" && !text(q.answer).trim()) problems.push(`"${text(q.question)}" is ${word(q.status)} but has no answer`);
      if (!has(picture, q?.question)) problems.push(`picture.md does not show the question "${text(q?.question)}"`);
    }
    const unlisted = askedInNotes(readJson(d, "item.json")).filter((a) => !questions.some((q) => bare(q?.question) === bare(a)));
    if (unlisted.length) problems.push(`notes.json leaves out ${unlisted.map((q) => `"${q}"`).join(", ")}`);
  }
  if (!bare(picture)) problems.push("picture.md is empty");
  if (problems.length) return sendBack(d, "reviewPriorNotesTries", problems);
  return { event: "pictureUpdated", assign: { reviewPriorNotesTries: 0 } };
});

const folder = (v: unknown): string => text(v).trim().replace(/^\.\//, "").replace(/\/+$/, "");

export const GatherContext = observe({ watch: ["file:/context.json", "var:outOfScopeFolder", "var:gatherContextTries"] }, (d) => {
  const c = readJson(d, "context.json");
  const problems: string[] = [];
  if (!c) problems.push("context.json is not a JSON object");
  else {
    if (!Array.isArray(c.codePaths) || c.codePaths.some((p: Json) => !text(p?.path).trim() || !text(p?.note).trim())) problems.push("codePaths is not a list of { path, note }");
    if (!Array.isArray(c.adrs)) problems.push("adrs is not a list");
    if (!rows(c.searched).length || rows(c.searched).some((s) => !text(s?.where).trim() || !text(s?.concept).trim())) problems.push("searched names no place with the concept searched there");
    const implemented = flag(c.implemented);
    if (implemented === undefined) problems.push("implemented is not true or false");
    if (implemented && !text(c.location).trim()) problems.push("implemented is true but location is empty");
    const read = rows(c.rejectionsRead).map(folder);
    if (!Array.isArray(c.rejectionsRead) || !Array.isArray(c.rejections)) problems.push("rejectionsRead or rejections is not a list");
    const base = folder(d.get("var:outOfScopeFolder"));
    for (const r of rows(c.rejections)) {
      const path = folder(r?.path);
      if (!path.includes(`${base}/`) || !read.includes(path)) problems.push(`the rejection "${path}" is not one of rejectionsRead in ${base}/`);
      else if (!text(r?.resemblance).trim()) problems.push(`the rejection "${path}" does not say how it resembles the request`);
    }
  }
  if (problems.length) return sendBack(d, "gatherContextTries", problems);
  return { event: "gathered", assign: { gatherContextTries: 0 } };
});

/** The value of a `**Name:** value` line. */
const field = (md: string, name: string): string => word(new RegExp(`^\\s*\\*\\*${name}:?\\*\\*:?[ \\t]*(.*)$`, "im").exec(md)?.[1]);

export const Recommend = observe({ watch: ["file:/recommendation.md", "file:/context.json", "var:recommendTries"] }, (d) => {
  const md = text(d.get("file:/recommendation.md"));
  const context = readJson(d, "context.json");
  const problems: string[] = [];
  const category = field(md, "Category");
  const state = field(md, "State");
  const reason = field(md, "Reason");
  const implemented = flag(context?.implemented) === true;
  if (!CATEGORIES.includes(category)) problems.push(`the Category line must be bug or enhancement, not "${category}"`);
  if (!STATES.includes(state)) problems.push(`the State line must be one of ${STATES.join(", ")}, not "${state}"`);
  if (state === "wontfix" && !REASONS.includes(reason)) problems.push(`a wontfix needs a Reason line: ${REASONS.join(", ")}`);
  if (implemented && !(state === "wontfix" && reason === "alreadyImplemented")) problems.push("context.json says the behavior is already implemented: the state must be wontfix with the reason alreadyImplemented");
  if (!implemented && reason === "alreadyImplemented") problems.push("the reason is alreadyImplemented but context.json found no implementation");
  if (!section(md, /^reasoning$/)) problems.push('"## Reasoning" is missing or empty');
  if (!section(md, /^where i looked$/)) problems.push('"## Where I looked" is missing or empty');
  if (field(md, "Already implemented").slice(0, implemented ? 3 : 2).toLowerCase() !== (implemented ? "yes" : "no")) problems.push(`the "Already implemented" line must start with ${implemented ? "yes" : "no"}`);
  if (!section(md, /^codebase summary$/)) problems.push('"## Codebase summary" is missing or empty');
  for (const r of rows(context?.rejections)) if (!md.includes(folder(r?.path))) problems.push(`the resembling rejection ${folder(r?.path)} is not named`);
  if (problems.length) return sendBack(d, "recommendTries", problems);
  return { event: "recommended", assign: { recommendTries: 0 } };
});

/** A form's outcome choice as a direction, over what an earlier direction holds. */
function directionOf(v: Json, choice: string, earlier: Json = {}): Json {
  const { reason: _reason, ...kept } = earlier;
  const additions = v.additions === undefined ? text(earlier.additions).trim() : text(v.additions).trim();
  const { additions: _additions, ...rest } = kept;
  return { ...rest, category: v.category ?? earlier.category, ...(OUTCOMES[choice] ?? { state: choice }), ...(additions ? { additions } : {}) };
}

export const GiveDirection = observe({ watch: ["form:direction"] }, (d) => {
  const r = d.get("form:direction") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { status: "Stopped in GiveDirection: the maintainer directed no state." } };
  const v = r?.answer?.value;
  if (r?.status !== "answered" || !v) return undefined;
  const directed = directionOf(v, text(v.outcome));
  const verify = VERIFIED_STATES.includes(directed.state) || v.verify === true;
  return { event: verify ? "directedWithVerification" : "directedWithoutVerification", assign: { direction: { ...directed, verify } } };
});

export const VerifyClaim = observe({ watch: ["file:/verification.json", "var:verifyClaimTries"] }, (d) => {
  const v = readJson(d, "verification.json");
  const problems: string[] = [];
  if (!v) problems.push("verification.json is not a JSON object");
  else {
    const result = word(v.result);
    if (!RESULTS.includes(result)) problems.push(`result must be one of ${RESULTS.join(", ")}, not "${result}"`);
    if (!rows(v.steps).length || rows(v.steps).some((s) => !text(s?.did).trim() || !text(s?.gave).trim())) problems.push("steps is not a list of { did, gave } with at least one step");
    if (result === "confirmed" && !text(v.codePath).trim()) problems.push("codePath is empty although the claim is confirmed");
    if (!STATES.includes(word(v.recommendedState))) problems.push(`recommendedState must be one of ${STATES.join(", ")}`);
    if (flag(v.needsGrilling) === undefined) problems.push("needsGrilling is not true or false");
    if (!text(v.needsGrillingReason).trim()) problems.push("needsGrillingReason is empty");
  }
  if (problems.length) return sendBack(d, "verifyClaimTries", problems);
  return { event: "reported", assign: { verifyClaimTries: 0 } };
});

export const CheckVerification = observe({ watch: ["file:/verification.json"] }, (d) => {
  const v = readJson(d, "verification.json");
  if (word(v?.result) !== "confirmed") return "unconfirmed";
  return flag(v?.needsGrilling) ? "confirmedUnshaped" : "confirmedInShape";
});

export const RedirectAfterVerification = observe({ watch: ["form:redirect", "var:direction"] }, (d) => {
  const r = d.get("form:redirect") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { status: "Stopped in RedirectAfterVerification: the claim was not confirmed and the maintainer directed no state." } };
  const v = r?.answer?.value;
  if (r?.status !== "answered" || !v) return undefined;
  const grill = v.grill === true;
  const direction = { ...directionOf(v, text(v.outcome), d.get("var:direction") as Json | undefined), grill };
  return { event: grill ? "directedWithGrilling" : "directedWithoutGrilling", assign: { direction } };
});

// `recordedRounds` holds the rounds as RecordRound's check accepted them, `askedRounds` as AskRound's did:
// each check compares the agent's rounds.json with the other's.
export const AskRound = observe({ watch: ["file:/rounds.json", "file:/notes.json", "var:recordedRounds", "var:askRoundTries"] }, (d) => {
  const rounds = rows(readJson(d, "rounds.json")?.rounds);
  const earlier = rows(d.get("var:recordedRounds"));
  const problems: string[] = [];
  const last = rounds[earlier.length];
  const questions = rows(last?.questions).map(text);
  if (rounds.length !== earlier.length + 1) problems.push(`rounds.json must hold ${earlier.length + 1} round(s), the last one new, not ${rounds.length}`);
  else {
    if (canonical(rounds.slice(0, -1)) !== canonical(earlier)) problems.push("an earlier round was changed");
    if (number(last?.round) !== rounds.length) problems.push(`the new round's number must be ${rounds.length}`);
    if (!questions.length || questions.some((q) => !bare(q))) problems.push("the new round holds no question or a blank one");
    if (rows(last?.answers).length) problems.push("the new round already holds answers");
    const settled = [
      ...earlier.flatMap((r) => rows(r?.questions)),
      ...rows(readJson(d, "notes.json")?.questions).filter((q) => word(q?.status) !== "outstanding").map((q) => q?.question),
    ].map(bare);
    const again = questions.filter((q) => settled.includes(bare(q)));
    if (again.length) problems.push(`already asked or resolved: ${again.map((q) => `"${q}"`).join(", ")}`);
  }
  if (problems.length) return sendBack(d, "askRoundTries", problems);
  return { event: "asked", assign: { askedRounds: rounds, askRoundTries: 0 } };
});

export const AnswerRound = observe({ watch: ["form:answers", "file:/rounds.json", "var:direction"] }, (d) => {
  const r = d.get("form:answers") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { status: "Stopped in AnswerRound: the maintainer left the grilling.", note: "" } };
  const v = r?.answer?.value;
  if (r?.status !== "answered" || !v) return undefined;
  const last = rows(readJson(d, "rounds.json")?.rounds).at(-1);
  const asked = rows(last?.questions).length;
  const lines = text(v.answers).split("\n").filter((l) => bare(l));
  if (lines.length < asked) return { event: "unusable", assign: { note: `The round has ${asked} question(s) and ${lines.length} answer(s): give one line per question, "only the reporter can answer" where that holds.` } };
  const next = text(v.next);
  const inShape = next !== "another-round";
  const roundAnswers = { round: number(last?.round), answers: text(v.answers).trim(), inShape };
  if (!inShape) return { event: "answered", assign: { roundAnswers, note: "" } };
  return { event: "answered", assign: { roundAnswers, direction: directionOf({}, next, d.get("var:direction") as Json | undefined), note: "" } };
});

export const RecordRound = observe({ watch: ["file:/rounds.json", "var:askedRounds", "var:roundAnswers", "var:maxRounds", "var:recordRoundTries"] }, (d) => {
  const rounds = rows(readJson(d, "rounds.json")?.rounds);
  const asked = rows(d.get("var:askedRounds"));
  const given = d.get("var:roundAnswers") as Json | undefined;
  const problems: string[] = [];
  const last = rounds.at(-1);
  if (rounds.length !== asked.length || !last) problems.push(`rounds.json must hold ${asked.length} round(s), not ${rounds.length}`);
  else {
    if (canonical(rounds.slice(0, -1)) !== canonical(asked.slice(0, -1))) problems.push("an earlier round was changed");
    if (canonical(last.questions) !== canonical(asked.at(-1)?.questions)) problems.push("the last round's questions were changed");
    const answers = rows(last.answers).map(text);
    if (answers.length !== rows(last.questions).length || answers.some((a) => !bare(a))) problems.push("the last round does not hold one answer per question");
    else if (answers.some((a) => !has(given?.answers, a))) problems.push("an answer is not in the maintainer's own words from roundAnswers.answers");
    if (flag(last.inShape) !== given?.inShape) problems.push(`inShape must be ${given?.inShape}, as in roundAnswers`);
    if (!Array.isArray(last.decisions) || !Array.isArray(last.filesChanged)) problems.push("decisions or filesChanged is not a list");
    const changed = rows(last.filesChanged).map(folder);
    for (const x of rows(last.decisions)) {
      if (!bare(x?.decision)) problems.push("a decision is blank");
      if (!["term", "architecture", "other"].includes(word(x?.settles))) problems.push(`"${text(x?.decision)}" must settle term, architecture or other`);
      else if (word(x.settles) !== "other" && !changed.includes(folder(x?.file))) problems.push(`"${text(x?.decision)}" settles a ${word(x.settles)} but names no file of filesChanged`);
    }
    if (answers.some((a) => !onlyReporter(a)) && !rows(last.decisions).length) problems.push("the maintainer answered but decisions is empty");
  }
  if (problems.length) return sendBack(d, "recordRoundTries", problems);
  const assign = { recordedRounds: rounds, recordRoundTries: 0 };
  if (given?.inShape) return { event: "recordedInShape", assign };
  return { event: rounds.length >= Number(d.get("var:maxRounds") ?? 20) ? "roundsExhausted" : "recordedUnshaped", assign };
});

export const Directed = observe({ watch: ["var:direction"] }, (d) => {
  const direction = d.get("var:direction") as Json | undefined;
  return direction?.state ? "outcomeDirected" : undefined;
});

// ---- Override ----

export const AssessOverride = observe({ watch: ["file:/override.json", "file:/item.json", "var:triageRequest", "var:currentState", "var:assessOverrideTries"] }, (d) => {
  const o = readJson(d, "override.json");
  const request = (d.get("var:triageRequest") ?? {}) as Json;
  if (!o) return sendBack(d, "assessOverrideTries", ["override.json is not a JSON object"]);
  const problems: string[] = [];
  const own = rows(readJson(d, "item.json")?.categoryRoles).map(word);
  const category = word(o.category);
  const unusual = flag(o.unusual);
  const current = text(d.get("var:currentState"));
  const usual = (USUAL[current] ?? []).includes(request.state);
  if (word(o.state) !== request.state) problems.push(`state must be the ordered ${request.state}, not "${word(o.state)}"`);
  if (!CATEGORIES.includes(category)) problems.push(`category must be bug or enhancement, not "${category}"`);
  else if (own.length && !own.includes(category)) problems.push(`category must be the item's own (${own.join(", ")})`);
  if (word(o.reason) !== text(request.reason)) problems.push(`reason must be ${request.reason ?? "null"}, as in triageRequest`);
  if (unusual === undefined) problems.push("unusual is not true or false");
  else if (!unusual && !usual) problems.push(`${current} to ${request.state} is not one of the normal transitions: unusual must be true`);
  if (unusual && !text(o.why).trim()) problems.push("why does not say what is unusual");
  const expected = [
    ...(unusual ? ["transition"] : []),
    ...(request.state === "wontfix" && !request.reason ? ["reason"] : []),
    ...(own.length !== 1 ? ["category"] : []),
    ...(request.state === "ready-for-agent" ? ["brief"] : []),
  ];
  const questions = rows(o.questions);
  if (!same(questions.map((q) => word(q?.about)), expected)) problems.push(`questions must be about exactly: ${expected.join(", ") || "nothing"}`);
  if (questions.some((q) => !text(q?.question).trim())) problems.push("a question has no text");
  if (problems.length) return sendBack(d, "assessOverrideTries", problems);
  const direction = {
    state: request.state,
    category,
    ...(request.reason ? { reason: request.reason } : {}),
    ...(request.reasonWords ? { additions: request.reasonWords } : {}),
  };
  return { event: "assessed", assign: { direction, assessOverrideTries: 0 } };
});

const openQuestions = (d: View): string[] => rows(readJson(d, "override.json")?.questions).map((q) => word(q?.about));

export const CheckOverrideQuestions = observe({ watch: ["file:/override.json"] }, (d) => (openQuestions(d).length ? "questionsOpen" : "noQuestions"));

export const AnswerOverrideQuestions = observe({ watch: ["form:override", "file:/override.json", "var:direction"] }, (d) => {
  const r = d.get("form:override") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { status: "Stopped in AnswerOverrideQuestions: the maintainer did not answer the override's questions.", note: "" } };
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  const open = openQuestions(d);
  if (open.includes("transition") && v.proceed === false) return { event: "transitionRefused", assign: { status: "Stopped in AnswerOverrideQuestions: the maintainer refused the unusual transition.", note: "" } };
  const missing: string[] = [];
  if (open.includes("transition") && v.proceed !== true) missing.push("whether to go ahead with the unusual transition");
  if (open.includes("reason") && !v.reason) missing.push("the reason for the wontfix");
  if (open.includes("category") && !v.category) missing.push("the category role (none to apply only the state)");
  if (open.includes("brief") && typeof v.writeBrief !== "boolean") missing.push("whether to write an agent brief");
  if (missing.length) return { event: "unusable", assign: { note: `Still open: ${missing.join("; ")}.` } };
  const { category: proposed, ...rest } = (d.get("var:direction") ?? {}) as Json;
  const category = open.includes("category") ? v.category : proposed;
  const additions = [text(rest.additions).trim(), text(v.additions).trim()].filter(Boolean).join("\n");
  const direction = {
    ...rest,
    ...(category !== "none" ? { category } : {}),
    ...(open.includes("reason") ? { reason: v.reason } : {}),
    ...(open.includes("brief") ? { writeBrief: v.writeBrief } : {}),
    ...(additions ? { additions } : {}),
  };
  return { event: "answered", assign: { direction, note: "" } };
});

export const AnnounceChanges = observe({ watch: ["file:/announcement.md", "var:direction"] }, (d) => {
  if (!text(d.get("file:/announcement.md")).trim()) return undefined;
  const direction = d.get("var:direction") as Json | undefined;
  if (direction?.state === "wontfix") return "closeAnnounced";
  return direction?.state === "ready-for-agent" && direction.writeBrief === true ? "briefAnnounced" : "roleChangeAnnounced";
});

// ---- The comment ----

export const ChooseOutcome = observe({ watch: ["var:direction"] }, (d) => {
  const state = (d.get("var:direction") as Json | undefined)?.state;
  if (state === "ready-for-agent") return "agentDirected";
  if (state === "ready-for-human") return "humanDirected";
  if (state === "needs-info") return "infoDirected";
  return state === "wontfix" ? "wontfixDirected" : "triageDirected";
});

export const WriteAgentBrief = observe({ watch: ["file:/comment.md", "file:/verification.json", "var:direction", "var:disclaimer", "var:writeAgentBriefTries"] }, (d) => {
  const problems = briefProblems(text(d.get("file:/comment.md")), d);
  if (problems.length) return sendBack(d, "writeAgentBriefTries", problems);
  return { event: "written", assign: { writeAgentBriefTries: 0 } };
});

export const WriteHumanBrief = observe({ watch: ["file:/comment.md", "file:/verification.json", "var:direction", "var:disclaimer", "var:writeHumanBriefTries"] }, (d) => {
  const comment = text(d.get("file:/comment.md"));
  const problems = briefProblems(comment, d);
  if (!bare(section(comment, /can ?t be delegated|cannot be delegated/))) problems.push('comment.md does not say why under "Why this can\'t be delegated"');
  if (problems.length) return sendBack(d, "writeHumanBriefTries", problems);
  return { event: "written", assign: { writeHumanBriefTries: 0 } };
});

export const WriteTriageNotes = observe({ watch: ["file:/comment.md", "file:/item.json", "file:/notes.json", "file:/rounds.json", "var:direction", "var:disclaimer", "var:writeTriageNotesTries"] }, (d) => {
  const comment = text(d.get("file:/comment.md"));
  const problems = commentProblems(comment, d);
  const author = word(readJson(d, "item.json")?.author).replace(/^@/, "");
  const established = section(comment, /^what we ve established so far/);
  const needed = bullets(section(comment, /^what we still need from you/));
  const resolved = rows(readJson(d, "notes.json")?.questions).filter((q) => word(q?.status) !== "outstanding");
  if (!headings(comment).includes("triage notes")) problems.push('comment.md has no heading "## Triage Notes"');
  if (!bullets(established).length) problems.push('comment.md lists nothing under "What we\'ve established so far"');
  if (!comment.includes(`What we still need from you (@${author})`)) problems.push(`comment.md has no "**What we still need from you (@${author}):**"`);
  if (!needed.length) problems.push("comment.md asks the reporter nothing");
  if (needed.some((q) => /^(please )?(provide|give|add|share|send)( us| me)? (some )?more (info|information|detail|details|context)( please)?$/.test(bare(q)))) problems.push("a question asks for more information without saying which");
  const lost = [...decisionTexts(d), ...resolved.map((q) => text(q.answer))].filter((x) => !has(established, x));
  if (lost.length) problems.push(`"established so far" leaves out ${lost.map((x) => `"${x}"`).join(", ")}`);
  const settled = [
    ...resolved.map((q) => bare(q.question)),
    ...recordedRounds(d).flatMap((r) => rows(r.questions).filter((_, i) => !onlyReporter(r.answers[i])).map(bare)),
  ];
  const again = needed.filter((q) => settled.includes(bare(q)));
  if (again.length) problems.push(`already resolved, not to be asked again: ${again.map((q) => `"${q}"`).join(", ")}`);
  if (problems.length) return sendBack(d, "writeTriageNotesTries", problems);
  return { event: "written", assign: { writeTriageNotesTries: 0 } };
});

export const ChooseWontfixReason = observe({ watch: ["var:direction"] }, (d) => {
  const reason = (d.get("var:direction") as Json | undefined)?.reason;
  if (reason === "alreadyImplemented") return "alreadyImplemented";
  return reason === "rejectedBug" ? "bugRejected" : "enhancementRejected";
});

export const PointToImplementation = observe({ watch: ["file:/comment.md", "file:/context.json", "var:outOfScopeFolder", "var:direction", "var:disclaimer", "var:pointToImplementationTries"] }, (d) => {
  const comment = text(d.get("file:/comment.md"));
  const problems = commentProblems(comment, d);
  const context = readJson(d, "context.json");
  const location = flag(context?.implemented) ? text(context?.location).split(":")[0].trim() : "";
  if (!/`[^`\s]+[/.][^`\s]+`/.test(comment)) problems.push("comment.md names no path in backticks where the change lives");
  else if (location && !comment.includes(location)) problems.push(`comment.md does not name ${location}, where context.json found the change`);
  const base = folder(d.get("var:outOfScopeFolder"));
  if (base && comment.includes(`${base}/`)) problems.push(`comment.md points into ${base}/, which is only for rejected requests`);
  if (problems.length) return sendBack(d, "pointToImplementationTries", problems);
  return { event: "written", assign: { pointToImplementationTries: 0 } };
});

export const ExplainRejection = observe({ watch: ["file:/comment.md", "var:direction", "var:disclaimer", "var:explainRejectionTries"] }, (d) => {
  const comment = text(d.get("file:/comment.md"));
  const problems = commentProblems(comment, d);
  if (!/\bthank/i.test(comment)) problems.push("comment.md does not thank the reporter");
  if (!bare(section(comment, /^why (we|this)/))) problems.push('comment.md gives no reason under "**Why we won\'t action this:**"');
  if (problems.length) return sendBack(d, "explainRejectionTries", problems);
  return { event: "written", assign: { explainRejectionTries: 0 } };
});

export const RecordRejection = observe({ watch: ["file:/comment.md", "file:/rejection.json", "file:/item.json", "var:outOfScopeFolder", "var:direction", "var:disclaimer", "var:recordRejectionTries"] }, (d) => {
  const comment = text(d.get("file:/comment.md"));
  const rejection = readJson(d, "rejection.json");
  const problems = commentProblems(comment, d);
  const base = folder(d.get("var:outOfScopeFolder"));
  const path = folder(rejection?.path);
  const record = text(rejection?.text);
  const n = number(readJson(d, "item.json")?.number);
  if (!rejection) problems.push("rejection.json is not a JSON object");
  else {
    if (!path.startsWith(`${base}/`) || !path.endsWith(".md")) problems.push(`path must be a .md file in ${base}/, relative to the repository, not "${path}"`);
    else if (!comment.includes(path)) problems.push(`comment.md does not link to ${path}`);
    if (!new RegExp(`#${n}\\b`).test(record)) problems.push(`the record does not name the rejected request #${n}`);
    if (!headings(record).length || !bare(record.split("\n").filter((l) => !headings(l).length).join(" ").replace(/#\d+/g, ""))) problems.push("the record holds no heading with the reason under it");
  }
  if (problems.length) return sendBack(d, "recordRejectionTries", problems);
  return { event: "recorded", assign: { recordRejectionTries: 0 } };
});

export const CheckProgress = observe({ watch: ["file:/verification.json", "file:/rounds.json", "file:/notes.json"] }, (d) => {
  const verified = word(readJson(d, "verification.json")?.result) ? 1 : 0;
  const answered = rows(readJson(d, "notes.json")?.questions).filter((q) => word(q?.status) === "answered").length;
  return verified + recordedRounds(d).length + answered > 0 ? "progressFound" : "noProgress";
});

export const WriteProgress = observe({ watch: ["file:/comment.md", "file:/rounds.json", "var:direction", "var:disclaimer", "var:writeProgressTries"] }, (d) => {
  const comment = text(d.get("file:/comment.md"));
  const problems = commentProblems(comment, d);
  const established = section(comment, /^what we ve established so far/);
  if (!bullets(established).length) problems.push('comment.md lists nothing under "**What we\'ve established so far:**"');
  const lost = decisionTexts(d).filter((x) => !has(established, x));
  if (lost.length) problems.push(`"established so far" leaves out ${lost.map((x) => `"${x}"`).join(", ")}`);
  if (problems.length) return sendBack(d, "writeProgressTries", problems);
  return { event: "written", assign: { writeProgressTries: 0 } };
});

export const OutcomePrepared = observe({ watch: ["state:visit"] }, () => "prepared");

// ---- Applying it ----

// The work is the effect: a failing record goes back once, to re-read the item and correct the record only.
export const ApplyOutcome = observe(
  { watch: ["file:/applied.json", "file:/item.json", "file:/setup.json", "file:/comment.md", "file:/rejection.json", "file:/rounds.json", "var:direction", "var:applyOutcomeTries"] },
  (d) => {
    const applied = readJson(d, "applied.json");
    const item = readJson(d, "item.json");
    const direction = (d.get("var:direction") ?? {}) as Json;
    const comment = text(d.get("file:/comment.md")).trim();
    const problems: string[] = [];
    const states = rows(applied?.stateRoles).map(word);
    const categories = rows(applied?.categoryRoles).map(word);
    const commentId = word(applied?.commentId);
    const open = flag(applied?.open);
    const left = rows(applied?.uncommittedFiles).map(folder);
    if (!applied) problems.push("applied.json is not a JSON object");
    else {
      if (number(applied.number) !== number(item?.number)) problems.push(`number is not ${item?.number}`);
      if (canonical(states) !== canonical([direction.state])) problems.push(`stateRoles must be only ${direction.state}, not [${states.join(", ")}]`);
      const wanted = direction.category ? [direction.category] : rows(item?.categoryRoles).map(word); // refused: left as it was
      if (!same(categories, wanted)) problems.push(`categoryRoles must be [${wanted.join(", ")}], not [${categories.join(", ")}]`);
      if (open === undefined) problems.push("open is not true or false");
      else if (open === (direction.state === "wontfix")) problems.push(`the item is ${open ? "open" : "closed"} although its state is ${direction.state}`);
      if (comment && !/\d/.test(commentId)) problems.push("commentId holds no id of the posted comment");
      if (comment && text(applied.commentFirstLine).trim() !== comment.split("\n")[0].trim()) problems.push("commentFirstLine, as read back from the tracker, is not the disclaimer");
      if (!comment && commentId && commentId !== "null") problems.push("a comment is recorded although comment.md does not exist");
      if (!Array.isArray(applied.uncommittedFiles)) problems.push("uncommittedFiles is not a list");
      const expected = [folder(readJson(d, "rejection.json")?.path), ...recordedRounds(d).flatMap((r) => rows(r.filesChanged).map(folder))].filter(Boolean);
      const lost = [...new Set(expected)].filter((p) => !left.includes(p));
      if (lost.length) problems.push(`uncommittedFiles leaves out ${lost.join(", ")}`);
    }
    const files = left.length ? ` Left uncommitted in the repository: ${left.join(", ")}.` : " No repository file was left uncommitted.";
    if (problems.length) {
      const tries = Number(d.get("var:applyOutcomeTries") ?? 0) + 1;
      const reason = `Check: ${problems.join("; ")}.`;
      if (tries < 2) return { event: "revise", facts: { reason }, assign: { applyOutcomeTries: tries } };
      const holds = `The tracker holds, by the last record: roles [${[...categories, ...states].join(", ")}], comment ${commentId || "none"}, ${open === false ? "closed" : open ? "open" : "open or closed unknown"}.`;
      return { event: "checkFailed", facts: { reason, holds }, assign: { status: `${reason} ${holds}${files}` } };
    }
    const status = `#${number(item?.number)} is ${direction.state}${direction.category ? ` (${direction.category})` : ""}${comment ? `, comment ${commentId} posted` : ", no comment posted"}.${files}`;
    const assign = { status, applyOutcomeTries: 0 };
    if (direction.state === "ready-for-agent") return { event: "agentRoleApplied", assign };
    if (direction.state === "ready-for-human") return { event: "humanRoleApplied", assign };
    if (direction.state === "needs-info") return { event: "infoRoleApplied", assign };
    return { event: direction.state === "wontfix" ? "closedAsWontfix" : "triageRoleApplied", assign };
  },
);

// ---- Ends ----

export const ReadyForAgent = observe({ watch: ["state:visit"] }, () => "readyForAgent");
export const ReadyForHuman = observe({ watch: ["state:visit"] }, () => "readyForHuman");
export const NeedsInfo = observe({ watch: ["state:visit"] }, () => "needsInfo");
export const Wontfix = observe({ watch: ["state:visit"] }, () => "wontfix");
export const NeedsTriage = observe({ watch: ["state:visit"] }, () => "needsTriage");
export const SetupMissing = observe({ watch: ["state:visit"] }, () => "setupMissing");
export const Stopped = observe({ watch: ["state:visit"] }, () => "stopped");
