# MAPPING — source `s3-triage-skill/source.md` (the `triage` agent skill) → process `Triage`

One root process `Triage` (no children: one item is triaged per run). Composites: `Attention`, `Review`, `Override`, `Apply`.

## Stages

| # | Source (quoted) | State | Kind |
|---|---|---|---|
| 1 | "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `Labels` → `AskLabels` | data decision on parameter `labels` (`given`/`missing`), then a form with the notice; decline → end `unconfigured` (patterns: A notice). Placed first: the first step needing it (`Interpret` reads labels to tell current state roles). |
| 2 | "The maintainer invokes `/triage` and describes what they want in natural language. Interpret the request and act." / "Resolve a bare `#42` to an issue or PR per the tracker config." | `Interpret` | agent work (parameter `request`); returns `mode` (`attention`, `item`, `override`, `unknown`), `issue`, `kind` (issue/pr), `targetState`, `currentStates`, `currentCategory` |
| 2b | (engine) a request naming none of the modes | `Route` → `Restate` | data decision on `mode`; `unknown` → a form asking the maintainer to say it again (asked until given), decline → `cancelled` |
| 3 | "Show what needs attention: Query the issue tracker and present three buckets, oldest first: Unlabeled; needs-triage; needs-info with reporter activity since the last triage notes." "include external PRs … tag each line `[PR]` or `[issue]`" "Show counts and a one-line summary per item." | `Attention/Survey` | agent work: writes `attention.md`, returns `items` |
| 4 | "Let the maintainer pick." | `Attention/Pick` | a person's step (questions: item number, checked against `items`, re-asked when not on the list); decline → end `unpicked` |
| 5 | "Gather context. Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too). Parse any prior triage notes … Explore the codebase using the project's domain glossary, respecting ADRs … (a) redundancy … report where you looked … (b) prior rejection: read `.out-of-scope/*.md`" + "Recommend. Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary … (including whether it's already implemented)" + "Resuming a previous session: … present an updated picture" | `Review/Gather` | agent work, one checklist: writes `recommendation.md`, returns `recommendation`, `currentStates`, `currentCategory` |
| 6 | "If state roles conflict, flag it and ask the maintainer before doing anything else." | `Review/Conflict` → `Review/Resolve` | data decision on `currentStates` (`conflict`/`clear`), then a form: which state role holds; decline → `cancelled` |
| 7 | "Wait for direction." | `Review/Direction` | a person's step (questions: `category`, `state` enum incl. `wontfix-implemented`/`wontfix-rejected`), shows `recommendation.md`; decline → `cancelled` |
| 8 | "Verify the claim. Before any grilling … For a bug, reproduce it … For a PR, confirm the diff does what it claims: check it out, run the relevant tests … Report what happened: confirmed (with code path), failed, or insufficient detail" | `Review/Verify` | agent work: `verification.md` + `verified` |
| 9 | "insufficient detail (a strong `needs-info` signal)" (the report comes after the direction) | `Review/Settle` | a person's step: confirm or change the state, the direction as default (patterns: a report after the decision); also "if needed" for grilling (`grill` boolean); decline → `cancelled` |
| 10 | "Grill (if needed). If the request needs fleshing out, call the Skill tool twice, for "grilling" and "domain-modeling", and grill it into shape a round of questions at a time, sharpening domain terms and updating `GLOSSARY.md`/ADRs inline" | `Review/GrillGate` → `Review/Grill` | data decision on `settled.grill`; agent work with `Skill` and `ask` (questions mid-turn to the maintainer); writes `grill.md`, optional `GLOSSARY.md` |
| 11 | (engine) the review's several routes to one exit | `Review/Directed` | pass-through, assigns `target` |
| 12 | "Quick state override: If the maintainer says "move #42 to ready-for-agent", trust them and apply the role directly. … Skip grilling. If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief." | `Override/BriefGate` → `Override/AskBrief` → `Override/Overridden` | data decision on `targetState`; a form (boolean `brief`; decline = no brief: the work goes on without it); pass-through assigning `target` |
| 13 | "Apply the outcome" (what: role changes, comment, close) | `Apply/Plan` | code: computes `plan` and writes `plan.md` |
| 14 | "Confirm what you're about to do (role changes, comment, close), then act." (override) + "flag transitions that look unusual and ask before proceeding" (any route) | `Apply/Gate` → `Apply/Confirm` | data decision (`ask` when override or unusual, else `go`); approval showing `plan.md`; reject/decline → `notApproved` end |
| 15 | "ready-for-agent: post an agent brief comment (AGENT-BRIEF.md)" / "ready-for-human: same structure as an agent brief, but note why it can't be delegated" / "needs-info: post triage notes (template below)" / wontfix "Already implemented … Point to where it lives" / "Rejected (bug): give a polite explanation" / "Rejected (enhancement): write to `.out-of-scope/`, link to it from a comment" / "needs-triage: apply the role. Optional comment" | `Apply/Compose` → `Apply/Draft` → `Apply/Record` | data decision on `plan.comment` (`draft`/`none`); agent drafts `comment.md` (+ `outOfScopeEntry`); code writes `.out-of-scope/<slug>.md` when `plan.outOfScope` |
| 16 | "post …", "apply the role", "close the issue" | `Apply/Post` | agent work on the tracker (labels, comment, close); returns `posted` |
| 17 | "Every comment or issue posted to the issue tracker during triage **must** start with this disclaimer" | `Apply/Draft` trigger | check of `comment.md`'s first line (and Post posts `comment.md` verbatim) |

