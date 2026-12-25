# MAPPING: `triage` skill → process `Triage`

Source: `evals/scenarios/s3-triage-skill/source.md` (an agent skill). One process, `Triage`, flat chart (no
composites: the three modes share Fetch, the conflict check, Draft and Post, so a composite per mode would
repeat them).

## Stages

| # | Source words (quoted) | State | Kind | Notes |
|---|---|---|---|---|
| 1 | "The maintainer invokes `/triage` and describes what they want in natural language. Interpret the request and act." | start parameter `request`; `Interpret` | agent decision (router) | Returns `mode` (attention, triage, override), `item`, `target`. A mode outside the list, or a missing item/target, sends `failed` at once (the request cannot be re-read better: no loop). |
| 2 | "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | start parameter `labelMap`; `LabelMap` → `AskLabels` | decision + person's step | Notice pattern: `missing` opens a form asking for the seven label strings, its message carrying the `/setup-matt-pocock-skills` notice. Decline → end `unconfigured`. Placed right after Interpret: the source puts the check nowhere, and every mode's first tracker step needs the strings. |
| 3 | (router) | `Mode` | decision (engine) | `attention` → ListQueue, `item` → Fetch. Serves sentence 1. |
| 4 | "Query the issue tracker and present three buckets, oldest first: Unlabeled … `needs-triage` … `needs-info` with reporter activity since the last triage notes" | `ListQueue` | agent work | One checklist: three buckets in that order, oldest first, counts, one line per item, `[PR]`/`[issue]` tags when PRs are in scope, only external PRs. Writes `queue.md`, returns `queue` (numbers). |
| 5 | "Show counts and a one-line summary per item. Let the maintainer pick." | `Pick` | person's step | Form shows `queue.md`. A number not in the queue is asked again (asked-until-given loop). Decline → end `shown` (the maintainer looked and picked nothing). |
| 6 | "Resolve a bare `#42` to an issue or PR per the tracker config." / "Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too). Parse any prior triage notes" | `Fetch` | agent work | Writes `item.md`; returns `kind`, `stateRoles` (canonical), `categoryRole`, `priorNotes`. Shared by triage and override. An item the tracker does not have → the agent writes nothing → `failed`. |
| 7 | "If state roles conflict, flag it and ask the maintainer before doing anything else." | `Conflict` → `AskConflict` | decision + person's step | Right after Fetch, before any codebase work or override. Decline → `cancelled`. |
| 8 | (mode) | `ByMode` | decision (engine) | `triage` → Assess, `override` → CheckOverride. |
| 9 | "Explore the codebase using the project's domain glossary, respecting ADRs in the area. Run two checks … (a) redundancy … report where you looked … (b) prior rejection: read `.out-of-scope/*.md`" + "Recommend. Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary relevant to the request (including whether it's already implemented)." | `Assess` | agent work | Steps 1 (codebase part) and 2 are one agent state's checklist: the report is made only of step 1's findings. Writes `assessment.md` (Prior triage, Codebase, Redundancy with where it looked, Prior rejections, Recommendation); returns `recState`, `recCategory`, `implementedAt`, `needsGrilling`. |
| 10 | "Wait for direction." | `Direction` | person's step | Form shows `assessment.md`, pre-filled with the recommendation; fields state (6 values, wontfix split by reason), category, grill (boolean), note. Decline → `cancelled`. |
| 11 | "Verify the claim. Before any grilling … For a bug, reproduce it … For a PR, confirm the diff does what it claims: check it out, run the relevant tests" | `NeedVerify` → `Verify` | decision (engine) + agent work | Runs for a bug or a PR, not when the direction is `wontfix-implemented` (nothing to verify) nor for an enhancement issue (no claim to reproduce). Writes `verify.md` (`Result: confirmed|failed|insufficient`, code path); returns `verification`. |
| 12 | "Report what happened: confirmed (with code path), failed, or insufficient detail (a strong `needs-info` signal)." | `Reconfirm` | person's step | Report after the person decided → a second form confirming or changing the choice, the earlier answer as default (patterns.md). Decline → `cancelled`. |
| 13 | "flag transitions that look unusual and ask before proceeding" ("at any time") | `MoveUsual` → `FlagMove` (triage); `OverrideUsual` → `FlagOverride` (override) | decision + approval | After the last setter of the target in each mode. Reading of "unusual": leaving `ready-for-agent`, `ready-for-human` or `wontfix` for another state. Approve → the decision again, `moveConfirmed` set; reject → triage: back to Direction with the reason; override: `cancelled` (the choice came with the start). |
| 14 | "Grill (if needed). If the request needs fleshing out, call the Skill tool twice, for "grilling" and "domain-modeling", and grill it into shape a round of questions at a time, sharpening domain terms and updating `GLOSSARY.md`/ADRs inline" | `NeedGrill` → `Grill` | decision + agent work asking the maintainer mid-turn (`ask`) | "If needed" = the Direction form's `grill` (pre-filled from `needsGrilling`); never for wontfix. Tools `Skill`, `ask`, `Bash`, `Read`, `Write`; prompt says how to work without the skills. Writes `grilling.md` (`## Established`, `## Glossary and ADR updates`); glossary/ADR edits go into the repository (outside resource). |
| 15 | "Apply the outcome" (5 bullets, 3 wontfix sub-bullets) + "Every comment … must start with this disclaimer" + "Needs-info template" | `NeedDraft` → `Draft` | decision + agent work | Draft writes `comment.md` (and `out-of-scope.md` for a rejected enhancement); trigger checks disclaimer, the template of the kind, the pointer for already-implemented, no out-of-scope entry for already-implemented, the link for rejected enhancement. Bounded send-back loop (`tries`, `checkFailed` on the third failed check). |
| 16 | "post …", "close the issue", "write to `.out-of-scope/`", "apply the role" | `Post` | agent work (outside effect) | Sets exactly one category and one state label (actual strings), posts `comment.md`, closes on wontfix, writes the out-of-scope file in the repo. Check after the effect fails at once: `notApplied`, `posted` saying what the tracker holds. |
| 17 | "Quick state override. If the maintainer says "move #42 to ready-for-agent", trust them and apply the role directly." | `ByMode:override` → `OverrideUsual` | decision | Skips Assess, Verify, Grill ("Skip grilling"). |
| 18 | "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief." | `NeedBrief` → `AskBrief` | decision + person's step | Only for target ready-for-agent. Decline → on without a brief (`briefAnswer: "declined"`). |
| 19 | "Confirm what you're about to do (role changes, comment, close), then act." | `ConfirmPlan` | person's step | Read as a confirmation form listing the planned changes; also asks the category when the item has none (one category role required). Reject or decline → `cancelled`. |
| 20 | "Resuming a previous session. If prior triage notes exist … read them, check whether the reporter has answered any outstanding questions, and present an updated picture before continuing. Don't re-ask resolved questions." | `Fetch` (`priorNotes`) → `Assess` (`## Prior triage` section) → `Grill`/`Draft` prompts | checklist items | A run remembers nothing: "previous session" = notes on the item. |

