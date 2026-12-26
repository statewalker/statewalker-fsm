# MAPPING: triage skill → `Triage`

Source: `evals/scenarios/s3-triage-skill/source.md` (an agent skill, `/triage`). One process `Triage` (no children: one item is triaged per run), composites `Survey`, `Assess`, `Override`, `Apply`.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `Configured` | a decision from data on the start parameter `labels` (no default): `configured` / `unconfigured` |
| "The maintainer invokes `/triage` and describes what they want in natural language. Interpret the request and act." | `Interpret` | agent work (classify the request `request` into a mode, an item, a target state) |
| "Show me anything that needs my attention" / "What's ready for agents to pick up?" | `Survey` (`Query`, `Any`, `Pick`, `Shown`) | a mode (`attention`, `ready`) |
| "Query the issue tracker and present three buckets, oldest first: Unlabeled; needs-triage; needs-info with reporter activity since the last triage notes" | `Survey/Query` | agent work on the tracker, writes `buckets.md` |
| "When PRs are in scope, include external PRs in these buckets and tag each line `[PR]` or `[issue]`. Discovery surfaces only external PRs" | `Survey/Query` checklist (`prsInScope`, `collaborators`) | agent work; checked: tags present when PRs are in scope |
| "Show counts and a one-line summary per item." | `Survey/Query` checklist | checked: each bucket heading carries `(n)` |
| "Let the maintainer pick." | `Survey/Pick` | a person's step, re-asked until the item is one listed (`unlisted`) |
| (engine) nothing listed to pick | `Survey/Any` | decision: `some` / `empty` |
| (engine) one exit for "shown, nothing picked" | `Survey/Shown` | pass-through, `shown` |
| "Let's look at #42" (issue or PR) / "Triage a specific issue or PR" | `Assess` | a mode (`triage`), also entered from `Pick` (`picked`) |
| "Resolve a bare `#42` to an issue or PR per the tracker config." | `Assess/Gather`, `Override/ReadItem` | the agent asks the tracker (`gh issue view`, else `gh pr view`); `kind` |
| "1. Gather context. Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too). Parse any prior triage notes … Explore the codebase using the project's domain glossary, respecting ADRs …" | `Assess/Gather` | agent work, writes `context.md` |
| "(a) redundancy: search for an existing implementation … and report where you looked" | `Assess/Gather` checklist: `## Redundancy check` naming where it looked, `implementedAt` | checked |
| "(b) prior rejection: read `.out-of-scope/*.md` and surface any that resembles this request" | `Assess/Gather` checklist: `## Prior rejections`, `priorRejection` | checked |
| "If state roles conflict, flag it and ask the maintainer before doing anything else." | `Assess/Roles` → `Assess/Conflict` | decision (`single`, `conflict`), then a person's choice (`resolved`) |
| "2. Recommend. Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary … (including whether it's already implemented)." | `Assess/Recommend` | agent work, writes `recommendation.md` |
| "Wait for direction." | `Assess/Direction` | a person's step showing `recommendation.md`; `directed`, `unusable` (wontfix without a reason) |
| "3. Verify the claim. … For a bug, reproduce it … For a PR, confirm the diff does what it claims … Report what happened: confirmed (with code path), failed, or insufficient detail" | `Assess/Verify` | agent work, writes `verification.md`, `verdict`, `codePath` |
| "4. Grill (if needed). … call the Skill tool twice, for "grilling" and "domain-modeling", and grill it into shape a round of questions at a time, … updating `GLOSSARY.md`/ADRs inline" | `Assess/GrillGate` → `Assess/Grill` | decision (`grill`, `skip`) on `needsGrilling` (from `Recommend`) and the target; agent work with `ask` and `Skill`, writes `grilling.md`, `GLOSSARY.md` |
| (engine) one exit for an assessed item | `Assess/Assessed` | pass-through, `assessed` |
| "5. Apply the outcome" | `Apply` (`CommentGate`, `Draft`, `Record`, `Post`) and the root's `Outcome` | shared by `Assess` and `Override` (shapes.md, a step two composites share) |
| "`ready-for-agent`: post an agent brief comment (AGENT-BRIEF.md)" | `Apply/Draft` (brief headings of the `briefGuide` fake), `Apply/Post` | agent work, checked; agent effect |
| "`ready-for-human`: same structure as an agent brief, but note why it can't be delegated" | `Apply/Draft` checklist: `## Why a human` | checked |
| "`needs-info`: post triage notes (template below)" + the Needs-info template | `Apply/Draft` checklist: `## Triage Notes`, both bold lines, a bullet under each | checked |
| "Capture everything resolved during grilling under "established so far"" | `Draft`'s prompt (reads `grilling.md`) | prompt only (soft: no trigger can judge "everything") |
| "Questions must be specific and actionable, not "please provide more info"." | `Apply/Draft` check refuses that phrase | checked |
| "For `wontfix`, close the issue, with the comment depending on why" | `Apply/Post` closes; `Apply/Draft` per `wontfixReason` | agent effect |
| "Already implemented: … Point to where it lives; do **not** write to `.out-of-scope/`" | `Apply/Draft` check: the comment names `implementedAt`, no `outOfScopeEntry` | checked; path `implemented` `vars` (`outOfScopeFile` empty) |
| "Rejected (bug): give a polite explanation, then close." | `Apply/Draft` (no entry) | path `rejected-bug` |
| "Rejected (enhancement): write to `.out-of-scope/`, link to it from a comment, then close (OUT-OF-SCOPE.md)" | `Apply/Draft` returns `outOfScopeEntry`, `Apply/Record` writes `.out-of-scope/<slug>.md`, the comment links it | agent work + code (a computed path is a handler's) |
| "`needs-triage`: apply the role. Optional comment if there's partial progress." | `Apply/Draft` may write no comment (`commented` false) | agent work; path `needs-triage` |
| "Every comment or issue posted to the issue tracker during triage must start with this disclaimer" | `Apply/Draft` check (first line exactly the disclaimer); real path checks the fake's log | checked before the effect |
| "Every triaged issue should carry exactly one category role and one state role." | `Apply/Post` check: the record holds exactly one mapped category label and one mapped state label | checked |
| "These are canonical role names. The actual label strings used in the issue tracker may differ." | start parameter `labels` (canonical → label); `Post`'s prompt maps | parameter |
| "Quick state override. If the maintainer says "move #42 to ready-for-agent", trust them and apply the role directly." | `Override` (`ReadItem`, `UnusualOverride`, `FlagOverride`, `BriefGate`, `AskBrief`, `Confirm`) | a mode (`override`) |
| "Confirm what you're about to do (role changes, comment, close), then act." | `Override/Confirm` | a person's step showing the plan; `confirmed`, `decline` |
| "Skip grilling." | `Override` has no grill | (structure) |
| "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief." | `Override/BriefGate` → `Override/AskBrief` | decision (`toAgent`, `other`), a person's yes/no (`wanted`, `notWanted`) |
| "flag transitions that look unusual and ask before proceeding" | `Assess/UnusualDirection` → `Assess/FlagDirection`; `Override/UnusualOverride` → `Override/FlagOverride` | decision (`usual`, `unusual`), an approval (`confirmed`, `sendBack`, `decline`) |
| (engine) the end per state the item is left in | `Outcome` | decision from data |

## Moved or left out

| sentence | where / why |
| --- | --- |
| "If this repo treats external pull requests as a request surface (see the issue-tracker config)" | start parameter `prsInScope` (default `false`); the tracker config is the start parameters `labels`, `prsInScope`, `collaborators` |
| "the tracker config defines who counts as external" | start parameter `collaborators` (comma list of logins), read by `Query` |
| "This filter is discovery-only; an explicitly named PR is always triaged regardless of author." | `Gather` filters nothing by author; with `prsInScope` false a named PR ends `notTriageWork` (assumed: PRs are then no request surface), path `pr-out-of-scope` |
| "a PR is an issue with attached code, using the same roles, same states, and same machine" | the same chart; `kind` changes `Verify`'s and `Draft`'s prompts only |
| "For a PR, … `ready-for-agent` means a brief is attached and an agent should take the next step on the diff; `ready-for-human` means it's ready for a human to merge." | `Draft`'s prompt (wording of the brief for a PR) |
| "`needs-info` returns to `needs-triage` once the reporter replies." | a reply from someone outside the run that starts the work anew: the run ends on `needsInfo` (waits.md); the next `/triage` of the item reads the reply (`reporterReplied`), treating the item as `needs-triage` |
| "Resuming a previous session: … read them, check whether the reporter has answered any outstanding questions, and present an updated picture before continuing. Don't re-ask resolved questions." | `Gather` (`## Prior triage notes` in `context.md`, `priorNotes`, `reporterReplied`), shown through `recommendation.md` in `Direction`; `Draft`'s and `Grill`'s prompts: do not re-ask; path `needs-info-resume` |
| "Explore the codebase … respecting ADRs in the area." | `Gather`'s prompt |
| "A confirmed verification makes a much stronger agent brief." | `Draft`'s prompt reads `verification.md` |
| "insufficient detail (a strong `needs-info` signal)" | `Verify` runs after `Direction` (the source's order); the verdict feeds `Draft` and the decision stands (people.md, a report after the decision; listed in `RESULT.md`) |
| "updating GLOSSARY.md/ADRs inline" | `Grill` writes `GLOSSARY.md` (an output at the project's relative path); ADR changes go into `grilling.md` `## ADR notes` (narrowing: ADRs have computed paths, `RESULT.md`) |
| "Reference docs: AGENT-BRIEF.md, OUT-OF-SCOPE.md" | linked documents we lack: start parameters `briefGuide`, `outOfScopeGuide` with short fakes in `fixtures/docs/` |
| "`disable-model-invocation: true`" | out of scope: the skill runtime's own setting |
| "Interpret the request and act." with the four examples | `Interpret`; a request matching no mode ends `unmatched` (assumed, shapes.md) |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| labels mapping missing | `Configured` `unconfigured` end, `todo` naming `/setup-matt-pocock-skills`; path `unconfigured` `vars` |
| request matches no mode | `Interpret` `unmatched` end; path `unmatched` |
| nothing listed | `Any` `empty` → `Shown`; untested by a path (every fake bucket has items; listed in `RESULT.md`) |
| the maintainer picks nothing | `Pick` `decline` → `Shown` → `shown` end; path `attention` |
| a picked item not in the list | `Pick` `unlisted` back to `Pick` (loop, asked until given; unbounded: the maintainer may decline); path `ready-list` `visits` |
| a named PR while PRs are no request surface | `Gather` `notTriageWork` end; path `pr-out-of-scope` |
| conflicting state roles | `Roles` `conflict` → `Conflict` `resolved`; path `conflict` `route` |
| the maintainer declines `Conflict`, `Direction`, `FlagDirection`, `FlagOverride`, `Confirm` | `decline` end (the source names no non-success end; it does nothing outside), `status` `declined`; path `conflict` (Direction), `override-cancel` (FlagOverride reject); the others share it |
| wontfix without a reason, or "already implemented" with no implementation found | `Direction` `unusable` back to `Direction` with a note (loop, asked until given); untested by a path (listed) |
| an unusual transition | `FlagDirection` `confirmed` back to `UnusualDirection` (`usual`), `sendBack` to `Direction` with the comment as reason (loop); path `unusual-flag` `visits`; `FlagOverride` `confirmed` back to `UnusualOverride`, reject `decline` → `decline` end (no choice form in an override); paths `override-brief`, `override-cancel` |
| the maintainer does not want a brief | `AskBrief` `notWanted` → `Confirm`, no comment (decline: same, `briefDeclined`) |
| an agent's check fails | `revise` back to the agent with the reason (`Interpret`, `Query`, `Gather`, `Recommend`, `Verify`, `Grill`, `ReadItem`, `Draft`), `checkFailed` on the third (one helper: one bound path `draft-bound` `visits`) |
| `Post`'s record fails its check | `recheck` back to `Post` once (re-read, never act again), then `checkFailed` with `facts.posted`; paths `post-stale` (`visits` 2, then `posted`), `post-dropped` (`checkFailed`) |
| an item the tracker does not have | `Gather` `failed` end; path `gather-missing` |
| any other agent failing | `failed` end (listed untested in `RESULT.md`) |
| ends | `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `alreadyImplemented`, `rejected` (from `Outcome`); `shown`, `unconfigured`, `unmatched`, `notTriageWork`, `decline`, `checkFailed`, `failed` |

## Two sentences, one case

| sentences | order chosen |
| --- | --- |
| "trust them and apply the role directly" vs "The maintainer can override at any time; flag transitions that look unusual and ask before proceeding" | the flag wins (it is the more specific, written about overrides): an unusual override is flagged before `Confirm`; path `override-brief` `route` (`UnusualOverride:unusual`, `FlagOverride:confirmed`) |
| "an unlabeled issue normally goes to `needs-triage` first" vs triage moving it to any state | in a triage session the evaluation is the `needs-triage` step: unlabeled is read as `needs-triage`; in an override, unlabeled to anything but `needs-triage` is unusual (path `override-brief`) |

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the issue tracker | `tracker` (`acme/shop`; `acme/stale`, `acme/drop` variants) | `fixtures/bin/gh` → `fixtures/.server/gh.mjs`, state written by `fixtures/setup.sh` from `processes/Triage/scripted/tracker.json`, log `fixtures/.server/log.jsonl` |
| the codebase (glossary, ADRs, `.out-of-scope/`) | `repo` (`$FIXTURES/repos/shop`) | `fixtures/repos/shop/` (read only) |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md | `briefGuide`, `outOfScopeGuide` | `fixtures/docs/` |
| tracker actions (labels, comments, close) | `Apply/Post`, an agent with `Bash` running `gh … -R <tracker>` | the fake records each call |
| `.out-of-scope/` and `GLOSSARY.md` writes | outputs of `Record` and `Grill` at the project's relative paths | - |

## Cast

| role | states | sends |
| --- | --- | --- |
| maintainer | `Pick`, `Conflict`, `Direction`, `FlagDirection`, `FlagOverride`, `AskBrief`, `Confirm`; answers `Grill`'s questions | `picked`, `unlisted`, `decline`, `resolved`, `directed`, `unusable`, `confirmed`, `sendBack`, `wanted`, `notWanted` |
| triager (the skill's one agent) | `Interpret`, `Query`, `Gather`, `Recommend`, `Verify`, `Grill`, `ReadItem`, `Draft`, `Post` | `attention`, `ready`, `triage`, `override`, `unmatched`, `listed`, `gathered`, `notTriageWork`, `recommended`, `verified`, `grilled`, `read`, `drafted`, `posted`, `failed` (engine) |
| reporter (out of run) | the item's author; their reply starts the next run (`needsInfo` end) | - |
| (check) | the agent states' triggers | `revise`, `checkFailed`, `recheck` |
| (decision) | `Configured`, `Any`, `Roles`, `UnusualDirection`, `UnusualOverride`, `GrillGate`, `BriefGate`, `CommentGate`, `Outcome` | `configured`, `unconfigured`, `some`, `empty`, `single`, `conflict`, `usual`, `unusual`, `grill`, `skip`, `toAgent`, `other`, `comment`, `noComment`, `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `alreadyImplemented`, `rejected` |
| (handler, pass-through) | `Record`, `Shown`, `Assessed` | `recorded`, `shown`, `assessed` |

## Goals

- `Triage`'s outcome "the item carries exactly one category and one state label in the tracker, with the comment its state needs": `Apply/Post` (labels, comment, close), `Apply/Draft` (the comment), `Outcome` (the end per state); "or the attention list was shown": `Survey/Query`; each other end: the row above leading to it.
- `Survey`'s outcome "buckets.md lists the buckets with counts; or an item was picked": `Query`, `Any`, `Pick`, `Shown`.
- `Assess`'s outcome "category, target (and wontfixReason) chosen by the maintainer, context, recommendation and verification written, grilled when needed": `Gather`, `Roles`/`Conflict`, `Recommend`, `Direction`, `UnusualDirection`/`FlagDirection`, `Verify`, `GrillGate`/`Grill`, `Assessed`.
- `Override`'s outcome "the maintainer confirmed the target and category": `ReadItem`, `UnusualOverride`/`FlagOverride`, `BriefGate`/`AskBrief`, `Confirm`.
- `Apply`'s outcome "the tracker holds the labels, the comment and the close": `CommentGate`, `Draft`, `Record` (the `.out-of-scope/` entry), `Post`.
- Actions the source assigns: "post an agent brief comment" → `Post` (triager); "close the issue" → `Post` (triager); "write to `.out-of-scope/`" → `Draft` + `Record` (triager); "apply the role" → `Post` (triager); "updating GLOSSARY.md" → `Grill` (triager); "tell the user to run /setup" → `Configured` (`todo`).
