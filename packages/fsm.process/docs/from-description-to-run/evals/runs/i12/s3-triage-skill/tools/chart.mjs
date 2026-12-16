// Writes processes/IssueTriage/process.fsm.json (the chart is kept here, as code, to keep 25 states readable).
import { writeFileSync } from "node:fs";
const v = (name, description, required = true) => ({ name, description, ...(required ? {} : { required: false }) });
const f = (path, description, required = true) => ({ path, description, ...(required ? {} : { required: false }) });
const AGENT_TIMEOUT = "20m";
const agent = (tools) => ({ agent: { tools: ["read_data", ...tools] }, timeout: AGENT_TIMEOUT });
const STATE_ENUM = ["needs-triage", "needs-info", "ready-for-agent", "ready-for-human", "wontfix"];
const decline = (event) => ({ [event]: "The maintainer declined the form." });

const Interpret = {
  key: "Interpret",
  description: "Interpret the maintainer's request: which of the four kinds of triage work it asks for, which item, which target state.",
  outcome: "mode is attention, triage, override, ready or unknown; item is a #number for triage and override; target is a canonical state role for override.",
  inputs: { variables: [v("request", "The maintainer's words.")] },
  outputs: { variables: [v("mode", "attention, triage, override, ready or unknown."), v("item", "The item as #<number>, or \"\".", false), v("target", "The canonical state role an override moves to, or \"\".", false)] },
  ...agent([]),
  events: { interpreted: "mode, item and target are valid for the request.", failed: "The agent's mode, item or target is not one the outcome allows." },
};
const CheckLabels = {
  key: "CheckLabels",
  description: "Route by the label mapping: given when every canonical role has its label string.",
  outcome: "labels maps all seven canonical roles to a non-empty label string, or does not.",
  inputs: { variables: [v("labels", "The label mapping.", false)] },
  outputs: { variables: [v("route", "given or missing.", false)] },
  events: { given: "Every canonical role has a label string.", missing: "The label mapping is absent or incomplete." },
};
const labelProps = Object.fromEntries(["bug", "enhancement", "needsTriage", "needsInfo", "readyForAgent", "readyForHuman", "wontfix"].map((k) => [k, { type: "string", minLength: 1, title: k }]));
const AskLabels = {
  key: "AskLabels",
  description: "Ask the maintainer for the label string of each canonical role, telling them to run /setup-matt-pocock-skills.",
  outcome: "labels maps all seven canonical roles to a label string.",
  outputs: { variables: [v("labels", "The label mapping the maintainer gave.", false), v("labelsStatus", "given or declined.", false)] },
  asks: { labels: { kind: "questions", message: "No label mapping was provided to /triage. Run /setup-matt-pocock-skills to set it up, or give the actual label string of each canonical role here.", schema: { type: "object", properties: labelProps, required: Object.keys(labelProps) } } },
  events: { given: "The maintainer gave every label string.", unconfigured: "The maintainer declined: the labels stay unknown." },
};
const Route = {
  key: "Route",
  description: "Route by the interpreted mode: attention and ready to the queue, triage to one item, override to the override.",
  outcome: "mode is one of attention, ready, triage, override, unknown.",
  inputs: { variables: [v("mode", "The interpreted mode.")] },
  outputs: { variables: [v("route", "The mode routed.", false)] },
  events: { queue: "mode is attention or ready.", triage: "mode is triage.", override: "mode is override.", unclear: "mode is unknown: the request is none of the four." },
};
const Query = {
  key: "Query",
  description: "Query the issue tracker and write the queue the mode asks for: for attention the three buckets oldest first (unlabeled; needs-triage; needs-info with reporter activity since the last triage notes), external PRs included and tagged; for ready the items in ready-for-agent.",
  outcome: "queue.md has, for attention, the headings `## Unlabeled (n)`, `## needs-triage (n)`, `## needs-info with reporter activity (n)`, or for ready `## ready-for-agent (n)`, one line per item tagged [PR] or [issue] with a one-line summary; items lists every #number in it.",
  inputs: { variables: [v("mode", "attention or ready."), v("tracker", "The tracker's folder."), v("labels", "The label mapping.")] },
  outputs: { files: [f("queue.md", "The buckets, one line per item.")], variables: [v("items", "Every #number listed, as an array of strings.")] },
  ...agent(["Bash", "Read", "Write"]),
  events: { queued: "queue.md shows the three attention buckets.", listed: "queue.md lists the items ready for agents.", failed: "queue.md or items is not as the outcome says." },
};
const Pick = {
  key: "Pick",
  description: "Show the maintainer the queue and let them pick an item to triage.",
  outcome: "item is one of the #numbers in items, or the maintainer picked none.",
  inputs: { files: [f("queue.md", "The queue.")], variables: [v("itemList", "The #numbers listed.")] },
  outputs: { variables: [v("itemRef", "The picked #number.", false), v("pickNote", "Why the form is asked again, or \"\".", false), v("pickStatus", "picked or none.", false)] },
  asks: { pick: { kind: "questions", message: "Which item do you want to triage? Give its #number from the list.", schema: { type: "object", properties: { item: { type: "string", minLength: 1, title: "Item (#number)" } }, required: ["item"] } } },
  events: { picked: "The maintainer picked an item in the list.", notListed: "The answer names no item in the list.", presented: "The maintainer picked none (declined)." },
};
const Queue = {
  key: "Queue",
  description: "Show what needs attention or what is ready for agents, and for attention let the maintainer pick.",
  outcome: "queue.md lists the items asked for, and for attention the maintainer picked one or none.",
  transitions: [["", "*", "Query"], ["Query", "queued", "Pick"], ["Query", "listed", ""], ["Query", "failed", ""], ["Query", "timedOut", ""],
    ["Pick", "notListed", "Pick"], ["Pick", "picked", ""], ["Pick", "presented", ""]],
  states: [Query, Pick],
};

