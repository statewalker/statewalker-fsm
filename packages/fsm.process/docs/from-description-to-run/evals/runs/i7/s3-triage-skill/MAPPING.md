# MAPPING: Triage skill → process `Triage`

Source: `evals/scenarios/s3-triage-skill/source.md` (an agent skill, `/triage`). One process, `Triage`, with three
composites: `Attention`, `Assess` (triage a specific item) and `Override`; `Apply` (the outcome) is shared by
`Assess` and `Override`.

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 1 | "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `CheckSetup` (start parameter `labels`), `AskLabels` (form whose message carries the notice; decline → end `notConfigured`) | decision + person's step |
| 2 | "The maintainer invokes `/triage` and describes what they want in natural language. Interpret the request and act." | start parameter `request`; `Interpret` (mode, item, override target) | agent work (router) |
| 3 | (engine) routes the four examples of "Invocation" to one composite each | `Route` | decision |
| 4 | "Query the issue tracker and present three buckets, oldest first: Unlabeled / needs-triage / needs-info with reporter activity since the last triage notes" | `Attention/Buckets` → `attention.md` | agent work |
| 5 | "When PRs are in scope, include external PRs ... tag each line `[PR]` or `[issue]`. Discovery surfaces only external PRs" | `Attention/Buckets` checklist (tracker `config.json`: `prsInScope`, `collaborators`) | agent work |
| 6 | "Show counts and a one-line summary per item." | `Attention/Buckets`: `counts` variable + one line per item in `attention.md` | agent work |
| 7 | "Let the maintainer pick." | `Attention/Pick` (form `pick`; decline → end `shown`) | person's step |
| 8 | "What's ready for agents to pick up?" | `ListReady` → `ready.md`, `readyCount` | agent work |
| 9 | "Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too)." "Resolve a bare `#42` to an issue or PR per the tracker config." | `Assess/Gather` → `context.md` `## Item`, `kind` | agent work |
| 10 | "Parse any prior triage notes so you don't re-ask resolved questions." + "Resuming a previous session: ... check whether the reporter has answered any outstanding questions, and present an updated picture before continuing." | `Assess/Gather` → `context.md` `## Prior triage notes` (answered / still open) | agent work |
| 11 | "Explore the codebase using the project's domain glossary, respecting ADRs in the area." | `Assess/Gather` → `context.md` `## Codebase` | agent work |
| 12 | "(a) redundancy: search for an existing implementation ... by domain concept ... and report where you looked." | `Assess/Gather` → `context.md` `## Redundancy`, `implementedAt` | agent work |
| 13 | "(b) prior rejection: read `.out-of-scope/*.md` and surface any that resembles this request." | `Assess/Gather` → `context.md` `## Prior rejection`, `priorRejection` | agent work |
| 14 | "If state roles conflict, flag it and ask the maintainer before doing anything else." | `Assess/CheckLabels` (decision), `Assess/AskConflict` (form `conflict`; decline → `stopped`) | decision + person's step |
| 15 | "Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary relevant to the request (including whether it's already implemented)." | `Assess/Recommend` → `recommendation.md`, `recommended` | agent work |
| 16 | "Wait for direction." | `Assess/Direction` (form `direction`, pre-filled with the recommendation; decline → `stopped`) | person's step |
| 17 | "flag transitions that look unusual and ask before proceeding" | `Assess/CheckTransition` (decision), `Assess/ConfirmUnusual` (approval `unusual`; reject/decline → `stopped`) | decision + person's step |
| 18 | "Verify the claim. ... For a bug, reproduce it ... For a PR, confirm the diff does what it claims: check it out, run the relevant tests" | `Assess/Verify` → `verify.md`, `verdict` (confirmed / failed / insufficient) | agent work |
| 19 | "insufficient detail (a strong `needs-info` signal)" | `Assess/ConfirmState` (approval `weak`: keep the chosen state, or reject → `needs-info`; decline → `stopped`) | person's step |
| 20 | "Grill (if needed). ... call the Skill tool twice, for grilling and domain-modeling, and grill it into shape a round of questions at a time" | `Assess/GrillRound` (agent, `Skill` in tools) ⇄ `Assess/GrillAnswers` (form `answers`; decline → `stopped`) | agent work + person's step (loop) |
| 21 | "sharpening domain terms and updating `GLOSSARY.md`/ADRs inline as decisions land" | `Assess/GrillRound` checklist (writes into the `repo`), `grill.md` | agent work |
| 22 | (engine) one exit of `Assess` towards `Apply` | `Assess/Decided` | pass-through |
| 23 | "Quick state override: If the maintainer says 'move #42 to ready-for-agent', trust them and apply the role directly." | `Override/Plan` (reads the item, writes `plan.md`) | agent work |
| 24 | "Confirm what you're about to do (role changes, comment, close), then act. Skip grilling." | `Override/ConfirmOverride` (form `confirm` showing `plan.md`; cancel/decline → `stopped`) | person's step |
| 25 | "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief." | `Override/ConfirmOverride` field `writeBrief` | person's step |
| 26 | "The maintainer can override at any time; flag transitions that look unusual" (in an override) | `Override/Plan` trigger computes `unusualNote`; `ConfirmOverride` message carries it | code |
| 27 | "`ready-for-agent`: post an agent brief comment (AGENT-BRIEF.md)" | `Apply` (start parameter `agentBriefGuide`) → end `readyForAgent` | agent work |
| 28 | "`ready-for-human`: same structure as an agent brief, but note why it can't be delegated" | `Apply` → `comment.md` `## Why this needs a human` → end `readyForHuman` | agent work |
| 29 | "`needs-info`: post triage notes (template below)" + "Needs-info template" + "Capture everything resolved during grilling under 'established so far' ... Questions must be specific and actionable" | `Apply` → `comment.md` with `## Triage Notes` → end `needsInfo` | agent work |
| 30 | "For `wontfix`, close the issue, with the comment depending on why" | `Apply` → `closed: true` → end `closed`, variable `wontfixReason` | agent work |
| 30a | "Already implemented: ... Point to where it lives; do not write to `.out-of-scope/`" | `Apply` (`wontfixReason: implemented`), `outOfScopeFile: ""` | agent work |
| 30b | "Rejected (bug): give a polite explanation, then close." | `Apply` (`wontfixReason: rejectedBug`) | agent work |
| 30c | "Rejected (enhancement): write to `.out-of-scope/`, link to it from a comment, then close (OUT-OF-SCOPE.md)" | `Apply` (`wontfixReason: rejectedEnhancement`, start parameter `outOfScopeGuide`), `outOfScopeFile` | agent work |
| 31 | "`needs-triage`: apply the role. Optional comment if there's partial progress." | `Apply` → end `needsTriage` | agent work |
| 32 | "Every comment or issue posted to the issue tracker during triage must start with this disclaimer" | `Apply` trigger checks `comment.md`; bounded send-back (`retry`, 3 tries → `failed`) | agent work check (loop) |
| 33 | "Every triaged issue should carry exactly one category role and one state role." | `Apply` trigger checks `labelsApplied` (one mapped category label, one mapped state label) | code check |
| 34 | "These are canonical role names. The actual label strings ... may differ." | start parameter `labels` (role → label string); every agent applying labels gets it | parameter |
| 35 | "State transitions: an unlabeled issue normally goes to `needs-triage` first; from there it moves to ..." | `CheckTransition` / `Plan` trigger rule (see Ambiguities in RESULT.md) | code |
| 36 | "`needs-info` returns to `needs-triage` once the reporter replies." | end `needsInfo`: the reply starts the next run (`Resuming`, row 10) | out of run |
| 37 | "For a PR, the same states read against the attached code: ready-for-agent means a brief is attached ...; ready-for-human means it's ready for a human to merge." | `Apply` prompt, PR branch | agent work |
| 38 | `disable-model-invocation: true` (front matter) | — | out of scope (the source's own runtime) |
| 39 | "Show me anything that needs my attention" / "Let's look at #42" / "Move #42 to ready-for-agent" / "What's ready for agents to pick up?" | the four `mode` values of `Interpret` | router |

## Ends

| End | What the source requires | Routes into it |
| --- | --- | --- |
| `readyForAgent` | an agent-brief comment, starting with the disclaimer (not when an override declines the brief); labels: one category, `ready-for-agent` | `Assess` → `Apply`; `Override` → `Apply` |
| `readyForHuman` | brief-shaped comment with why it can't be delegated (PR: ready to merge), disclaimer; one category, `ready-for-human` | `Assess` → `Apply`; `Override` → `Apply` |
| `needsInfo` | triage-notes comment (template), disclaimer; `needs-info`; the run waits for the reporter (next run) | `Assess` → `Apply`; `Assess/ConfirmState` reject; `Override` → `Apply` |
| `needsTriage` | the role; a comment only with partial progress (disclaimer when present) | `Assess` → `Apply`; `Override` → `Apply` |
| `closed` (wontfix) | closed; comment by why (implemented: where it lives, no `.out-of-scope/`; rejected bug: polite; rejected enhancement: `.out-of-scope/` file linked); disclaimer; `wontfix` | `Assess` → `Apply`; `Override` → `Apply` |
| `shown` | `attention.md` with three buckets and counts | `Attention/Pick` declined |
| `listed` | `ready.md` listing `ready-for-agent` items | `ListReady` |
| `notConfigured` | the notice to run `/setup-matt-pocock-skills` was shown | `AskLabels` declined |
| `stopped` | nothing applied (no role change, no comment); `stoppedAt` names the form | declines of `AskConflict`, `Direction`, `ConfirmUnusual` (also reject), `ConfirmState`, `GrillAnswers`, `ConfirmOverride` (also cancel) |
| `failed` | — | `Interpret` (request not understood), `Attention/Buckets`, `ListReady`, `Assess/Gather` (item not found), `Recommend`, `Verify`, `GrillRound`, `Override/Plan`, `Apply` (3 tries) |

## Loops

- `GrillRound` ⇄ `GrillAnswers`: a round of questions at a time, until the agent writes no more questions (person-driven, unbounded; way out: decline → `stopped`).
- `Apply` → `Apply` (`retry`): a comment without the disclaimer, labels not exactly one category + one state, a missing template part; bounded, 3 tries → `failed`.
- `ConfirmOverride` → `ConfirmOverride` (`incomplete`): asked until given (a wontfix without the reason).

## People

- maintainer: every form (`labels`, `pick`, `conflict`, `direction`, `unusual`, `weak`, `answers`, `confirm`).
- reporter: out of run; `needs-info` ends the run (`needsInfo`), the reply starts the next one (row 36).

## Outside resources

- the issue tracker → start parameter `tracker` (a folder: `config.json` with `prsInScope`, `collaborators`; `items/<n>.json`); fake: `fixtures/tracker`, written by `fixtures/setup.sh` from `processes/Triage/scripted/tracker.json`. Posting, labelling, closing: agent work (`Apply`) on that folder; the comment is also kept as `comment.md`.
- the codebase (glossary, ADRs, `.out-of-scope/`, a PR's branch) → start parameter `repo`; fake: `fixtures/repo` (git repository built by `setup.sh`).
- the label mapping → start parameter `labels`.
- AGENT-BRIEF.md, OUT-OF-SCOPE.md (linked, not given) → start parameters `agentBriefGuide`, `outOfScopeGuide` (text); the prompt holds the fallback.
- skills `grilling`, `domain-modeling` → `GrillRound` prompt, `Skill` in `agent.tools`.

## Goals

Root `Triage` outcome: "the maintainer's request is answered: a list is shown, or one item carries one category role and one state role with the comment its state needs, or the run stopped before changing anything."
- the request is understood (mode, item, target) → `Interpret` (+ `CheckSetup`/`AskLabels` for the label mapping every label change needs), routed by `Route`.
- a list is shown → `Attention` (attention needed) and `ListReady` (ready for agents).
- one item carries one category and one state role with its comment → `Assess` or `Override` decide, `Apply` applies.
- the run stopped before changing anything → the declines (`stopped`, `notConfigured`, `shown`), all before `Apply`.

`Attention`: "attention.md holds the three buckets with counts" → `Buckets`; "item names the picked item, or none" → `Pick`.

`Assess`: "stateRole and categoryRole hold the maintainer's decision" → `Direction` (fed by `Recommend`, itself fed by `Gather`; `CheckLabels`/`AskConflict` before anything else; `CheckTransition`/`ConfirmUnusual` flag unusual moves; `ConfirmState` may change stateRole to needs-info); "context.md, recommendation.md" → `Gather`, `Recommend`; "verify.md" → `Verify`; "grill.md" → `GrillRound` with `GrillAnswers`; the hand-off → `Decided`.

`Override`: "stateRole is overrideTo and the maintainer confirmed plan.md (writeBrief, wontfixReason)" → `Plan` writes plan.md, `ConfirmOverride` confirms.

Every child serves a fact above; `Route` and `Decided` are `(engine)`.
