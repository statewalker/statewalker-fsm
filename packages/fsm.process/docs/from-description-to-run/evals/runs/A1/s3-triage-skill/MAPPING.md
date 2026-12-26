# MAPPING: triage skill → process `Triage`

Source: `evals/scenarios/s3-triage-skill/source.md` (an agent skill, `/triage`).

## Stages

| source | state | kind |
| --- | --- | --- |
| "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`" | `Triage/Setup` | a decision (every canonical role has a label: `configured`, else `unconfigured`), with a composed `notice.md` carrying the instruction |
| "The maintainer … describes what they want in natural language. Interpret the request and act" | `Triage/Interpret` | agent work (classification): `show`, `specific`, `move`, `unmatched` |
| "Query the issue tracker and present three buckets, oldest first"; "What's ready for agents to pick up?" | `Show/Discover` | agent work: reads the tracker, returns the items |
| "Show counts and a one-line summary per item"; "tag each line `[PR]` or `[issue]`" | `Show/Present` | a composed file, `overview.md` (`listed`, `shown` when empty) |
| "Let the maintainer pick" | `Show/Pick` | a person's choice (`picked`, `shown`) |
| "Resolve a bare `#42` to an issue or PR per the tracker config"; reading its roles | `Triage/Inspect` | agent work (`inspected`, `unmatched`) |
| "If state roles conflict, flag it and ask the maintainer before doing anything else" | `Triage/CheckRoles`, `Triage/ResolveConflict` | a decision (`conflict`, `evaluate`, `override`), then a person's answer (`settledRole`) |
| "Gather context. Read the full issue or PR … Run two checks" | `Triage/Gather` | agent work, `context.md`; checklist below |
| "Recommend. Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary" | `Triage/Recommend` | agent work, `recommendation.md` |
| "Wait for direction" | `Triage/Direct` | a person's direction (`verify`, `settled`, `cancelled`); the form shows the recommendation |
| "Verify the claim. Before any grilling … Report what happened: confirmed (with code path), failed, or insufficient detail" | `Triage/Verify` | agent work, `verification.md` (`verified`) |
| "Grill (if needed)"; the outcome of the evaluation | `Triage/Settle` | a person's choice after reading the verification (`grill`, `settled`, `cancelled`) |
| "grill it into shape a round of questions at a time, sharpening domain terms and updating `GLOSSARY.md`/ADRs inline" | `Triage/Grill` | agent work, one round per visit (`asked`, `shaped`), `grilling.md` |
| the maintainer's side of a round of questions | `Triage/Answer` | a person's answers (`answered`, `stopped`) |
| "flag transitions that look unusual and ask before proceeding" | `Triage/CheckMove`, `Triage/ConfirmUnusual` | a decision (`unusual`, else on), then an approval (`confirmed`, `reconsidered`, `cancelled`) |
| "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief" | `Triage/AskBrief` | a person's choice (`briefWanted`, `briefUnwanted`), entered on `askBrief` |
| "Confirm what you're about to do (role changes, comment, close), then act" | `Triage/ConfirmMove` | a person's confirmation (`confirmedComment`, `confirmedRoles`, `cancelled`), entered on `confirm` |
| "Apply the outcome": the comment for each outcome | `Triage/Draft` | agent work, `comment.md` and, for a rejected enhancement, `out-of-scope.md` (`drafted`) |
| "Apply the outcome": post, apply the role, close | `Triage/Apply` | agent work acting on the tracker (`applied`, `partlyApplied`) |
| (engine) the end per state the item is left in, serving "Apply the outcome" | `Triage/Finish` | a decision from data |

`Show` is the root's one composite: its states share the items and `overview.md`.

## Sentences moved, narrowed, or left out

