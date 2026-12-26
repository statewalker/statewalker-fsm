# MAPPING: the `triage` skill → `Triage`

Source: `evals/scenarios/s3-triage-skill/source.md` (an agent skill). One process, `processes/Triage/`, with two composites (`Assess`, `Override`). The skill's opening words are the start parameter `request`; the tracker config, the codebase and the two linked documents are start parameters `config`, `repo`, `docs`.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `Config`, `Configure` | a decision from data (`config` given or not), then a person's step whose message is the notice; asked until a non-blank path is given |
| "The maintainer invokes `/triage` and describes what they want in natural language. Interpret the request and act." | `Interpret` | agent work (the router): `mode` attention / ready / specific / override / unclear, the item `target` |
| "Resolve a bare `#42` to an issue or PR per the tracker config." | `Interpret` (target), `Gather` (kind) | agent work |
| "Show what needs attention": "Query the issue tracker and present three buckets, oldest first: Unlabeled; `needs-triage`; `needs-info` with reporter activity since the last triage notes" | `List` | agent work, writes `list.md` (mode attention) |
| "When PRs are in scope, include external PRs in these buckets and tag each line `[PR]` or `[issue]`. Discovery surfaces only external PRs" | `List` (prompt, `prsInScope`) | agent work; the check requires the tags when `prsInScope` |
| "Show counts and a one-line summary per item." | `List` (check: a count per bucket, one line per item) | agent work |
| "Let the maintainer pick." | `Pick` | a person's step, re-asked until the item is on the list; the pick goes into `Assess` |
| "What's ready for agents to pick up?" (an invocation example with no section of its own) | `List` (mode ready, `## ready-for-agent`) | agent work, ends `listedReady` |
| "Triage a specific issue or PR" (the five steps) | `Assess` | composite |
| 1 "Gather context. Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too). Parse any prior triage notes … Explore the codebase using the project's domain glossary, respecting ADRs" | `Gather` | agent work, writes `context.md` |
| 1(a) "redundancy: search for an existing implementation … and report where you looked. If found, it's an already-implemented `wontfix` (step 5)" | `Gather` (`## Redundancy` with `Searched:`, `implemented`, `implementedAt`) | agent work |
| 1(b) "prior rejection: read `.out-of-scope/*.md` and surface any that resembles this request" | `Gather` (`## Prior rejections`) | agent work |
| "Every triaged issue should carry exactly one category role and one state role. If state roles conflict, flag it and ask the maintainer before doing anything else." | `Conflict`, `Resolve` | a decision from data (`stateRoles` count), then a person's choice; placed right after reading (the labels are known only then) and before any recommendation is shown |
| 2 "Recommend. Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary … (including whether it's already implemented)." | `Recommend` | agent work, writes `recommendation.md` |
| 2 "Wait for direction." | `Direction` | a person's step showing `recommendation.md`: category, state, and whether to grill (pre-filled from the recommendation) |
| "flag transitions that look unusual and ask before proceeding" (rule at any time) | `Unusual` + `ConfirmUnusual` (after `Direction`); `OverrideUnusual` + `OverrideConfirm` (after `Interpret` in override) | a decision, then an approval on that branch only |
| 3 "Verify the claim. … For a bug, reproduce it … For a PR, confirm the diff does what it claims … Report what happened: confirmed (with code path), failed, or insufficient detail" | `Verify` | agent work, writes `verification.md`, `verdict` |
| 4 "Grill (if needed). If the request needs fleshing out, call the Skill tool twice, for "grilling" and "domain-modeling", and grill it into shape a round of questions at a time, sharpening domain terms and updating `GLOSSARY.md`/ADRs inline" | `Fleshing`, `Grill` | a decision on the direction's `grill`; agent work with `Skill` and `ask` (the maintainer answers each round) |
| (engine) one exit of `Assess` into the shared step | `Settled` | pass-through `apply` |
| 5 "Apply the outcome" (brief, human brief, notes, wontfix variants, needs-triage) | `Draft` | agent work, shared by `Assess` and `Override`: writes `comment.md`, `out-of-scope.md`, `plan` |
| 5 the posting, labelling, closing, writing to `.out-of-scope/` | `Post` | agent work changing the tracker and the repository; returns the record `posted` |
| "Quick state override": "trust them and apply the role directly" | `Override` | composite (no grilling: "Skip grilling") |
| "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief." | `BriefCheck`, `WantBrief` | a decision from data, then a person's yes/no |
| (engine) one exit of `Override` into the shared step | `OverrideSettled` | pass-through `apply` |
| "Confirm what you're about to do (role changes, comment, close), then act." | `Plan`, `ConfirmPlan` | a decision on `mode` (override only), then an approval showing `comment.md` and the plan |