const Gather = {
  key: "Gather",
  description: "Gather context: read the full issue or PR (body, comments, labels, author, dates; for a PR the diff), parse prior triage notes, explore the codebase with the domain glossary and ADRs, search for an existing implementation by domain concept, and read .out-of-scope/*.md for a prior rejection.",
  outcome: "context.md has `## The item`, `## Prior triage notes`, `## Redundancy check` (where it looked, and found or not) and `## Prior rejections`; kind is issue or pr; stateRoles lists the canonical state roles the item carries; implementedAt is the path of an existing implementation or \"\".",
  inputs: { variables: [v("itemRef", "The item as #<number>."), v("tracker", "The tracker's folder."), v("repo", "The codebase."), v("labels", "The label mapping.")] },
  outputs: { files: [f("context.md", "What was gathered.")], variables: [v("kind", "issue or pr."), v("stateRoles", "Canonical state roles on the item, an array."), v("implementedAt", "Path of an existing implementation, or \"\".")] },
  ...agent(["Bash", "Read", "Write"]),
  events: { gathered: "The item carries at most one state role.", conflict: "The item carries more than one state role.", failed: "context.md or a variable is not as the outcome says." },
};
const AskConflict = {
  key: "AskConflict",
  description: "Flag the conflicting state roles to the maintainer and ask which state the item is in before doing anything else.",
  outcome: "keptState is the canonical state role the maintainer chose.",
  inputs: { files: [f("context.md", "What was gathered.")], variables: [v("stateRoles", "The conflicting roles.")] },
  outputs: { variables: [v("keptState", "The state the maintainer kept.", false), v("conflictStatus", "resolved or declined.", false)] },
  asks: { conflict: { kind: "questions", message: "This item carries conflicting state roles. Which state is it in?", schema: { type: "object", properties: { state: { type: "string", enum: STATE_ENUM, title: "State" } }, required: ["state"] } } },
  events: { resolved: "The maintainer chose the state.", cancelled: "The maintainer declined: nothing is done." },
};
const Recommend = {
  key: "Recommend",
  description: "Recommend a category and a state with reasoning, plus a brief codebase summary relevant to the request, including whether it is already implemented; with prior triage notes, present the updated picture.",
  outcome: "recommendation.md has `## Recommendation` (category, state, reasoning) and `## Codebase`; category is bug or enhancement; state is a canonical state role; needsGrilling is a boolean.",
  inputs: { files: [f("context.md", "What was gathered.")], variables: [v("itemRef", "The item as #<number>."), v("kind", "issue or pr."), v("implementedAt", "Existing implementation or \"\"."), v("keptState", "The state the maintainer kept on a conflict.", false)] },
  outputs: { files: [f("recommendation.md", "The recommendation.")], variables: [v("category", "bug or enhancement."), v("state", "A canonical state role."), v("needsGrilling", "Whether the request needs fleshing out.")] },
  ...agent(["Read", "Write"]),
  events: { recommended: "category, state and recommendation.md are as the outcome says.", failed: "A value is not as the outcome says." },
};
const directionSchema = { type: "object", properties: { category: { type: "string", enum: ["bug", "enhancement"] }, state: { type: "string", enum: STATE_ENUM }, note: { type: "string" } }, required: ["category", "state"] };
const Direction = {
  key: "Direction",
  description: "Show the maintainer the recommendation and wait for their direction: the category and state they want.",
  outcome: "directedCategory and directedState hold the maintainer's choice.",
  inputs: { files: [f("recommendation.md", "The recommendation.")], variables: [v("recCategory", "Recommended category."), v("recState", "Recommended state.")] },
  outputs: { variables: [v("directedCategory", "Chosen category.", false), v("directedState", "Chosen state.", false), v("directionNote", "The maintainer's note.", false), v("targetState", "needs-triage on a decline.", false), v("targetCategory", "The recommended category on a decline.", false), v("declined", "true on a decline.", false)] },
  asks: { direction: { kind: "questions", message: "Here is my recommendation. Which category and state do you want?", schema: directionSchema } },
  events: { directed: "The maintainer gave a category and a state.", declined: "The maintainer declined: the item stays in needs-triage." },
};
const Verify = {
  key: "Verify",
  description: "Verify the claim before any grilling: for a bug reproduce it from the reporter's steps; for a PR check out the diff and run the relevant tests or commands; report confirmed (with the code path), failed, or insufficient detail.",
  outcome: "verify.md starts with a line `Verification: confirmed|failed|insufficient` and says what was run and, when confirmed, the code path; verification holds the same value.",
  inputs: { files: [f("context.md", "What was gathered.")], variables: [v("itemRef", "The item as #<number>."), v("kind", "issue or pr."), v("tracker", "The tracker's folder."), v("repo", "The codebase."), v("directedCategory", "Chosen category.")] },
  outputs: { files: [f("verify.md", "The verification report.")], variables: [v("verification", "confirmed, failed or insufficient.")] },
  ...agent(["Bash", "Read", "Write"]),
  events: { verified: "verification and verify.md agree on a valid value.", failed: "verification is not as the outcome says." },
};
const Decide = {
  key: "Decide",
  description: "Show the maintainer the verification and let them confirm or change the category and state, and say whether to grill the request.",
  outcome: "targetCategory and targetState hold the maintainer's final choice, grill whether to grill.",
  inputs: { files: [f("verify.md", "The verification report.")], variables: [v("directedCategory", "Chosen category."), v("directedState", "Chosen state."), v("recGrill", "The recommendation's view.")] },
  outputs: { variables: [v("targetCategory", "Final category.", false), v("targetState", "Final state.", false), v("grill", "Whether to grill.", false), v("declined", "true on a decline.", false)] },
  asks: { decide: { kind: "questions", message: "Here is what the verification found. Confirm or change the category and state, and say whether to grill the request into shape.", schema: { type: "object", properties: { ...directionSchema.properties, grill: { type: "boolean" } }, required: ["category", "state", "grill"] } } },
  events: { grill: "The maintainer asked to grill the request.", apply: "The maintainer confirmed the outcome without grilling.", declined: "The maintainer declined: the item stays in needs-triage." },
};
const Grill = {
  key: "Grill",
  description: "Grill the request into shape a round of questions at a time with the maintainer, with the grilling and domain-modeling skills, sharpening domain terms and updating the glossary as decisions land.",
  outcome: "grill.md has `## Established` with one `- ` line per decision; GLOSSARY.md is the project's glossary with the sharpened terms when any changed.",
  inputs: { files: [f("context.md", "What was gathered."), f("verify.md", "The verification report.")], variables: [v("itemRef", "The item as #<number>."), v("repo", "The codebase.")] },
  outputs: { files: [f("grill.md", "What grilling established."), f("GLOSSARY.md", "The updated glossary.", false)] },
  agent: { tools: ["read_data", "Skill", "ask", "Bash", "Read", "Write"] }, timeout: AGENT_TIMEOUT,
  events: { grilled: "grill.md lists what was established.", failed: "grill.md is not as the outcome says." },
};
const TriageItem = {
  key: "TriageItem",
  description: "Triage one issue or PR: gather context, recommend, wait for direction, verify the claim, grill if needed.",
  outcome: "targetState and targetCategory hold the maintainer's choice, with context.md, recommendation.md, verify.md (and grill.md when grilled) behind it.",
  transitions: [["", "*", "Gather"], ["Gather", "gathered", "Recommend"], ["Gather", "conflict", "AskConflict"], ["Gather", "failed", ""], ["Gather", "timedOut", ""],
    ["AskConflict", "resolved", "Recommend"], ["AskConflict", "cancelled", ""],
    ["Recommend", "recommended", "Direction"], ["Recommend", "failed", ""], ["Recommend", "timedOut", ""],
    ["Direction", "directed", "Verify"], ["Direction", "declined", ""],
    ["Verify", "verified", "Decide"], ["Verify", "failed", ""], ["Verify", "timedOut", ""],
    ["Decide", "grill", "Grill"], ["Decide", "apply", ""], ["Decide", "declined", ""],
    ["Grill", "grilled", ""], ["Grill", "failed", ""], ["Grill", "timedOut", ""]],
  states: [Gather, AskConflict, Recommend, Direction, Verify, Decide, Grill],
};