| source | where, why |
| --- | --- |
| "a PR is an issue with attached code, using the same roles, same states, and same machine" | one machine; `kind` tells a PR, the deltas are in the prompts (`Gather` reads the diff, `Verify` runs it, `Draft` writes the brief on the diff) |
| "For a PR … `ready-for-human` means it's ready for a human to merge" | `Draft`'s prompt and the forms' option text |
| "If this repo treats external pull requests as a request surface (see the issue-tracker config)" | parameters `prsInScope` and `trackerConfig` |
| "This filter is discovery-only; an explicitly named PR is always triaged regardless of author" | `Discover` filters; `Inspect`'s prompt forbids filtering |
| "Every comment … must start with this disclaimer" | `constants.disclaimer`; `Draft`'s table checks the first line of `comment.md`; `Apply` posts that file as it is |
| "Every triaged issue should carry exactly one category role and one state role" | `Apply`'s table: `rolesNow` holds exactly the chosen category and state |
| "The actual label strings … may differ. The mapping should have been provided" | parameter `labels` (an object: role → label), no default |
| "an unlabeled issue normally goes to `needs-triage` first; from there it moves to …" | `CheckMove`'s first rule. A full session is the evaluation `needs-triage` stands for, so an unlabeled item leaving a session is usual; in a quick move it is unusual unless to `needs-triage` |
| "`needs-info` returns to `needs-triage` once the reporter replies" | `reporterReplied` (`Inspect`): a needs-info item with a reply is read as needs-triage by `CheckMove`. The reply itself comes after the end `needsInfo`: a new invocation takes the item up (it shows in the third bucket) |
| "The maintainer can override at any time" | the `override` mode, and every session form offering all outcomes |
| "Capture everything resolved during grilling under 'established so far'"; "Questions must be specific and actionable" | `Draft`'s prompt and table (template headings, `openQuestions` in the comment) |
| "Resuming a previous session": read prior notes, check answers, "present an updated picture before continuing. Don't re-ask resolved questions" | `Gather` (section Prior triage notes of `context.md`), shown by `Recommend` in `Direct`'s form; `Grill`'s prompt |
| "If found, it's an already-implemented `wontfix`" | `Gather` returns `implementedAt`; `Recommend`'s table then accepts only `wontfix-implemented` |
| "prior rejection: read `.out-of-scope/*.md` and surface any that resembles" | `priorRejections`; `Recommend`'s table checks each is named in what the maintainer is shown |
| "Reference docs" AGENT-BRIEF.md, OUT-OF-SCOPE.md (not given) | parameters `briefGuide`, `outOfScopeGuide`; `Draft` works from them |
| "Skip grilling" (quick override) | the override route never reaches `Settle` |
| "disable-model-invocation: true", "The maintainer invokes `/triage`" | out of scope: the source's own runtime; the words after `/triage` are the parameter `request` |
| "ready for an AFK agent", "needs human implementation" | out of scope: what follows the ends `readyForAgent` and `readyForHuman` |

## Two sentences deciding one case differently

| sentences | order chosen |
| --- | --- |
| "trust them and apply the role directly" against "flag transitions that look unusual and ask before proceeding" (an override that is unusual) | the flag first (`ConfirmUnusual`), then the trust: no evaluation, no grilling. The flag costs one answer and the source says to ask. Case "unusual override" in `processes/cases.json` |
| "apply the role directly" against "Confirm what you're about to do" | confirm, then act: the more specific sentence (`ConfirmMove` on every override) |
| "`ready-for-agent`: post an agent brief comment" against "ask whether they want to write an agent brief" | the question is the quick override's only; a full session always posts the brief. Cases "override to ready-for-agent" and "session to ready-for-agent" |
| "Verify the claim" for each item against "it's an already-implemented `wontfix` (step 5)" | a direction to a wontfix or to needs-triage skips verification (`Direct` `settled`) |

## Required contents

| list | carried by |
| --- | --- |
| body, comments, labels, author, dates, the diff for a PR; prior notes; codebase by glossary and ADRs; redundancy with where it looked; prior rejection | `Gather`'s prompt; `context.md`'s five headings, `searched`, `implementedAt`, `priorRejections` checked by its table |
| counts, one-line summary, oldest first, tag | `Present`'s `write` |
| recommendation: category, state, reasoning, codebase summary | `Recommend`'s prompt; headings Reasoning and Codebase checked |
| verification: confirmed with code path, failed, insufficient | `verdict`, `codePath`, checked by `Verify`'s table |
| comment per outcome: brief; brief with why not delegated; triage notes template; where it lives; explanation; link to the knowledge base | `Draft`'s prompt; `because`, `openQuestions`, `kbPath` checked in `comment.md` by its table |
| role changes, comment, close | `ConfirmMove`'s message |

## Done when, otherwise

| fact | rule or route |
| --- | --- |
| label mapping missing | `Setup` `unconfigured`, end |
| request fits no mode, item not in the tracker | `unmatched`, end |
| "`needs-info` with reporter activity since the last triage notes" | `Discover`'s table: `replyAt` later than `notesAt` for each needs-info item listed |
| nothing to show; the maintainer picks nothing | `shown`, end |
| a malformed agent output | `revise` to the same state, three calls in all, then the end `checkFailed` |
| an agent that cannot work (tracker unreachable) | `failed`, end |
| comment posted, roles set, issue closed for a wontfix | `Apply` `applied`; otherwise one `revise` that only finishes or re-reads, then the end `partlyApplied` |
| a form declined | `AskBrief`: on without a brief; `Answer`: on to `Settle` with what is resolved; `Pick`: `shown`; every other form: `cancelled` |

