# MAPPING — `triage` skill → process `Triage`

Source: `evals/scenarios/s3-triage-skill/source.md` (an agent skill). One process, `processes/Triage/`.

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 1 | "The maintainer invokes `/triage` and describes what they want in natural language. Interpret the request and act." | `Interpret` | agent work (classify the request into a mode; may `ask` the maintainer when unclear) |
| 2 | "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `Labels` (decision) → `AskLabels` | decision + a person's step (notice as the form's message) |
| 3 | Examples "Show me…", "Let's look at #42", "Move #42 to ready-for-agent", "What's ready for agents…" | `ByMode` (engine) | decision on `mode` (router, shapes.md) |
| 4 | "Query the issue tracker and present three buckets, oldest first: Unlabeled / needs-triage / needs-info with reporter activity since the last triage notes" ; "Show counts and a one-line summary per item." ; "include external PRs … tag each line `[PR]` or `[issue]`" | `Attention/Survey` | agent work (tracker query) |
| 5 | "Let the maintainer pick." | `Attention/Pick` | a person's step (asked until given: the pick must be one of the listed items) |
| 6 | "What's ready for agents to pick up?" | `ListReady` | agent work (tracker query) |
| 7 | "Resolve a bare `#42` to an issue or PR per the tracker config." ; 1. "Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too). Parse any prior triage notes" | `Item/ReadItem` | agent work (tracker read) |
| 8 | "If state roles conflict, flag it and ask the maintainer before doing anything else." | `Item/Conflict` → `Item/ResolveConflict` | decision + a person's choice |
| 9 | (engine) one exit of `Item` | `Item/ItemRead` | pass-through |
| 10 | (engine) the shared chain `Item` is left by mode | `Continue` | decision on `mode` |
| 11 | 1. "Explore the codebase using the project's domain glossary, respecting ADRs … (a) redundancy … report where you looked … (b) prior rejection: read `.out-of-scope/*.md` and surface any that resembles this request." ; 2. "Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary … (including whether it's already implemented)." ; "Resuming: … present an updated picture before continuing." | `Investigation/Investigate` | agent work; one checklist (context, redundancy, prior rejection, recommendation) written to `recommendation.md` |
| 12 | 2. "Wait for direction." | `Investigation/Direction` | a person's step (form showing `recommendation.md`) |
| 13 | 3. "Before any grilling, check that the claim holds up. For a bug, reproduce it … For a PR, confirm the diff does what it claims … Report what happened: confirmed (with code path), failed, or insufficient detail" | `Investigation/Verify` | agent work (`verify.md`, `verification`) |
| 14 | (people.md: a report written after the direction goes to a second form confirming or changing the choice) ; 5. "Apply the outcome" choice; "For `wontfix` … depending on *why*" | `Decide` | a person's choice (outcome folded with the wontfix reason: `wontfix-implemented`, `wontfix-rejected`) |
| 15 | "Quick state override: If the maintainer says 'move #42 to ready-for-agent', trust them and apply the role directly." | `Continue:overrideMode` (target from `Interpret`) | decision; no form (trusted) |
| 16 | "The maintainer can override at any time; flag transitions that look unusual and ask before proceeding." | `Unusual` (decision) → `ConfirmUnusual` | decision + approval, shared by both modes (shapes.md "at any time": after every setter of `targetState`: `Decide` and `Interpret`, both reach `Unusual`) |
| 17 | (engine) what comes after the target is fixed | `Next` | decision (grill / ask for brief / draft) |
| 18 | 4. "If the request needs fleshing out, call the Skill tool twice, for 'grilling' and 'domain-modeling', and grill it into shape a round of questions at a time, sharpening domain terms and updating `GLOSSARY.md`/ADRs inline" | `Grill` | agent work (`Skill`, `ask` rounds to the maintainer; edits the repository) |
| 19 | "Skip grilling. If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief." | `AskBrief` | a person's step |
| 20 | 5. "ready-for-agent: post an agent brief comment" ; "ready-for-human: same structure … note why it can't be delegated" ; "needs-info: post triage notes (template below)" ; wontfix: "Already implemented … Point to where it lives; do **not** write to `.out-of-scope/`" / "Rejected (bug): polite explanation" / "Rejected (enhancement): write to `.out-of-scope/`, link to it from a comment" ; "needs-triage: apply the role. Optional comment" ; "Every comment … **must** start with this disclaimer" | `Draft` | agent work: drafts `comment.md`, `outOfScope.md`, `actions.md`; checked **before** the effect (outside.md) |
| 21 | Override: "Confirm what you're about to do (role changes, comment, close), then act." | `Plan` (decision) → `ConfirmActions` | decision on mode + approval showing `actions.md` |
| 22 | 5. apply the role, post the comment, write `.out-of-scope/`, close | `Apply` | agent work on the tracker and repository (CLI `tracker`); checked after the effect: fails at once |