const Plan = {
  key: "Plan",
  description: "Read the item and write what the override is about to do: role changes, comment, close.",
  outcome: "plan.md has `## Role changes`, `## Comment` and `## Close`; currentState is the canonical state role the item carries now, or none; category is bug or enhancement.",
  inputs: { variables: [v("itemRef", "The item as #<number>."), v("targetRole", "The target state role."), v("tracker", "The tracker's folder."), v("labels", "The label mapping.")] },
  outputs: { files: [f("plan.md", "What the override will do.")], variables: [v("currentState", "The state now, or none."), v("category", "bug or enhancement.")] },
  ...agent(["Bash", "Read", "Write"]),
  events: { planned: "plan.md, currentState and category are as the outcome says.", failed: "A value is not as the outcome says." },
};
const Unusual = {
  key: "Unusual",
  description: "Route by the move: usual when the state transitions allow it (unlabeled to needs-triage; needs-triage to needs-info, ready-for-agent, ready-for-human or wontfix; needs-info to needs-triage) or the maintainer confirmed it.",
  outcome: "The move from currentState to target is in the transition table, or confirmed is true, or neither.",
  inputs: { variables: [v("nowState", "The state now."), v("targetRole", "The target state role."), v("confirmed", "The maintainer confirmed an unusual move.", false)] },
  outputs: { variables: [v("route", "usual or unusual.", false)] },
  events: { usual: "The move is allowed or confirmed.", unusual: "The move is not in the transition table." },
};
const FlagUnusual = {
  key: "FlagUnusual",
  description: "Flag the unusual transition and ask the maintainer before proceeding.",
  outcome: "confirmed is true, or the maintainer refused the move.",
  inputs: { variables: [v("nowState", "The state now."), v("targetRole", "The target state role.")] },
  outputs: { variables: [v("confirmed", "true when approved.", false), v("overrideStatus", "unusual-rejected or declined.", false)] },
  asks: { unusual: { kind: "approval", message: "This transition looks unusual. Proceed anyway?" } },
  events: { confirmed: "The maintainer approved the unusual move.", cancelled: "The maintainer rejected or declined the move." },
};
const Confirm = {
  key: "Confirm",
  description: "Confirm with the maintainer what the override is about to do (role changes, comment, close).",
  outcome: "The maintainer approved plan.md; targetState is target and targetCategory the item's category.",
  inputs: { files: [f("plan.md", "What the override will do.")], variables: [v("targetRole", "The target state role."), v("itemCategory", "The item's category.")] },
  outputs: { variables: [v("targetState", "The target state.", false), v("targetCategory", "The category.", false), v("overrideStatus", "rejected or declined.", false)] },
  asks: { confirm: { kind: "approval", message: "This is what I am about to do. Go ahead?" } },
  events: { approved: "The maintainer approved a move to a state other than ready-for-agent.", askBrief: "The maintainer approved a move to ready-for-agent.", cancelled: "The maintainer rejected or declined." },
};
const AskBrief = {
  key: "AskBrief",
  description: "Ask the maintainer whether they want an agent brief written for this move to ready-for-agent without grilling.",
  outcome: "writeBrief is true or false.",
  outputs: { variables: [v("writeBrief", "Whether to write a brief.", false)] },
  asks: { brief: { kind: "choice", message: "Moving to ready-for-agent without a grilling session. Do you want an agent brief written?", options: [{ value: "yes", label: "Write an agent brief" }, { value: "no", label: "Just apply the role" }] } },
  events: { apply: "The maintainer answered (a decline is no brief)." },
};
const Override = {
  key: "Override",
  description: "Apply the maintainer's state override: confirm what will be done, flagging an unusual transition first, and for ready-for-agent ask about a brief.",
  outcome: "targetState is the maintainer's target, confirmed, with plan.md and the brief choice.",
  transitions: [["", "*", "Plan"], ["Plan", "planned", "Unusual"], ["Plan", "failed", ""], ["Plan", "timedOut", ""],
    ["Unusual", "usual", "Confirm"], ["Unusual", "unusual", "FlagUnusual"],
    ["FlagUnusual", "confirmed", "Unusual"], ["FlagUnusual", "cancelled", ""],
    ["Confirm", "approved", ""], ["Confirm", "askBrief", "AskBrief"], ["Confirm", "cancelled", ""],
    ["AskBrief", "apply", ""]],
  states: [Plan, Unusual, FlagUnusual, Confirm, AskBrief],
};