### Sentences moved or left out

- "disable-model-invocation: true", the frontmatter: out of scope (the source's runtime).
- "Reference docs: AGENT-BRIEF.md, OUT-OF-SCOPE.md": linked documents we lack; Draft and Post work from them → start parameters `briefGuide`, `outOfScopeGuide` with short fakes in `fixtures/docs/` written from what the source says.
- "These are canonical role names. The actual label strings … may differ": the chart uses canonical names; only Post (and ListQueue/Fetch, reading labels) maps them through `labelMap`.
- "State transitions: an unlabeled issue normally goes to `needs-triage` first; from there it moves to …; `needs-info` returns to `needs-triage` once the reporter replies.": the input of `MoveUsual`/`OverrideUsual` (row 13). The reporter's reply is outside the run: the run ends `applied` with state `needs-info`; a later run (resume, row 20) picks it up.
- "The maintainer can override at any time": the override mode (rows 17–19); inside a triage run, the maintainer's override is the Direction/Reconfirm form (any state may be chosen).
- "Examples: …": the four example requests are the paths' `request` values.
- "For a PR, the same states read against the attached code: ready-for-agent means a brief is attached and an agent should take the next step on the diff; ready-for-human means it's ready for a human to merge.": Draft's prompt (PR delta), checked on path `pr-ready-human` (`ready to merge` line).
- "Discovery surfaces only *external* PRs … This filter is discovery-only; an explicitly named PR is always triaged regardless of author.": ListQueue checklist; Fetch has no author filter (path `pr-ready-human`, `attention-shown` checks #31 absent from the queue).
- "A confirmed verification makes a much stronger agent brief.": Draft reads `verify.md`.
- "Capture everything resolved during grilling under "established so far" …. Questions must be specific and actionable": Draft prompt; trigger checks the template headings only (specificity is a soft rule, prompt only).
- "`needs-triage`: apply the role. Optional comment if there's partial progress.": Draft may write no comment (`commentKind: none`), Post then only labels.
- "Every triaged issue should carry exactly one category role and one state role.": Post's check (labels exactly two of the map's strings… the run's own pair).

### Required contents

| Required content | Carrier | Written by |
|---|---|---|
| queue: three buckets in order, counts, one line per item, tags | `queue.md` (`## Unlabeled (n)`, `## needs-triage (n)`, `## needs-info (n)`), `queue` | ListQueue |
| item: body, comments, labels, author, dates, diff for a PR | `item.md` | Fetch |
| recommendation: category, state, reasoning, codebase summary, implemented or not, where it looked | `assessment.md` sections, `recState`, `recCategory`, `implementedAt` | Assess |
| verification: confirmed (with code path) / failed / insufficient | `verify.md` `Result:` line, `verification` | Verify |
| triage notes: established, still need from @reporter | `comment.md` (needs-info template) | Draft |
| agent brief / human brief (+ why not delegable) | `comment.md` (`## Agent Brief`, `### Why this needs a human`) | Draft |
| already implemented: where it lives | `comment.md` names `implementedAt` | Draft |
| rejected enhancement: out-of-scope entry + link | `out-of-scope.md`, link `.out-of-scope/<slug>.md` in `comment.md` | Draft, Post |
| disclaimer first line of every comment | `comment.md` line 1 | Draft (checked), Post (posts as is) |

### "Done when" checks

| Done when | Kind of item | Trigger |
|---|---|---|
| queue listed | queue | `ListQueue`: three headings with counts, `queue` an array of numbers |
| item read | issue / PR | `Fetch`: `item.md` heading `# #<n>`, `kind` issue/pr, `stateRoles` canonical |
| assessed | any | `Assess`: sections present, recommendation values in the lists |
| verified | bug / PR | `Verify`: `verification` in the list and the same `Result:` line in `verify.md` |
| grilled | any not wontfix | `Grill`: `## Established` with at least one bullet |
| comment drafted | each kind (6) | `Draft`: disclaimer + kind's template |
| applied | each target | `Post`: labels = {category, state}, commented ⇔ comment, closed ⇔ wontfix, out-of-scope ⇔ rejected enhancement |

### Otherwise / if not

- "If found, it's an already-implemented `wontfix`": Assess recommends `wontfix-implemented`; the maintainer decides in Direction.
- "If state roles conflict … ask": `Conflict:conflict` → AskConflict; otherwise `clear`.
- "If not [mapping], tell the user to run /setup…": row 2.
- "Grill (if needed)": `NeedGrill:skip` when not needed.
- "If prior triage notes exist": `priorNotes: "none"` otherwise; Assess says so.
- "When PRs are in scope": tracker config `prsInScope`; the fake has it true (the false branch is the prompt's only: listed untested in RESULT.md).
- "If moving to ready-for-agent without a grilling session": row 18; other targets skip (`NeedBrief:skip`).

### Ends

| End | Required of it | Routes in |
|---|---|---|
| `applied` | the tracker holds the planned labels (one category, one state), the comment if drafted (starting with the disclaimer), closed for wontfix, out-of-scope file for a rejected enhancement | Post |
| `notApplied` | `posted` says what the tracker already holds | Post |
| `shown` | `queue.md` written; nothing changed in the tracker | Pick (decline) |
| `cancelled` | nothing changed in the tracker; `status` names the form | AskConflict, Direction, Reconfirm, FlagMove, FlagOverride, ConfirmPlan (decline / reject) |
| `unconfigured` | nothing done; the user was told to run `/setup-matt-pocock-skills` | AskLabels (decline) |
| `checkFailed` | no comment posted (Draft's check runs before Post) | Draft (third failed check) |
| `failed`, `timedOut` | engine: an agent crashed / hung | every agent state |

### Loops

- Pick: a number not in the queue → `notListed` → Pick (asked until given; unbounded, a person drives it).
- FlagMove reject → Direction (person-driven, unbounded).
- Draft check → Draft (no person: bounded, three tries, `checkFailed`).
- Grill: rounds of questions inside one agent turn (`ask`), the agent decides when done.

### People

- maintainer: Interpret's `request` (start), AskLabels, Pick, AskConflict, Direction, Reconfirm, FlagMove, FlagOverride, AskBrief, ConfirmPlan, Grill's `ask` questions.
- reporter: `out of run`: needs-info ends `applied` (state needs-info); the reply starts a new run (resume).

## Cast

Roles: `maintainer` (person), `triager` (the agent), `tracker` (service, played by `fixtures/bin/tracker`), `reporter` (out of run).

| State | Participants | Events and initiators |
|---|---|---|
| Interpret, ListQueue, Fetch, Assess, Verify, Draft, Post | triager (+ tracker for ListQueue, Fetch, Post) | their events: triager (via trigger); `failed`, `timedOut`: engine |
| Grill | triager, maintainer | `grilled`: triager |
| AskLabels, Pick, AskConflict, Direction, Reconfirm, FlagMove, FlagOverride, AskBrief, ConfirmPlan | maintainer | maintainer |
| LabelMap, Mode, Conflict, ByMode, NeedVerify, MoveUsual, OverrideUsual, NeedGrill, NeedBrief, NeedDraft | (code) | engine (decision) |

## Outside resources

- issue tracker → parameter `tracker` (folder with `config.json`), CLI `tracker` on PATH; fake `fixtures/tracker` + `fixtures/bin/tracker`.
- the codebase (with `GLOSSARY.md`, ADRs, `.out-of-scope/`) → parameter `repo`; fake git repo built by `fixtures/setup.sh`.
- AGENT-BRIEF.md, OUT-OF-SCOPE.md → `briefGuide`, `outOfScopeGuide`; fakes in `fixtures/docs/`.
- label mapping → `labelMap`.
- skills "grilling", "domain-modeling" → named in Grill's prompt (`Skill`), with a fallback.

## Goals

Root outcome (process.fsm.json): "When an item was worked, it carries the category and state roles the maintainer chose and, when one was drafted, a comment starting with the AI-triage disclaimer, closed when wontfix; when the queue was asked for, queue.md lists it; when the run stopped early (a decline, a failed check, a failed agent), the tracker holds what posted says, nothing when posted is absent." Checked against every transition into "": `applied` (Post), `notApplied` (posted says what it holds), `shown` (queue.md), `cancelled`/`unconfigured`/`checkFailed`/`failed`/`timedOut` (no Post ran: posted absent, tracker unchanged).

- the request is read → Interpret (triager)
- the label strings are known → LabelMap / AskLabels (maintainer)
- the queue is listed (attention) → ListQueue (triager); the item to work → Pick (maintainer)
- the item and its prior notes are read → Fetch (triager)
- conflicting state roles are resolved → AskConflict (maintainer)
- recommendation with codebase findings → Assess (triager)
- the maintainer's direction → Direction / Reconfirm (maintainer), override → Interpret's `target` + ConfirmPlan (maintainer)
- the claim is verified → Verify (triager)
- unusual moves are confirmed → FlagMove / FlagOverride (maintainer)
- the request is grilled into shape, glossary/ADRs updated → Grill (triager with maintainer)
- the brief / notes / wontfix comment is drafted with the disclaimer → Draft (triager)
- rejected enhancements are recorded in `.out-of-scope/` → Draft (text) + Post (file in repo) (triager)
- the labels are set, the comment posted, the issue closed → Post (triager)