## Moved, left out, contents

| sentence | where / why |
| --- | --- |
| "Every comment or issue posted … must start with this disclaimer" | `Draft` check (first line of `comment.md`), before `Post` posts it: check before the effect |
| "a PR is an issue with attached code, using the same roles, same states, and same machine" | one chart for both; `kind` from `Gather`; the PR deltas are in the prompts of `Gather` (diff), `Verify` (check out, run tests), `Draft` (state meanings) |
| "For a PR, the same states read against the attached code: `ready-for-agent` … `ready-for-human` means it's ready for a human to merge" | `Draft` prompt |
| "These are canonical role names. The actual label strings … may differ" | the chart and variables use canonical names; `Interpret`, `List`, `Gather`, `Post` map through `config` |
| "State transitions: an unlabeled issue normally goes to `needs-triage` first; from there it moves to …" | the reading of "unusual" in `Unusual` / `OverrideUnusual` (RESULT.md) |
| "`needs-info` returns to `needs-triage` once the reporter replies" | out of scope as a wait: the reply starts the work anew (bucket 3 of `List`, then `Gather` reads it as "Resuming"); the run ends `applied` with `needs-info` (waits.md: an end the run stops at) |
| "The maintainer can override at any time" | the mode `override` (`Override`) plus the `Direction` form inside `Assess` |
| "This filter is discovery-only; an explicitly named PR is always triaged regardless of author" | `List` prompt (filter) vs `Interpret`/`Gather` prompts (no filter) |
| "Parse any prior triage notes so you don't re-ask resolved questions" | `Gather` (`priorNotes`, `## Prior triage notes`), `Draft` prompt |
| "Resuming a previous session: If prior triage notes exist … check whether the reporter has answered … present an updated picture before continuing. Don't re-ask resolved questions." | `Gather` (`reporterAnswered`), `Recommend` (`## Since last triage`, checked when `priorNotes`) |
| "A confirmed verification makes a much stronger agent brief." | `Draft` prompt (reads `verification.md`) |
| "insufficient detail (a strong `needs-info` signal)" | `Verify` verdict `insufficient`; the direction stands (the source has nobody decide after verification), `Draft` prompt notes it |
| "Capture everything resolved during grilling under "established so far"" | `Draft` prompt (reads `grilling.md`) |
| "Questions must be specific and actionable, not "please provide more info"." | `Draft` prompt (soft); the check refuses the literal "please provide more info" |
| Needs-info template (`## Triage Notes`, "What we've established so far", "What we still need from you (@reporter)") | `Draft` check, the three parts and a bullet under each |
| `wontfix` "Already implemented: … Point to where it lives; do not write to `.out-of-scope/`" | `Draft` check: `comment.md` names `implementedAt`, no `out-of-scope.md`; `closeReason` `already-implemented` |
| `wontfix` "Rejected (bug): give a polite explanation, then close." | `Draft` (`closeReason` `rejected-bug`), `Post` closes |
| `wontfix` "Rejected (enhancement): write to `.out-of-scope/`, link to it from a comment, then close" | `Draft` (`out-of-scope.md`, `outOfScopeSlug`, comment links `.out-of-scope/<slug>.md`), `Post` writes it into `<repo>/.out-of-scope/` and closes |
| "`needs-triage`: apply the role. Optional comment if there's partial progress." | `Draft` (comment optional), `Post` |
| `ready-for-human`: "note why it can't be delegated" | `Draft` check `## Why a human` |
| "Skip grilling." (override) | `Override` has no `Grill` |
| "disable-model-invocation: true", the reference-doc links | out of scope (skill runtime metadata); `AGENT-BRIEF.md`, `OUT-OF-SCOPE.md` are the start parameter `docs` (a folder, faked in `fixtures/docs/skill/`) |
| "(see the issue-tracker config)", "the tracker config defines who counts as external" | the start parameter `config` (a fake: `fixtures/docs/tracker-config.md`, `fixtures/docs/issues-only/tracker-config.md`) |