const Compose = {
  key: "Compose",
  description: "Choose the comment the outcome needs: a brief for ready-for-agent (unless an override refused one), a brief with why it can't be delegated for ready-for-human, triage notes for needs-info, by reason for wontfix (already implemented, rejected bug, rejected enhancement), a progress note for needs-triage after a verification, none otherwise.",
  outcome: "action is one of brief, humanBrief, notes, implemented, rejectBug, rejectEnhancement, progress, labels.",
  inputs: { variables: [v("targetState", "Final state."), v("targetCategory", "Final category."), v("mode", "triage or override."), v("implementedAt", "Existing implementation.", false), v("writeBrief", "Override brief choice.", false), v("declined", "A declined direction.", false)] },
  outputs: { variables: [v("action", "What to post.", false)] },
  events: { draft: "The action needs a comment.", labelsOnly: "The action is the labels alone." },
};
const Draft = {
  key: "Draft",
  description: "Draft the comment the action needs, starting with the AI disclaimer, and for a rejected enhancement the .out-of-scope/ entry it links to.",
  outcome: "comment.md starts with the line `> *This was generated by AI during triage.*` and has the parts its action needs (brief: `## Summary`, `## Current behavior`, `## Desired behavior`, `## Acceptance criteria`, `## Out of scope`; humanBrief also `## Why not delegated`; notes: `## Triage Notes`, `**What we've established so far:**`, `**What we still need from you`; implemented: the path where it lives; rejectEnhancement: a link to `.out-of-scope/<oosSlug>.md`); for rejectEnhancement out-of-scope.md starts with `# ` and oosSlug is lowercase words joined by hyphens.",
  inputs: { files: [f("context.md", "What was gathered.", false), f("recommendation.md", "The recommendation.", false), f("verify.md", "The verification.", false), f("grill.md", "What grilling established.", false), f("plan.md", "The override plan.", false)],
    variables: [v("action", "What to write."), v("itemRef", "The item as #<number>."), v("targetState", "Final state."), v("targetCategory", "Final category."), v("implementedAt", "Existing implementation.", false), v("tracker", "The tracker's folder."), v("repo", "The codebase."), v("briefGuide", "AGENT-BRIEF.md."), v("outOfScopeGuide", "OUT-OF-SCOPE.md.")] },
  outputs: { files: [f("comment.md", "The comment to post."), f("out-of-scope.md", "The .out-of-scope/ entry.", false)], variables: [v("oosSlug", "The entry's file name without .md.", false)] },
  ...agent(["Bash", "Read", "Write"]),
  events: { drafted: "comment.md has the disclaimer and the parts its action needs.", redraft: "comment.md misses a part; the reason says which.", checkFailed: "The third draft still misses a part.", failed: "The agent failed." },
};
const Post = {
  key: "Post",
  description: "Apply the outcome on the tracker: set the category and state labels (actual strings, other state labels removed), post comment.md, close for wontfix, write the .out-of-scope/ entry into the repository.",
  outcome: "posted names the labels the item now carries (the category's and the state's), whether a comment was posted and whether the item was closed, and the .out-of-scope/ path written or \"\"; posted.md says the same.",
  inputs: { files: [f("comment.md", "The comment.", false), f("out-of-scope.md", "The entry.", false)], variables: [v("itemRef", "The item as #<number>."), v("action", "What to post."), v("targetState", "Final state."), v("targetCategory", "Final category."), v("labels", "The label mapping."), v("tracker", "The tracker's folder."), v("repo", "The codebase."), v("oosSlug", "The entry's name.", false)] },
  outputs: { files: [f("posted.md", "What the tracker now holds.")], variables: [v("posted", "{ labels, commented, closed, outOfScope }.")] },
  ...agent(["Bash", "Read", "Write"]),
  events: { readyForAgent: "The item is in ready-for-agent.", readyForHuman: "The item is in ready-for-human.", needsInfo: "The item is in needs-info.", wontfix: "The item is in wontfix and closed.", needsTriage: "The item is in needs-triage.", checkFailed: "The tracker does not hold what the action needs.", failed: "The agent failed." },
};
const Apply = {
  key: "Apply",
  description: "Apply the outcome: draft the comment the state needs, then post it and set the roles on the tracker.",
  outcome: "The tracker holds the labels, the comment and the close the action needs.",
  transitions: [["", "*", "Compose"], ["Compose", "draft", "Draft"], ["Compose", "labelsOnly", "Post"],
    ["Draft", "drafted", "Post"], ["Draft", "redraft", "Draft"], ["Draft", "checkFailed", ""], ["Draft", "failed", ""], ["Draft", "timedOut", ""],
    ["Post", "readyForAgent", ""], ["Post", "readyForHuman", ""], ["Post", "needsInfo", ""], ["Post", "wontfix", ""], ["Post", "needsTriage", ""],
    ["Post", "checkFailed", ""], ["Post", "failed", ""], ["Post", "timedOut", ""]],
  states: [Compose, Draft, Post],
};

