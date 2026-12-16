# MAPPING — the `/triage` skill → process `IssueTriage`

Source: `evals/scenarios/s3-triage-skill/source.md` (an agent skill). One process, `IssueTriage`, no children.

Start parameters (outside resources and the words the skill is started with):

| parameter | what | fake |
| --- | --- | --- |
| `request` | the maintainer's words after `/triage` ("Let's look at #42") | — |
| `tracker` | the project issue tracker (issues, PRs, labels, comments, config) | `fixtures/tracker/` (JSON per item + `tracker.sh` CLI that logs every write to `log.jsonl`) |
| `repo` | the codebase (glossary, ADRs, `.out-of-scope/`, tests) | `fixtures/repo/` (git repo built by `setup.sh`, PR branches `pr-7`) |
| `labelMap` | canonical role → actual tracker label (7 roles) | given in `params`; missing on two paths |
| `briefGuide` | AGENT-BRIEF.md (linked, not provided) | `fixtures/skill/AGENT-BRIEF.md`, a short fake written from what the source says |
| `outOfScopeGuide` | OUT-OF-SCOPE.md (linked, not provided) | `fixtures/skill/OUT-OF-SCOPE.md`, a short fake |

## Rows: source → chart

| # | source (quoted) | state | kind |
| --- | --- | --- | --- |
| 1 | "The mapping should have been provided to you." | `CheckConfig` | decision on parameter `labelMap` (`given` / `missing`) |
| 2 | "If not, tell the user to run `/setup-matt-pocock-skills`." | `AskConfig` | a person's step: form `labels` (the 7 labels), the notice in its message; decline → end `notConfigured` (patterns.md "A notice…") |
| 3 | "The maintainer invokes `/triage` and describes what they want in natural language. Interpret the request and act." | parameter `request`; `Interpret` | agent work: `mode` (attention / triage / override / unclear), `item`, `targetState` |
| 3a | (engine) router for row 3 | `Route` | decision on `mode` |
| 3b | (engine) a request the agent cannot read ("unclear") is asked again | `AskRequest` | a person's step (form `request`), loop back to `Interpret`; decline → `cancelled` |
| 3c | "Resolve a bare `#42` to an issue or PR per the tracker config." | `Gather` (and `Plan`) checklist | agent work: output `kind` (issue / pr) |
| 4 | "Query the issue tracker and present three buckets, oldest first: Unlabeled; needs-triage; needs-info with reporter activity since the last triage notes" | `Attention/ListBuckets` | agent work → `attention.md` |
| 4a | "When PRs are in scope, include external PRs … tag each line `[PR]` or `[issue]`. Discovery surfaces only external PRs" | `ListBuckets` checklist | agent work |
| 4b | "Show counts and a one-line summary per item." | `ListBuckets` checklist (`attention.md` has counts, one line per item) | agent work |
| 4c | "Let the maintainer pick." | `Attention/Pick` | a person's step: form `pick` (item or `done`); an item not listed is asked again (loop) |
| 5 | "Gather context. Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too)." | `Assess/Gather` | agent work → `context.md` |
| 5a | "Parse any prior triage notes so you don't re-ask resolved questions." / "Resuming a previous session: If prior triage notes exist … check whether the reporter has answered" | `Gather` checklist: `## Prior triage notes` in `context.md`, variable `priorNotes` | agent work |
| 5b | "Explore the codebase using the project's domain glossary, respecting ADRs in the area." | `Gather` checklist | agent work on `repo` |
| 5c | "(a) redundancy: search for an existing implementation … report where you looked. If found, it's an already-implemented wontfix" | `Gather` checklist: `## Redundancy` (where looked), variables `alreadyImplemented`, `implementedAt` | agent work |
| 5d | "(b) prior rejection: read `.out-of-scope/*.md` and surface any that resembles this request." | `Gather` checklist: `## Prior rejections` | agent work |
| 6 | "Every triaged issue should carry exactly one category role and one state role. If state roles conflict, flag it and ask the maintainer before doing anything else." | `Gather` output `stateRoles`; `Assess/Roles` (decision `conflict`/`clear`, engine); `Assess/AskConflict` | decision + a person's step (form `conflict`: which state holds) |
| 7 | "Recommend. Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary … (including whether it's already implemented)." | `Assess/Recommend` | agent work → `recommendation.md`, `recCategory`, `recState`, `needsGrilling` |
| 7a | "present an updated picture before continuing" (resume) | `Recommend` checklist: `## Since the last triage` when `priorNotes` | agent work |
| 8 | "Wait for direction." | `Assess/Direction` | a person's step: form `direction` (category, state), showing `recommendation.md`; decline → `cancelled` |
| 9 | "Verify the claim. … For a bug, reproduce it from the reporter's steps. For a PR, confirm the diff does what it claims: check it out, run the relevant tests" | `Assess/Verify` | agent work on `repo` → `verify.md` |
| 9a | "Report what happened: confirmed (with code path), failed, or insufficient detail (a strong `needs-info` signal)." | `Verify` output `verification` ∈ confirmed / failed / insufficient; `Assess/Confirm` | agent work + a person's step: form `confirm` showing `verify.md`, default = the direction (patterns.md "A report for a person who decides", second form) |
| 10 | "Grill (if needed). If the request needs fleshing out" | `Confirm` field `grill` (default from `needsGrilling`); `Assess/NeedGrill` decision | decision (engine) |
| 10a | "call the Skill tool twice, for "grilling" and "domain-modeling", and grill it into shape a round of questions at a time, sharpening domain terms and updating `GLOSSARY.md`/ADRs inline" | `Assess/Grill` (agent, tools incl. `Skill`) → `grill.md`, `GLOSSARY.md` (output file, the project's own path) | agent work; `grillStatus` questions / shaped |
| 10b | "a round of questions at a time" | `Assess/GrillAnswer` | a person's step: form `answers` (answer / enough) — loop driven by the maintainer |
| 11 | "Apply the outcome" | `Apply` (shared by `Assess` and `Override`; patterns.md "A step two composites share"), `Apply/NeedDraft` | decision on `action` (engine) |
| 11a | "`ready-for-agent`: post an agent brief comment (AGENT-BRIEF.md)" | `Apply/Draft` (action `agentBrief`) → `comment.md`; `Apply/Post` | agent work; outside effect posted by `Post` |
| 11b | "`ready-for-human`: same structure as an agent brief, but note why it can't be delegated" | `Draft` (action `humanBrief`): `## Why not delegated` | agent work |
| 11c | "`needs-info`: post triage notes (template below)" + "Needs-info template" + "Capture everything resolved during grilling under established so far … Questions must be specific and actionable" | `Draft` (action `triageNotes`) | agent work |
| 11d | "For `wontfix`, close the issue … Already implemented: Point to where it lives; do not write to `.out-of-scope/`" | `Draft` (action `closeImplemented`): comment names `implementedAt`; no `.out-of-scope/` file | agent work |
| 11e | "Rejected (bug): give a polite explanation, then close." | `Draft` (action `closeBug`) | agent work |
| 11f | "Rejected (enhancement): write to `.out-of-scope/`, link to it from a comment, then close" | `Draft` (action `closeEnhancement`): `.out-of-scope/<slug>.md` (output file, project path), comment links it | agent work |
| 11g | "`needs-triage`: apply the role. Optional comment if there's partial progress." | action `roleOnly`: no comment drafted (the optional comment is not written; RESULT.md) | — |
| 12 | "Every comment or issue posted to the issue tracker during triage must start with this disclaimer" | `Draft` trigger check (send back, bounded: 3 tries then `failed`) | (engine) check, loop with no person |
| 12a | (engine) outside effect: labels set, comment posted, item closed | `Apply/Post` | agent work on `tracker` (`tracker.sh`) → `posted.md`; check fails at once |
| 12b | "These are canonical role names. The actual label strings … may differ." | `Post` uses `labelMap` | agent work |
| 12c | "For a PR … `ready-for-agent` means a brief is attached …; `ready-for-human` means it's ready for a human to merge." | `Draft` prompt (kind pr) | agent work |
| 13 | "Quick state override: If the maintainer says "move #42 to ready-for-agent", trust them and apply the role directly. … Skip grilling." | `Override` composite | — |
| 13a | "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief." | `Override/BriefChoice` (decision on `targetState`), `Override/AskBrief` | decision + a person's step (approval: write a brief?) |
| 13b | "Confirm what you're about to do (role changes, comment, close), then act." | `Override/Plan` (agent → `plan.md`, `currentState`, `stateRoles`), `Override/ConfirmOverride` | agent work + a person's step (approval showing `plan.md`); reject/decline → `cancelled` |
| 13c | "The maintainer can override at any time; flag transitions that look unusual and ask before proceeding." | `Plan` trigger computes `unusual` from `currentState` → `targetState` against the source's transitions; `ConfirmOverride` message flags it | (engine) check in code |
| 13d | "State transitions: an unlabeled issue normally goes to `needs-triage` first; from there … `needs-info` returns to `needs-triage` once the reporter replies." | the normal-transition table in `Plan`'s trigger (row 13c); `needs-info` end (row E5) | — |
| 14 | "Roles: Two category roles … Five state roles" | enums in forms and triggers | — |
| 15 | "Reference docs: AGENT-BRIEF.md, OUT-OF-SCOPE.md" | parameters `briefGuide`, `outOfScopeGuide` (with fakes) | — |
| 16 | "If this repo treats external pull requests as a request surface (see the issue-tracker config)" | `fixtures/tracker/config.json`, read by `ListBuckets`, `Gather` | agent work |
| 17 | "disable-model-invocation: true" (front matter) | out of scope: the skill's own runtime (who may start it) | out of scope |
| 18 | "`needs-info` returns to `needs-triage` once the reporter replies." | out of run: end `needsInfo`; the reporter's reply starts the next run (`Gather` reads the prior notes: rows 5a, 7a) | out of run (patterns.md "A reply from someone outside the run") |

Order within steps: "oldest first" is `ListBuckets`' order; "a round of questions at a time" is `Grill`'s.

## Ends

| end | what the source requires | routes into it |
| --- | --- | --- |
| E1 `readyForAgent` | labels = category + `ready-for-agent`; agent brief comment posted (unless override and no brief wanted), disclaimer first | Assess→Apply; Override→Apply (brief or role only) |
| E2 `readyForHuman` | brief-structured comment with why not delegated, disclaimer; labels | Assess→Apply; Override→Apply (role only) |
| E3 `needsInfo` | triage notes from the template, disclaimer; labels | Assess→Apply; Override→Apply (role only) |
| E4 `closed` (wontfix) | item closed + labelled wontfix; comment by why: already implemented (where it lives, no `.out-of-scope/`), rejected bug (polite), rejected enhancement (`.out-of-scope/` file + link) | Assess→Apply; Override→Apply (closing comment) |
| E5 `needsTriage` | role applied, no comment | Assess→Apply; Override→Apply |
| E6 `listed` | the three buckets shown, counts, one line per item; maintainer picked nothing | Attention |
| E7 `notConfigured` | the notice "run /setup-matt-pocock-skills" shown; no label mapping | AskConfig declined |
| E8 `cancelled` (added: patterns.md, every end the source names is a success) | nothing posted | every declined form (AskRequest, Pick, AskConflict, Direction, Confirm, GrillAnswer, AskBrief, ConfirmOverride), and a rejected override |
| E9 `failed` / `timedOut` | nothing posted unless `Post` itself failed | an agent that cannot work (tracker missing), Interpret's or Draft's bounded loop, Post's check |

## Loops

| loop | driven by | bound |
| --- | --- | --- |
| L1 `AskRequest → Interpret` (unclear request) | maintainer | none (decline leaves) |
| L2 `Interpret → Interpret` (mode / item / target unreadable) | agent | 3 tries, then `failed` |
| L3 `Pick → Pick` (item not in the list) | maintainer (asked until given) | none |
| L4 `Grill ↔ GrillAnswer` | maintainer (`enough`) and agent (`shaped`) | none |
| L5 `Draft → Draft` (disclaimer missing, template part missing) | agent | 3 tries, then `failed` |

## People

| person | asking states |
| --- | --- |
| maintainer (the skill's user) | AskConfig, AskRequest, Pick, AskConflict, Direction, Confirm, GrillAnswer, AskBrief, ConfirmOverride |
| reporter | out of run: answers on the tracker after `needsInfo` (row 18) |

## Outside resources

Issue tracker (parameter `tracker`, fake `fixtures/tracker/`), codebase (parameter `repo`, fake git repo), label mapping (parameter `labelMap`), the two linked guides (parameters with fakes). Writes to the tracker happen only in `Post` (agent with `Bash`); writes into the project (`GLOSSARY.md`, `.out-of-scope/<slug>.md`) are output files under the same relative paths.

## Goals

Root `IssueTriage` outcome: "The item named or picked carries one category and one state label, with the comment its state needs posted (or the run stops at a listed / cancelled / not configured end)."

- labels known (`labelMap`) → `CheckConfig`, `AskConfig`
- what the maintainer wants → `Interpret`, `Route`, `AskRequest`
- an item chosen → `Interpret` (named) or `Attention` (picked)
- category + state decided → `Assess` or `Override`
- comment posted, labels set, closed when wontfix → `Apply`

`Attention` outcome: "`attention.md` lists the three buckets with counts, oldest first, and the maintainer picked an item or none."
- buckets listed → `ListBuckets`; item picked or none → `Pick`

`Assess` outcome: "The maintainer chose a category and a state after seeing the recommendation and the verification; `action` says what to post."
- item context with redundancy and prior rejections → `Gather`
- one state role → `Roles`, `AskConflict`
- recommendation shown → `Recommend`; direction → `Direction`
- claim verified → `Verify`; final choice → `Confirm`
- request fleshed out when needed → `NeedGrill`, `Grill`, `GrillAnswer`
- handed to Apply → `ToApply`

`Override` outcome: "The maintainer confirmed the role change (and whether to write a brief); `action` says what to post."
- brief wanted or not → `BriefChoice`, `AskBrief`; plan with unusual transitions flagged → `Plan`; confirmation → `ConfirmOverride`

`Apply` outcome: "The tracker shows the labels, the comment (disclaimer first) and the close the action needs; `posted.md` says what was done."
- what to draft → `NeedDraft`; comment checked → `Draft`; posted → `Post`