## Sentences moved, left out, or folded

| Source | Where / why |
|---|---|
| "a PR is an issue with attached code, using the same roles, same states, and same machine" | one chart; `kind` (issue/pr) read by the prompts of Gather (diff), Verify (check out, run tests), Draft (ready-for-agent/human read against the code) |
| "These are canonical role names. The actual label strings … may differ." | parameter `labels` (canonical → tracker string), read by every agent touching labels |
| "State transitions: an unlabeled issue normally goes to `needs-triage` first; from there … `needs-info` returns to `needs-triage` once the reporter replies." | `Apply/Plan` computes `unusual` from `currentState` → `target.state`: usual = from none or `needs-triage` to any; `needs-info` → `needs-info`/`needs-triage`; any state to itself. Everything else is unusual (choice in RESULT.md). |
| "The maintainer can override at any time" | the `override` mode; and `Settle` lets the maintainer change the state after verification |
| "Discovery surfaces only *external* PRs (the tracker config defines who counts as external) … an explicitly named PR is always triaged regardless of author." | Survey prompt; tracker config = `tracker config` of the fake (`prs`, `collaborators`); Interpret never filters |
| "When PRs are in scope" | tracker config `prs` (a capability the source branches on; the fake holds `true`) |
| "Reference docs AGENT-BRIEF.md / OUT-OF-SCOPE.md" | linked documents we lack: parameters `briefGuide`, `outOfScopeGuide` (paths), short fakes in `fixtures/docs/` written from what the source says |
| "Explore the codebase using the project's domain glossary, respecting ADRs" | Gather prompt, codebase = parameter `repo` |
| "Capture everything resolved during grilling under "established so far"" / "Questions must be specific and actionable" | Draft prompt (reads `grill.md`); the check pins the template's two bold lines |
| "Parse any prior triage notes so you don't re-ask resolved questions" / "Resuming … check whether the reporter has answered any outstanding questions" | Gather checklist (`## Prior triage notes` section); Grill and Draft read `recommendation.md` |
| "A confirmed verification makes a much stronger agent brief." | Draft prompt reads `verification.md` |
| "`needs-triage`: … Optional comment if there's partial progress." | no comment (`plan.comment = none`): the optional comment is left out (RESULT.md) |
| `disable-model-invocation: true` (front matter) | out of scope: the source's runtime (how the skill is started) |
| "`/triage`" invocation, "call the Skill tool" | the run itself; Skill named in Grill's tools with how to work without it |
| "If not, tell the user to run `/setup-matt-pocock-skills`" | the notice shown with `AskLabels` |
| "What's ready for agents to pick up?" (an example request) | mode `attention`? No: it asks for a list the three buckets do not hold. Interpret reads it as `unknown` → `Restate` (RESULT.md ambiguity) |