## Done when, otherwise

| row | route |
| --- | --- |
| `config` not given | `Config` `missing` → `Configure`; `given` → `Interpret` |
| a config path of spaces | `Configure` `unusable` back to `Configure` (loop, unbounded: the maintainer may decline) |
| the maintainer declines to give the config | `Configure` `unconfigured` end |
| the request matches no mode | `Interpret` `unclear` end (assumed end: the source has none) |
| `Interpret`'s output breaks its check | `revise` back, `checkFailed` on the third (loop, bounded) |
| `List`'s list breaks its check (a bucket, a count, a tag, the order) | `revise`, `checkFailed` on the third (loop, bounded) |
| a pick not on the list | `Pick` `unlisted` back to `Pick` (loop, unbounded) |
| the maintainer declines to pick | `Pick` `shown` end (the list was the work) |
| `Gather`'s `context.md` lacks a part | `revise`, `checkFailed` on the third (loop, bounded) |
| the item cannot be read | `Gather` `failed` (the agent writes nothing) |
| more than one state role | `Conflict` `conflicting` → `Resolve`; `single` → `Recommend` |
| `Recommend`, `Verify`, `Grill`, `Draft` break their checks | `revise`, `checkFailed` on the third (loops, bounded) |
| the direction looks unusual | `Unusual` `unusual` → `ConfirmUnusual`; approve `confirmed` back to `Unusual`; reject `rejected` back to `Direction` (loop, the maintainer may decline) |
| the override looks unusual | `OverrideUnusual` `unusual` → `OverrideConfirm`; approve `confirmed` back; reject or decline `cancelled` end (no choice form; one event, the fact they share) |
| grill or not | `Fleshing` `grill` → `Grill`; `skip` → `Settled` |
| override to `ready-for-agent` | `BriefCheck` `askBrief` → `WantBrief` (`briefWanted` / `briefSkipped`); `noBrief` → `OverrideSettled` |
| who confirms the plan | `Plan` `confirm` (override) → `ConfirmPlan`; `direct` (specific) → `Post` |
| the maintainer declines `Resolve`, `Direction`, `ConfirmUnusual`, `OverrideConfirm`, `ConfirmPlan`, or rejects `ConfirmPlan` | `cancelled` end (nothing posted) |
| `WantBrief` declined | `briefSkipped`: on without a brief (the work can do without) |
| `Post`'s record breaks its check | `recheck` back to `Post` once (re-read the tracker, fix the record only), then `checkFailed` with `facts.posted` |
| an agent fails | `failed` end (every agent state; in `Assess` routed out) |

## Ends