## Loops

- `Grill` → `Answer` → `Grill`: until the agent sends `shaped` or the maintainer stops; a person in it, unbounded.
- `Settle` → `Grill` → `Settle`: at the maintainer's choice.
- `ConfirmUnusual` → `Direct` (`reconsidered`), full session only.
- `ConfirmUnusual`, `ResolveConflict` → back to their decision once, the fact it asked for set.
- `reask` (engine): `Pick` until the item is one listed; `ResolveConflict` until the role is one the item carries.

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the issue tracker, through `gh -R` | `repo` | `fixtures/bin/gh`, `fixtures/.server/` |
| the project's code, `GLOSSARY.md`, ADRs, `.out-of-scope/` | `checkout` | `fixtures/repos/notes/` |
| issue-tracker config | `trackerConfig` | `fixtures/docs/issue-tracker.md` |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md | `briefGuide`, `outOfScopeGuide` | `fixtures/docs/` |

Actions on them: `Apply` posts, labels, closes and saves the knowledge-base file; `Grill` saves `GLOSSARY.md` and ADRs in the checkout as decisions land (and keeps copies as outputs at the same relative paths). Every other state only reads.

## Cast

| role | states | sends |
| --- | --- | --- |
| maintainer (starts the run: `Triage`) | `Pick`, `ResolveConflict`, `Direct`, `Settle`, `Answer`, `ConfirmUnusual`, `AskBrief`, `ConfirmMove` | `picked`, `shown` (`Pick`), `settledRole`, `verify`, `settled`, `grill`, `answered`, `stopped`, `confirmed`, `reconsidered`, `briefWanted`, `briefUnwanted`, `confirmedComment`, `confirmedRoles`, `cancelled` |
| triage agent | `Interpret`, `Discover`, `Inspect`, `Gather`, `Recommend`, `Verify`, `Grill`, `Draft`, `Apply` | `show`, `specific`, `move`, `unmatched` |
| (check) | `Discover`, `Inspect`, `Gather`, `Recommend`, `Verify`, `Grill`, `Draft`, `Apply`, `Interpret` | `discovered`, `inspected`, `gathered`, `recommended`, `verified`, `asked`, `shaped`, `drafted`, `applied`, `revise`, `checkFailed`, `partlyApplied` |
| (decision) | `Setup`, `CheckRoles`, `CheckMove`, `Finish` | `configured`, `unconfigured`, `conflict`, `evaluate`, `override`, `unusual`, `askBrief`, `confirm`, `comment`, `rolesOnly`, `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `alreadyImplemented`, `rejected` |
| (handler) | `Present` | `listed`, `shown` (`Present`) |
| reporter | out of run (`needsInfo`): answers the triage notes | |
| implementing agent | out of run (`readyForAgent`) | |
| human implementer | out of run (`readyForHuman`) | |

## Goals

- Root outcome, "the item carries one category role and the chosen state role, with the comment its outcome asks for": `Settle`, `Direct` or `Interpret` (the outcome), `Draft` (the comment), `Apply` (roles, comment), `Finish` (the end), at `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `alreadyImplemented`, `rejected`. At the last two the item is also closed (`Apply`).
- "when only a listing was asked for, overview.md lists the items": `Discover`, `Present`, at `shown`.
- "when the label mapping is missing, notice.md says how to set it up": `Setup`, at `unconfigured`.
- "when nothing could be acted on, the tracker is untouched": at `unmatched` (`Interpret`, `Inspect`), `cancelled` (the maintainer's forms), `checkFailed` (an agent's work never passed its check, before `Apply`).
- `partlyApplied`: `Apply` changed the tracker without reaching the whole outcome; `rolesNow`, `closed`, `commentUrl` name what it holds. `failed`: an agent could not work; in `Apply` the tracker may be part changed.
- `Show`'s outcome, "overview.md lists the matching items; when the maintainer picked one, item names it": `Discover` (items), `Present` (overview.md), `Pick` (item).
- Actions: comments, labels, closing (`Apply`, triage agent); the knowledge-base entry (`Draft` writes, `Apply` saves, triage agent); glossary and ADR updates (`Grill`, triage agent); picks, directions, confirmations (maintainer).