## Required contents → carrier

| Required item | Carried by |
|---|---|
| three buckets, oldest first, counts, one line per item, `[PR]`/`[issue]` tags | `attention.md` (Survey), `items` |
| category + state recommendation with reasoning | `recommendation` variable + `recommendation.md` `## Recommendation` |
| brief codebase summary | `recommendation.md` `## Codebase` |
| whether already implemented, where looked | `recommendation.md` `## Redundancy` (line `Already implemented: yes|no`), `recommendation.implementedAt` |
| matching `.out-of-scope` entries | `recommendation.md` `## Prior rejections` |
| prior triage notes, answered questions | `recommendation.md` `## Prior triage notes` |
| verification: confirmed (with code path) / failed / insufficient | `verification.md` (`Result:` line, `Code path:` when confirmed), `verified` |
| grilling decisions | `grill.md` `## Established`, `## Open questions`; `GLOSSARY.md` |
| agent brief (AGENT-BRIEF.md structure) | `comment.md` (Draft) |
| why it can't be delegated | `comment.md` `## Why not delegated` |
| triage notes template | `comment.md` `## Triage Notes` + the two bold lines |
| where an implemented change lives | `comment.md` line `Already implemented in \`<path>\`` |
| `.out-of-scope` entry and its link | `outOfScopeEntry` → `.out-of-scope/<slug>.md` (Record); `comment.md` names `.out-of-scope/<slug>.md` |
| disclaimer | first line of `comment.md` |
| one category role and one state role | `plan` (Plan), `posted.labels` (Post) |

## Done when / otherwise

| Done when | Trigger |
|---|---|
| request interpreted | `Interpret`: `mode` in the four values; `item`/`override` need `issue` and `kind`; `override` needs `targetState` canonical |
| attention shown | `Survey`: three bucket headings in `attention.md`, `items` a list |
| item picked | `Pick`: number on `items`, else re-asked with a note (loop) |
| context gathered | `Gather`: four sections + `Already implemented:` line; `recommendation.state` canonical |
| verified | `Verify`: `Result:` line equals `verified`; `confirmed` has `Code path:` |
| grilled | `Grill`: `grill.md` has `## Established` |
| drafted | `Draft`: disclaimer first line + the kind's required parts (bounded: 3 tries → `checkFailed`) |
| posted | `Post`: `posted.labels` holds the target state's and category's label strings and no other state label; comment posted iff planned; closed iff planned. After an outside effect: else `failed` at once |
| "If not" (labels missing) | `AskLabels` (decline → `unconfigured`) |
| "if needed" (grilling) | `GrillGate` on `settled.grill` |
| "If found, it's an already-implemented `wontfix`" | the recommendation says so; the maintainer's `Direction` decides (`wontfix-implemented`) |
| "If state roles conflict" | `Conflict` → `Resolve` |
| "If moving to ready-for-agent without a grilling session" | `BriefGate` (override only: the review route always gets a brief for ready-for-agent) |

## Ends

| End (root event) | Required of it | Routes in |
|---|---|---|
| `applied` | the item carries exactly one category role (when known) and one state role, the planned comment (disclaimer first) is posted, closed iff wontfix | `Apply/Post` |
| `unpicked` | `attention.md` shows the buckets; nothing changed on the tracker | `Attention/Pick` decline |
| `empty` | `attention.md` says nothing needs attention; nothing changed | `Attention/Survey` |
| `cancelled` | nothing changed on the tracker | declines of `Restate`, `Resolve`, `Direction`, `Settle` |
| `notApproved` | nothing changed on the tracker | `Apply/Confirm` reject or decline |
| `unconfigured` | the notice was shown; nothing changed | `AskLabels` decline |
| `checkFailed` | nothing posted | `Interpret` or `Draft` failing its check a third time |
| `failed` | (engine) for `Post`: `posted` says what the tracker holds | any agent failing / timing out |