## Sentences moved or left out

| Source | Where / why |
| --- | --- |
| frontmatter `disable-model-invocation: true` | out of scope: the source's runtime (who may invoke the skill) |
| "These are canonical role names. The actual label strings … may differ." | start parameter `labels` (canonical → label string), used by `Survey`, `ListReady`, `ReadItem`, `Apply` |
| "If this repo treats external pull requests as a request surface (see the issue-tracker config)" | start parameter `prsInScope` (default `false`); a capability the source branches on (outside.md), both ways have paths |
| "the tracker config defines who counts as external" | the fake tracker's `config.internalAssociations`; read by `Survey` |
| "This filter is discovery-only; an explicitly named PR is always triaged regardless of author." | `ReadItem`/`Investigate` prompts; path `pr-ready-for-human` names a PR |
| "For a PR, the same states read against the attached code" | `Draft` prompt (brief on the diff; rfh = ready to merge) |
| Reference docs `AGENT-BRIEF.md`, `OUT-OF-SCOPE.md` (linked, not given) | start parameters `agentBriefDoc`, `outOfScopeDoc` (a step works from them), fakes in `fixtures/docs/` |
| "Every triaged issue should carry exactly one category role and one state role." | `Apply` trigger checks the labels after the effect; `Draft` plans removing other state roles |
| "An unlabeled issue normally goes to `needs-triage` first; from there it moves to …; `needs-info` returns to `needs-triage` once the reporter replies." | `Unusual` reading (below); the reporter's reply is outside the run: `needs-info` is an end the run stops at (waits.md: the reply starts the work anew, as bucket 3 of "Show what needs attention") |
| "oldest first" | `Survey` prompt and check (order) |
| "Capture everything resolved during grilling under 'established so far'" ; "Questions must be specific and actionable" | `Draft` prompt (reads `grilling.md`) |
| "Don't re-ask resolved questions." | `Investigate`, `Grill` and `Draft` prompts (read prior notes in `item.md`) |
| "A confirmed verification makes a much stronger agent brief." | `Draft` prompt reads `verify.md` |
| "Run two checks against the codebase" (order: redundancy, then prior rejection) | `Investigate` prompt order and headings |

## Required contents

| Item | Carried by → writer |
| --- | --- |
| disclaimer `> *This was generated by AI during triage.*` first line of every comment | `Draft` prompt (fenced) → `Draft` trigger checks first line |
| needs-info template: `## Triage Notes`, `**What we've established so far:**`, `**What we still need from you (@reporter):**` | `Draft` prompt (fenced) → `Draft` trigger checks the three lines |
| agent brief structure | `agentBriefDoc` (fake: `## Agent Brief`, `### Problem`, `### Acceptance criteria`, `### Pointers`) → `Draft` trigger checks the headings |
| rfh: why it can't be delegated | `Draft` prompt → heading `### Why not delegated` checked |
| wontfix implemented: where it lives | `implementedAt` from `Investigate` → `Draft` trigger checks the comment names it and no `outOfScope.md` |
| wontfix rejected enhancement: `.out-of-scope/` entry + link | `outOfScopeDoc` → `outOfScope.md` + `outOfScopeSlug`; comment contains `.out-of-scope/<slug>.md` |
| buckets with counts and one line per item, `[PR]`/`[issue]` tags | `Survey` prompt → `Survey` trigger checks the three headings, a count each, tags when `prsInScope` |
| recommendation: category, state, reasoning, codebase summary, already implemented, where looked, prior rejection | `Investigate` prompt → trigger checks headings, `Looked in:` line, `recCategory`/`recState` enums |
| verification result | `Verify` → `verification` ∈ confirmed/failed/insufficient; `codePath` when confirmed |

