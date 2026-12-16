# MAPPING: the `triage` skill → process `Triage`

One process, `Triage` (no children: every step works on one item, one at a time). The source is an
agent skill: "ask the user / wait for direction" are forms for the **maintainer**, "tell the user"
is an output file shown in the next form, posting to the tracker is agent work on the tracker given
as a parameter.

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 1 | "The mapping should have been provided to you." | `CheckConfig` (param `labels`) | decision from data |
| 2 | "If not, tell the user to run `/setup-matt-pocock-skills`." | `AskLabels` (form `labels`, the notice in its message; decline → end `notConfigured`) | a person's step |
| 3 | "The maintainer invokes `/triage` and describes what they want in natural language." | `Request` (form `request`) | a person's step |
| 4 | "Interpret the request and act." (Examples: attention, "Let's look at #42", "Move #42 to ready-for-agent", "What's ready for agents to pick up?") | `Interpret` → routes `attention` / `triage` / `override` / `ready`; `unclear` back to `Request` | agent work + decision (router) |
| 5 | "What's ready for agents to pick up?" | `ListReady` (writes `ready.md`) → end `listed` | agent work |
| 6 | "Query the issue tracker and present three buckets, oldest first: Unlabeled; `needs-triage`; `needs-info` with reporter activity since the last triage notes" | `Attention/Discover` (checklist; writes `attention.md`) | agent work |
| 7 | "When PRs are in scope, include external PRs in these buckets and tag each line `[PR]` or `[issue]`. Discovery surfaces only *external* PRs" | `Attention/Discover` (checklist) | agent work |
| 8 | "Show counts and a one-line summary per item." | `Attention/Discover` → `bucketCounts`, `attention.md` | agent work |
| 9 | "Let the maintainer pick." | `Attention/Pick` (form `pick`, shows `attention.md`); an item → `TriageItem`; none / decline → end `shown` | a person's step |
| 10 | "Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too)." | `TriageItem/Gather` (checklist) → `context.md`, `kind` | agent work |
| 11 | "Resolve a bare `#42` to an issue or PR per the tracker config." | `TriageItem/Gather` → `kind` | agent work |
| 12 | "Parse any prior triage notes so you don't re-ask resolved questions." / "Resuming a previous session: … read them, check whether the reporter has answered any outstanding questions, and present an updated picture before continuing." | `TriageItem/Gather` → `priorNotes`, section in `recommendation.md` | agent work |
| 13 | "Explore the codebase using the project's domain glossary, respecting ADRs in the area." | `TriageItem/Gather` (checklist, param `repo`) | agent work |
| 14 | "(a) redundancy: search for an existing implementation … by domain concept …, and report where you looked. If found, it's an already-implemented `wontfix`" | `TriageItem/Gather` → `implemented`, "Where we looked" in `context.md` | agent work |
| 15 | "(b) prior rejection: read `.out-of-scope/*.md` and surface any that resembles this request." | `TriageItem/Gather` → `priorRejection` | agent work |
| 16 | "If state roles conflict, flag it and ask the maintainer before doing anything else." | `TriageItem/Gather` → `roleConflict`; `TriageItem/AskConflict` (form; `stop`/decline → `cancelled`) | agent work + a person's step |
| 17 | "Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary … (including whether it's already implemented)." | `TriageItem/Gather` → `recommendation`, `recommendation.md` | agent work |
| 18 | "Wait for direction." | `TriageItem/Direction` (form `direction`, shows `recommendation.md`; decline → `cancelled`) | a person's step |
| 19 | "The maintainer can override at any time; flag transitions that look unusual and ask before proceeding." | `TriageItem/CheckTransition` (decision) → `TriageItem/ConfirmUnusual` (approval; reject/decline → `cancelled`) | decision + a person's step |
| 20 | "Before any grilling, check that the claim holds up. For a bug, reproduce it … For a PR, … check it out, run the relevant tests" | `TriageItem/Verify` → `verification`, `verification.md` | agent work |
| 21 | "Report what happened: confirmed (with code path), failed, or insufficient detail (a strong `needs-info` signal)." | `TriageItem/Verify` (report in `verification.md`); `TriageItem/VerifyCheck` → `TriageItem/Reconsider` (form) when `insufficient` and the direction is a `ready-for-*` | agent work + decision + a person's step |
| 22 | "If the request needs fleshing out" | `TriageItem/GrillCheck` (decision on `needsGrilling` from `Gather`, not for `wontfix`) | decision |
| 23 | "call the Skill tool twice, for "grilling" and "domain-modeling", and grill it into shape a round of questions at a time, sharpening domain terms and updating `GLOSSARY.md`/ADRs inline as decisions land." | `TriageItem/Grill/GrillRound` (agent: names both skills, updates `GLOSSARY.md` in `repo`, writes `grill-notes.md`) ⇄ `TriageItem/Grill/GrillAnswers` (form, a round of answers; `enough` ends; decline → `cancelled`) | agent work + a person's step (loop) |
| 24 | (engine) one exit for "verified, grilled or not" | `TriageItem/Prepared` (code: builds `action`) | code |
| 25 | "If the maintainer says "move #42 to ready-for-agent", trust them and apply the role directly." / "Skip grilling." | `Override` (no Gather, no Grill) | — |
| 26 | "Confirm what you're about to do (role changes, comment, close), then act." | `Override/ConfirmOverride` (approval, plan in the message; reject/decline → `cancelled`) | a person's step |
| 27 | "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief." | `Override/BriefCheck` (decision) → `Override/AskBrief` (form) | decision + a person's step |
| 28 | (engine) one exit for the override | `Override/OverrideReady` (code: builds `action`) | code |
| 29 | "Apply the outcome" — which comment: agent brief / human brief / triage notes / already-implemented / rejected bug / rejected enhancement / optional progress comment | `Outcome/CommentCheck` (decision on `action.comment`) | decision |
| 30 | "`ready-for-agent`: post an agent brief comment (AGENT-BRIEF.md)." | `Outcome/Compose` (`comment.md`, kind `agentBrief`; param `agentBriefGuide`) | agent work |
| 31 | "`ready-for-human`: same structure as an agent brief, but note why it can't be delegated (judgment calls, external access, design decisions, manual testing)." | `Outcome/Compose` (kind `humanBrief`) | agent work |
| 32 | "`needs-info`: post triage notes (template below)." + the template + "Capture everything resolved during grilling under "established so far" … Questions must be specific and actionable" | `Outcome/Compose` (kind `needsInfoNotes`, reads `grill-notes.md`) | agent work |
| 33 | "Already implemented: … Point to where it lives; do **not** write to `.out-of-scope/`" | `Outcome/Compose` (kind `implemented`, no `out-of-scope.md`) | agent work |
| 34 | "Rejected (bug): give a polite explanation, then close." | `Outcome/Compose` (kind `rejectedBug`) + `Outcome/Apply` closes | agent work |
| 35 | "Rejected (enhancement): write to `.out-of-scope/`, link to it from a comment, then close (OUT-OF-SCOPE.md)." | `Outcome/Compose` (kind `rejectedEnhancement`: `out-of-scope.md` + `outOfScopeSlug`, link in `comment.md`; param `outOfScopeGuide`) + `Outcome/Apply` writes `.out-of-scope/<slug>.md`, closes | agent work |
| 36 | "`needs-triage`: apply the role. Optional comment if there's partial progress." | `Outcome/CommentCheck` (comment `progress` only after a grilling round) | decision |
| 37 | "Every comment or issue posted to the issue tracker during triage **must** start with this disclaimer" | `Outcome/CheckComment` (code; back to `Compose`, at most 3 attempts, then `failed`) | decision (loop) |
| 38 | "Every triaged issue should carry exactly one category role and one state role." | `Outcome/Apply` (checklist: removes other state roles) + its trigger checks `appliedLabels` (else `failed`) | agent work + check |
| 39 | "These are canonical role names. The actual label strings … may differ." | param `labels` (canonical → actual), read by `Apply` and its trigger | — |
| 40 | "For `wontfix`, close the issue" | `Outcome/Apply` (`closed`) | agent work |
| 41 | "post …", "apply the role" (on the tracker) | `Outcome/Apply` (agent on param `tracker`: labels, comment verbatim, close; `applied.md` records it) | agent work |
| 42 | "For a PR, the same states read against the attached code: `ready-for-agent` means a brief is attached …; `ready-for-human` means it's ready for a human to merge." | `Gather` `kind`; `Compose` prompt (PR variant of the briefs) | agent work |
| 43 | "State transitions: an unlabeled issue normally goes to `needs-triage` first; from there …; `needs-info` returns to `needs-triage` once the reporter replies." | `CheckTransition` (the usual moves) and `Gather` (`priorNotes.replied`) | decision |
| 44 | "Two category roles … Five state roles …" | enums of `Direction`, `Interpret`, `Apply` checks | — |
| 45 | "Reference docs: AGENT-BRIEF.md, OUT-OF-SCOPE.md" (not given) | params `agentBriefGuide`, `outOfScopeGuide` (text); the prompts fall back to the source's own words | start parameter |
| 46 | "Explore … domain glossary", "`.out-of-scope/*.md`", "`GLOSSARY.md`/ADRs" | param `repo` (fake: `fixtures/repo`) | outside resource |
| 47 | "the project issue tracker", "the issue-tracker config" | param `tracker` (fake: `fixtures/tracker`, `config.json` + `items/<n>.json`) | outside resource |
| 48 | "`disable-model-invocation: true`" | out of scope (the skill's own runtime) | — |
| 49 | "call the Skill tool twice, for "grilling" and "domain-modeling"" | skills the agent calls: named in `GrillRound`'s prompt (listed in RESULT.md) | agent work |

Outside actions (posting, labelling, closing, writing `.out-of-scope/`, updating `GLOSSARY.md`) are
agent work with `Bash`/`Write` on the parameters `tracker` and `repo`; in scripted runs the stand-ins
record what they would do (`applied.md`, `appliedLabels`, `closed`).

## Ends

| End (root event) | Reached by |
| --- | --- |
| `readyForAgent` | `Outcome/Apply` for state `ready-for-agent` (triage or override) |
| `readyForHuman` | `Outcome/Apply` for `ready-for-human` |
| `needsInfo` | `Outcome/Apply` for `needs-info` (the reporter's reply is outside the run: the next run resumes, row 12) |
| `wontfix` | `Outcome/Apply` for `wontfix` (three variants: implemented, rejected bug, rejected enhancement) |
| `needsTriage` | `Outcome/Apply` for `needs-triage` |
| `listed` | `ListReady` |
| `shown` | `Attention/Pick` none or declined |
| `notConfigured` | `AskLabels` declined |
| `cancelled` | every other maintainer form declined (`Request`, `AskConflict`, `Direction`, `ConfirmUnusual`, `Reconsider`, `GrillAnswers`, `ConfirmOverride`, `AskBrief`), `AskConflict` `stop`, `ConfirmUnusual`/`ConfirmOverride` rejected |
| `failed` | any agent failing; `CheckComment` after 3 attempts; `Apply` leaving other than one category + one state |
| `timedOut` | `Interpret`, `GrillRound` (agents in loops) past their timeout: where `failed` goes |

## Loops

- `Request` ⇄ `Interpret` (`unclear`): the request asked until it is usable.
- `GrillRound` ⇄ `GrillAnswers`: a round of questions at a time, until the agent says `settled` or the maintainer says `enough` (person-driven: unbounded).
- `Compose` ⇄ `CheckComment` (`missing`): the disclaimer, bounded to 3 attempts.

## People

- **maintainer**: every form (`AskLabels`, `Request`, `Pick`, `AskConflict`, `Direction`, `ConfirmUnusual`, `Reconsider`, `GrillAnswers`, `ConfirmOverride`, `AskBrief`).
- **reporter**: out of run. "waiting on reporter" ends the run at `needsInfo`; the reply starts the next run (row 12, `priorNotes`).
- **AFK agent / human implementer**: out of scope (after the process ends: they pick up `ready-for-*`).

## Outside resources

- issue tracker → param `tracker` (a folder: `config.json` with label strings, `prsInScope`, `collaborators`; `items/<n>.json`); fake `fixtures/tracker`, built by `fixtures/setup.sh` from `processes/Triage/scripted/tracker.json`.
- codebase → param `repo` (a git repository with `GLOSSARY.md`, `docs/adr/`, `.out-of-scope/`, `src/`); fake `fixtures/repo`, built by `setup.sh`.
- label mapping → param `labels` (canonical → actual).
- AGENT-BRIEF.md, OUT-OF-SCOPE.md → params `agentBriefGuide`, `outOfScopeGuide`.

## Goals

Root `Triage` outcome: "The request is answered: a list is shown, or one item carries exactly one category and one state role, with the comment its state needs posted (starting with the disclaimer) and closed when `wontfix`; or the run stops where the maintainer stopped it."

- "a list is shown" → `ListReady` (`ready.md`), `Attention/Discover` + `Pick` (`attention.md`).
- "the request is understood" → `Request`, `Interpret`, `CheckConfig`/`AskLabels` (labels to apply).
- "one item … one category and one state role" → `TriageItem` (decides) or `Override` (maintainer decides), `Outcome/Apply` (applies).
- "the comment its state needs" → `Outcome/CommentCheck`, `Outcome/Compose`.
- "starting with the disclaimer" → `Outcome/CheckComment`.
- "closed when wontfix" → `Outcome/Apply`.
- "where the maintainer stopped it" → the decline routes.

`TriageItem` outcome: "The maintainer's direction (category, state) is known, checked against the codebase and the claim, and sharpened when it needed it."
- context, redundancy, prior rejection, prior notes, recommendation → `Gather`.
- conflict resolved → `AskConflict`.
- direction → `Direction`.
- unusual transition confirmed → `CheckTransition`, `ConfirmUnusual`.
- claim verified → `Verify`; weak verification reconsidered → `VerifyCheck`, `Reconsider`.
- sharpened → `GrillCheck`, `Grill`.
- one exit with the action → `Prepared`.

`Attention` outcome: "The three buckets are shown and the maintainer picked an item or none." → `Discover`, `Pick`.

`Grill` outcome: "The request is shaped: decisions recorded in `grill-notes.md` and `GLOSSARY.md`." → `GrillRound` (questions, notes, glossary), `GrillAnswers` (answers, `enough`).

`Override` outcome: "The maintainer confirmed the role change, and said whether to write a brief." → `ConfirmOverride`, `BriefCheck`, `AskBrief`, `OverrideReady`.

`Outcome` outcome: "The item carries the decided roles, the comment (with the disclaimer) is posted, closed when wontfix." → `CommentCheck`, `Compose`, `CheckComment`, `Apply`.