const chart = {
  key: "IssueTriage",
  description: "Move issues and external PRs through the triage roles as the maintainer's request asks.",
  outcome: "The request is answered: a queue is shown, or the item carries exactly one category role and one state role, with the comment its state needs posted, starting with the disclaimer.",
  transitions: [["", "*", "Interpret"], ["Interpret", "interpreted", "CheckLabels"], ["Interpret", "failed", ""], ["Interpret", "timedOut", ""],
    ["CheckLabels", "given", "Route"], ["CheckLabels", "missing", "AskLabels"],
    ["AskLabels", "given", "Route"], ["AskLabels", "unconfigured", ""],
    ["Route", "queue", "Queue"], ["Route", "triage", "TriageItem"], ["Route", "override", "Override"], ["Route", "unclear", ""],
    ["Queue", "picked", "TriageItem"], ["Queue", "listed", ""], ["Queue", "presented", ""], ["Queue", "failed", ""], ["Queue", "timedOut", ""],
    ["TriageItem", "apply", "Apply"], ["TriageItem", "grilled", "Apply"], ["TriageItem", "declined", "Apply"], ["TriageItem", "cancelled", ""], ["TriageItem", "failed", ""], ["TriageItem", "timedOut", ""],
    ["Override", "apply", "Apply"], ["Override", "approved", "Apply"], ["Override", "cancelled", ""], ["Override", "failed", ""], ["Override", "timedOut", ""],
    ["Apply", "readyForAgent", ""], ["Apply", "readyForHuman", ""], ["Apply", "needsInfo", ""], ["Apply", "wontfix", ""], ["Apply", "needsTriage", ""],
    ["Apply", "checkFailed", ""], ["Apply", "failed", ""], ["Apply", "timedOut", ""]],
  states: [Interpret, CheckLabels, AskLabels, Route, Queue, TriageItem, Override, Apply],
};
const out = new URL("../processes/IssueTriage/process.fsm.json", import.meta.url);
writeFileSync(out, JSON.stringify(chart, null, 2) + "\n");
console.log("wrote", out.pathname);