## Loops

| Loop | Bound |
|---|---|
| `Restate` → `Interpret` (asked until given) | person; decline ends |
| `Pick` re-asked when the number is not on the list | person; decline ends |
| `Interpret` revise (output malformed) | 3 tries → `checkFailed` |
| `Draft` revise (format) | 3 tries → `checkFailed` |
| Grill rounds ("a round of questions at a time") | inside the agent turn (`ask`), no chart loop |

## Cast

| Role | Kind | States |
|---|---|---|
| `maintainer` | a person (job) | `AskLabels`, `Restate`, `Pick`, `Resolve`, `Direction`, `Settle`, `AskBrief`, `Confirm`; answers Grill's `ask` |
| `triager` | an agent | `Interpret`, `Survey`, `Gather`, `Verify`, `Grill`, `Draft`, `Post` |
| `tracker` | an outside service (fake) | acted on by `Survey`, `Gather`, `Post` |
| `reporter` | out of run | the source waits on them in `needs-info`: the run ends `applied` with the notes posted; their reply starts a new run (patterns: a reply from outside the run → starting anew) |

Event senders: form events — the `maintainer`; `interpreted`, `surveyed`, `gathered`, `verified`, `grilled`, `drafted`, `posted` — the check of the `triager`'s output; `revise`, `checkFailed` — the check; data decisions (`given`, `missing`, `attention`, `item`, `override`, `unknown`, `conflict`, `clear`, `grill`, `skip`, `ask`, `go`, `draft`, `none`, `offer`, `direct`) — the decision reading the value; `planned`, `recorded` — the handler; `directed`, `overridden` — the pass-through.

## Outside resources

| Resource | Parameter | Fake |
|---|---|---|
| the issue tracker (issues, PRs, labels, comments, config) | `tracker` (CLI command name, default `tracker`) | `fixtures/bin/tracker` over `fixtures/tracker/issues.json`, log in `fixtures/host/log.jsonl`; written by `fixtures/setup.sh` from `processes/Triage/scripted/tracker.json` |
| the codebase (glossary, ADRs, `.out-of-scope/`, PR branches, tests) | `repo` | `fixtures/repo` git repository built by `setup.sh` (fixed dates) |
| label mapping | `labels` | given in the path's params (or asked) |
| AGENT-BRIEF.md | `briefGuide` | `fixtures/docs/AGENT-BRIEF.md` |
| OUT-OF-SCOPE.md | `outOfScopeGuide` | `fixtures/docs/OUT-OF-SCOPE.md` |
| the request ("/triage …") | `request` | path params |

## Goals

Root outcome: "The item named or picked carries one category and one state role on the tracker, with the comment its state needs posted (disclaimer first) and closed when wontfix; or the attention list was shown and nothing picked or nothing needed attention; or the maintainer declined or did not approve, the label mapping was not given, a check failed three times, or the work failed."

- labels on the tracker → `Apply/Post` (role `triager`), from `plan` of `Apply/Plan`, from `target` of `Review/Directed` or `Override/Overridden`.
- comment posted → `Apply/Draft` writes, `Apply/Post` posts.
- closed when wontfix → `Apply/Post`, `plan.close`.
- `.out-of-scope/` written for a rejected enhancement → `Apply/Record` (`outOfScopeEntry` from Draft).
- attention list shown → `Attention/Survey` (`attention.md`), `Attention/Pick` shows it.
- recommendation told → `Review/Gather`, shown by `Review/Direction`.
- verification reported → `Review/Verify`, shown by `Review/Settle`.
- grilled, GLOSSARY updated → `Review/Grill`.
- conflict flagged and asked → `Review/Conflict` + `Review/Resolve`; also shown in `plan.md` for override.
- unusual transitions flagged and asked → `Apply/Plan` + `Apply/Gate` + `Apply/Confirm`.
- override confirmed → `Apply/Confirm` (mode override always asks).
- brief offered on override to ready-for-agent → `Override/AskBrief`.
- label mapping asked with the notice → `AskLabels`.