| end | required on every route in |
| --- | --- |
| `applied` | `Post` changed the tracker: exactly one state role (the direction's), one category role in specific mode, the comment posted when drafted (with the disclaimer), closed iff `wontfix`, `.out-of-scope/<slug>.md` written iff rejected enhancement; `posted` records it |
| `shown` | `list.md` holds the three buckets; nothing changed in the tracker |
| `listedReady` | `list.md` holds the `ready-for-agent` list; nothing changed |
| `unclear` | nothing changed |
| `unconfigured` | nothing changed; the maintainer saw the notice |
| `cancelled` | nothing posted |
| `checkFailed` | from `Post`: `facts.posted` names what the tracker holds; else nothing posted |
| `failed` | nothing posted |

## Loops

- `Configure` `unusable` (asked until given), `Pick` `unlisted` (asked until on the list), `ConfirmUnusual` `rejected` → `Direction` → `Unusual` (person driven), `OverrideConfirm` and `ConfirmUnusual` `confirmed` → the gate's second visit.
- `revise` loops of `Interpret`, `List`, `Gather`, `Recommend`, `Verify`, `Grill`, `Draft` (bounded: three tries), `Post` `recheck` (bounded: two tries).

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the issue tracker (issues, PRs, labels, comments, close) | `config` names it and its CLI `tracker -R acme/widgets` | `fixtures/bin/tracker` → `fixtures/.server/tracker.mjs`, data from `processes/Triage/scripted/tracker.json`, calls in `fixtures/.server/log.jsonl` |
| the codebase (glossary, ADRs, `.out-of-scope/`, tests) | `repo` | `fixtures/repos/widgets/` |
| `AGENT-BRIEF.md`, `OUT-OF-SCOPE.md` | `docs` | `fixtures/docs/skill/` |
| the tracker config | `config` | `fixtures/docs/tracker-config.md`, `fixtures/docs/issues-only/tracker-config.md` |
| the "grilling" and "domain-modeling" skills | none (named in `Grill`'s prompt, `Skill` in tools; without them it grills by itself) | none |

## Cast

| role | states | sends |
| --- | --- | --- |
| maintainer | `Configure`, `Pick`, `Resolve`, `Direction`, `ConfirmUnusual`, `OverrideConfirm`, `WantBrief`, `ConfirmPlan`, `Grill` (answers its questions) | `configured`, `unusable`, `unconfigured`, `picked`, `unlisted`, `shown`, `resolved`, `directed`, `confirmed`, `rejected` (ConfirmUnusual), `cancelled`, `briefWanted`, `briefSkipped`, `approved` |
| triager (the agent) | `Interpret`, `List`, `Gather`, `Recommend`, `Verify`, `Grill`, `Draft`, `Post` | `attention`, `ready`, `specific`, `override`, `unclear`, `listed`, `listedReady`, `gathered`, `recommended`, `verified`, `grilled`, `drafted`, `applied` (each once its output passed the check), `revise`, `recheck`, `checkFailed` (the checks), `failed` (engine) |
| reporter | out of run (a needs-info item waits for them: the run ends `applied`) | none |
| (decision, check) | `Config`, `Conflict`, `Unusual`, `OverrideUnusual`, `Fleshing`, `BriefCheck`, `Plan`, `Settled`, `OverrideSettled` | `given`, `missing`, `single`, `conflicting`, `usual`, `unusual`, `grill`, `skip`, `askBrief`, `noBrief`, `confirm`, `direct`, `apply` |

## Goals

- Root `Triage` outcome "the item carries the maintainer's state role and one category role, with the comment the state needs": `Assess` or `Override` (the roles), `Draft` (the comment, checked), `Post` (the effect, `posted`).
- "or the list is shown": `List` (`list.md`), `Pick` declined (`shown`); "or the ready list": `List` (`listedReady`).
- "or the request was unclear / the config missing / the maintainer cancelled / a check or agent failed": `Interpret` (`unclear`), `Configure` (`unconfigured`), each form's decline (`cancelled`), the checks (`checkFailed`), the engine (`failed`).
- `Assess` outcome "category and state chosen by the maintainer, unusual moves confirmed, claim verified, grilled when asked": `Gather`, `Conflict`/`Resolve`, `Recommend`, `Direction`, `Unusual`/`ConfirmUnusual`, `Verify`, `Fleshing`/`Grill`, `Settled`.
- `Override` outcome "the maintainer's state, unusual moves confirmed, brief wanted or not": `OverrideUnusual`/`OverrideConfirm`, `BriefCheck`/`WantBrief`, `OverrideSettled`.
- Actions the source assigns: "post an agent brief comment" → `Draft` drafts, `Post` posts (triager); "close the issue" → `Post` (triager); "write to `.out-of-scope/`" → `Draft` drafts, `Post` writes (triager); "updating `GLOSSARY.md`/ADRs inline" → `Grill` (triager, outputs `GLOSSARY.md`, `docs/adr/*.md`); "Confirm what you're about to do" → `ConfirmPlan` (maintainer).