## Done-when, otherwise

| Rule | Check / route |
| --- | --- |
| request interpreted into a known mode (specific/override need an item number; override a state role) | `Interpret` trigger: else `unclear` back with the allowed values (bounded: `checkFailed` on the third) |
| label mapping given | `Labels`: `given` / `missing` → `AskLabels`; decline → `unconfigured` |
| pick is one of the listed items | `Pick` trigger: else `notOnList` back to `Pick` with a note (loop) |
| "If state roles conflict" | `Conflict`: `conflicting` → `ResolveConflict`; else `clear` |
| "If found, it's an already-implemented `wontfix`" | `Investigate` sets `implementedAt`, recommends `wontfix-implemented`; the maintainer decides in `Direction`/`Decide` |
| "If the request needs fleshing out" | `Decide.grill` (default `Verify`'s `needsGrilling`) → `Next:grillFirst`; else no grilling |
| "If moving to `ready-for-agent` without a grilling session" (override) | `Next:askBrief` → `AskBrief` |
| transition unusual | `Unusual`: `unusual` → `ConfirmUnusual`: approve → back to `Unusual` (`confirmedTarget`), reject → `Decide` (triage) with the reason / `cancelled` (override, no choice form) |
| draft fits the outcome | `Draft` trigger: else `unfit` back with reason (bounded: `checkFailed` on the third) |
| tracker holds the outcome | `Apply` trigger: else `failed` at once (after the effect) |
| "Otherwise" for an enhancement issue's verification | source silent: `Verify` checks the described current behaviour against the code (RESULT.md ambiguity) |

## Ends

| End | Routes in | Required of it |
| --- | --- | --- |
| `applied` | `Apply` | the item carries exactly one category and one state label (mapped strings); the comment (when any) posted, starting with the disclaimer; closed when wontfix; `.out-of-scope/<slug>.md` written only for a rejected enhancement |
| `listed` | `ListReady`; `Attention/Pick` declined | the list was written (`ready.md` / `attention.md`); nothing changed on the tracker |
| `cancelled` | declines of `ResolveConflict`, `Direction`, `Decide`, `ConfirmUnusual`(override reject too), `ConfirmActions` | nothing changed on the tracker (`status: "withdrawn"` or `"rejected"`) |
| `unconfigured` | `AskLabels` declined | nothing done; the notice to run `/setup-matt-pocock-skills` was shown |
| `failed` | engine: agents' `failed` (`Interpret`, `Survey`, `ListReady`, `ReadItem`, `Investigate`, `Verify`, `Grill`, `Draft`, `Apply`) | `applied` says what the tracker holds after a partial effect |
| `checkFailed` | `Interpret`, `Draft` bound reached | nothing changed on the tracker |

## Loops

- `Interpret` ⟲ `unclear` (no person but the agent may `ask`; bounded 3 tries).
- `Pick` ⟲ `notOnList` (asked until given).
- `ConfirmUnusual` → `Decide` → `Unusual` (a person drives it).
- `Draft` ⟲ `unfit` (bounded 3 tries).
- `ConfirmUnusual:unusualApproved` → `Unusual` (once per target).

## Outside resources

| Resource | Parameter | Fake |
| --- | --- | --- |
| issue tracker (issues, PRs, labels, comments, config) | `tracker` (folder), CLI `tracker` | `fixtures/tracker/` written by `fixtures/setup.sh` from `processes/Triage/scripted/tracker.json`; CLI `fixtures/bin/tracker` logging to `tracker/log.jsonl` |
| codebase (glossary, ADRs, `.out-of-scope/`, source) | `repo` | `fixtures/repo/` (git-initialised by `setup.sh`) |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md | `agentBriefDoc`, `outOfScopeDoc` | `fixtures/docs/` |
| skills "grilling", "domain-modeling" | (Skill tool) | none: the `Grill` prompt says how to work without them |

Choice (outside.md): agent states act on the tracker with its CLI (`Apply`); everything posted is first drafted as a file (`comment.md`, `outOfScope.md`) and checked.

## Cast

Roles: `maintainer` (person), `triager` (the agent), `tracker` (service), `reporter` (**out of run**: the `needs-info` outcome ends the run at `applied`; the reporter's reply starts a new triage).

| State | Participants |
| --- | --- |
| Interpret, Survey, ListReady, ReadItem, Investigate, Verify, Draft | triager |
| Grill | triager, maintainer (answers rounds) |
| Apply | triager, tracker |
| AskLabels, Pick, ResolveConflict, Direction, Decide, ConfirmUnusual, AskBrief, ConfirmActions | maintainer |
| Labels, ByMode, Conflict, ItemRead, Continue, Unusual, Next, Plan | (engine) |

| Event | Sender (initiator) |
| --- | --- |
| `interpreted`, `unclear`, `surveyed`, `listed`(ListReady), `read`, `investigated`, `verified`, `grilled`, `drafted`, `unfit`, `applied` | triager (its output passed the check) / the check |
| `configured`, `picked`, `notOnList`, `resolved`, `directed`, `chosen`, `unusualApproved`, `reconsider`, `briefChosen`, `actionsApproved`, `cancelled`, `listed`(Pick decline), `unconfigured` | maintainer (form) |
| decisions' events | the decision (engine) |

## Goals

Root outcome facts:
- "the needing-attention list was shown" → `Attention/Survey` (`attention.md`), triager; end `listed` via `Pick` decline.
- "the ready list was shown" → `ListReady` (`ready.md`), triager.
- "nothing changed on the tracker" on `listed`/`cancelled`/`unconfigured`/`checkFailed` → no `Apply` on those routes (paths pin `!Apply` and the fake's log).
- "exactly one category role and one state role" → `Apply` (triager, tracker), checked by its trigger from `applied.labels`; the plan by `Draft`.
- "the outcome's comment posted, starting with the disclaimer" → `Draft` (checked before the effect), posted by `Apply`.
- "for wontfix, closed" → `Draft.close`, done by `Apply`, checked in `applied.closed`.
- "the label mapping was missing" → `Labels` + `AskLabels` (maintainer).
- "a step failed (then `applied` says what the tracker holds)" → `Apply`'s trigger keeps `applied` on `failed`.

Composites:
- `Attention`: buckets → `Survey`; picked item → `Pick` (maintainer).
- `Item`: item.md → `ReadItem`; currentState → `Conflict`/`ResolveConflict` (maintainer).
- `Investigation`: recommendation.md → `Investigate`; direction → `Direction` (maintainer); verify.md → `Verify`.

Actions the source assigns:
- "present three buckets" → `Survey`, triager. "Let the maintainer pick" → `Pick`, maintainer.
- "Resolve a bare #42" → `ReadItem`, triager. "flag it and ask the maintainer" → `ResolveConflict`, maintainer.
- "report where you looked", "surface any that resembles" → `Investigate`, triager. "Tell the maintainer your … recommendation" → `Investigate` + `Direction` (shown).
- "reproduce it", "check it out, run the relevant tests" → `Verify`, triager.
- "grill it into shape … updating GLOSSARY.md/ADRs inline" → `Grill`, triager with maintainer.
- "post an agent brief comment", "post triage notes", "close the issue", "write to `.out-of-scope/`", "apply the role" → drafted by `Draft`, done by `Apply`, triager on the tracker/repo.
- "flag transitions that look unusual and ask" → `Unusual` + `ConfirmUnusual`, maintainer.
- "Confirm what you're about to do" (override) → `ConfirmActions`, maintainer.
- "ask whether they want to write an agent brief" → `AskBrief`, maintainer.
- "tell the user to run `/setup-matt-pocock-skills`" → `AskLabels` message, maintainer sees it.
- "needs-info returns to needs-triage once the reporter replies" → nobody in this run (reporter out of run; the next `/triage` run takes it from bucket 3). Not a gap: a new run.

Re-read: each event names one fact; `ConfirmUnusual:cancelled` folds the override reject and the decline (fact shared: nothing will be done). `Pick:listed` is the decline (the list was shown). Root outcome holds on every route in: `failed` from `Apply` keeps `applied` (the trigger assigns it before failing — see code); other `failed` routes come before any effect except `Grill` (repository edits: grilling.md lists `repoChanges` — added to the root outcome reading as "a step failed"). No change from the re-read.
