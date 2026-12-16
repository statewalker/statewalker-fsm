# MAPPING — triage skill → process `Triage`

One process, `Triage`: one invocation of `/triage` by the maintainer, from the request to what was
done on the tracker. Everything the source posts or changes on the tracker is agent work with
`Bash` on the `tracker` parameter (the engine cannot call the tracker from code). Each posted text
is also kept as an output file (`comment.md`, …) whose first line the triggers check against the
disclaimer.

## Stages

| # | Source (quoted) | State | Kind |
|---|---|---|---|
| 1 | "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `CheckSetup` | decision (data: `labels` parameter) → end `setupMissing` |
| 2 | "The maintainer invokes `/triage` and describes what they want in natural language." | `Ask` | person's step (questions: `request`) |
| 3 | "Interpret the request and act." / "Resolve a bare `#42` to an issue or PR per the tracker config." | `Interpret` | agent work → `intent`, `item`, `targetState` |
| 4 | (engine) serves "Interpret the request and act" | `RouteIntent` | decision (data: `intent`) |
| 5 | "Query the issue tracker and present three buckets, oldest first … Show counts and a one-line summary per item." / "include external PRs … tag each line `[PR]` or `[issue]`" | `ShowAttention` | agent work → `attention.md`, `attentionCount` |
| 6 | "Let the maintainer pick." | `Pick` | person's step (questions: `decision` pick / done, `item`) |
| 7 | "What's ready for agents to pick up?" | `ListReady` | agent work → `ready.md` |
| 8 | "Read the full issue or PR (… labels, author …)" (the labels part, needed by 9 for both triage and override) | `Item/Fetch` | agent work → `kind`, `stateRoles`, `categoryRoles`, `priorNotes` |
| 9 | "Every triaged issue should carry exactly one category role and one state role. If state roles conflict, flag it and ask the maintainer before doing anything else." | `Item/CheckRoles` | decision (data: `stateRoles`) |
| 10 | (same sentence: "ask the maintainer") | `Item/ResolveConflict` | person's step (questions: `decision` keep / stop, `keepState`) |
| 11 | (engine) serves "Interpret the request and act": triage vs override | `Item/RouteMode` | decision (data: `intent`) |
| 12 | "Gather context. Read the full issue or PR (body, comments, …; for a PR, the diff too). Parse any prior triage notes … Explore the codebase … (a) redundancy … report where you looked … (b) prior rejection: read `.out-of-scope/*.md`" | `Item/Assess/Gather` | agent work → `context.md`, `implemented`, `priorRejection` |
| 13 | "Resuming a previous session: If prior triage notes exist … check whether the reporter has answered … present an updated picture before continuing. Don't re-ask resolved questions." | `Item/Assess/Gather` + `Item/Assess/Recommend` (prompt) | agent work (part of 12, 14) |
| 14 | "Recommend. Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary … (including whether it's already implemented)." | `Item/Assess/Recommend` | agent work → `recommendation.md`, `recCategory`, `recState` |
| 15 | "Wait for direction." / "flag transitions that look unusual and ask before proceeding" | `Item/Assess/Direction` | person's step (questions: `decision` proceed / stop, `category`, `state`, `wontfixReason`, `grill`); the form message flags an unusual transition |
| 16 | "Verify the claim. … For a bug, reproduce it … For a PR, … check it out, run the relevant tests … Report: confirmed, failed, or insufficient detail" | `Item/Assess/Verify` | agent work → `verification.md`, `verdict` |
| 17 | (engine) serves "insufficient detail (a strong `needs-info` signal)" / "A confirmed verification makes a much stronger agent brief." | `Item/Assess/CheckVerdict` | decision (data: `verdict`) |
| 18 | (same sentence: the maintainer decides what a failed / insufficient verification means) | `Item/Assess/Reconsider` | person's step (questions: `state`, `grill`) |
| 19 | (engine) serves "Grill (if needed)" | `Item/Assess/RouteGrill` | decision (data: `grill`) |
| 20 | "call the Skill tool twice, for "grilling" and "domain-modeling", and grill it into shape a round of questions at a time, … updating `GLOSSARY.md`/ADRs inline" | `Item/Assess/Grill/Questions` | agent work (tools `Skill`, `Bash`) → `questions.md`, `grillRound` |
| 21 | "a round of questions at a time" (the maintainer answers) | `Item/Assess/Grill/Answer` | person's step (questions: `answers`, `decision` more / done) — loop |
| 22 | (engine) serves step 5: one route per outcome | `Item/Assess/Settled` | code (marks the assessment done, `finalState`) |
| 23 | "Apply the outcome" (engine router) | `Item/Apply/RouteOutcome` | decision (data: `finalState`) |
| 24 | "`ready-for-agent`: post an agent brief comment" / "`ready-for-human`: same structure as an agent brief, but note why it can't be delegated" | `Item/Apply/PostBrief` | agent work → `comment.md` (brief), `applied` |
| 25 | "`needs-info`: post triage notes (template below)." / "Capture everything resolved during grilling under "established so far" … Questions must be specific" | `Item/Apply/PostNotes` | agent work → `comment.md`, `applied` |
| 26 | "`needs-triage`: apply the role. Optional comment if there's partial progress." | `Item/Apply/ApplyRole` | agent work → `applied`, `comment.md` optional |
| 27 | "For `wontfix`, close the issue, with the comment depending on why" | `Item/Apply/RouteWontfix` | decision (data: `wontfixReason`) |
| 28 | "Rejected (enhancement): write to `.out-of-scope/`, link to it from a comment, then close" | `Item/Apply/RecordOutOfScope` | agent work → `out-of-scope.md`, `outOfScopePath` |
| 29 | "Already implemented: … Point to where it lives; do not write to `.out-of-scope/`" / "Rejected (bug): give a polite explanation, then close." / (enhancement: link, then close) | `Item/Apply/CloseItem` | agent work → `comment.md`, `applied` |
| 30 | "Quick state override: If the maintainer says "move #42 to ready-for-agent", trust them and apply the role directly. Confirm what you're about to do (role changes, comment, close), then act. Skip grilling. If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief." | `Item/Override/ConfirmOverride` | person's step (questions: `decision` apply / cancel, `brief`) |
| 31 | (same) "then act" | `Item/Override/ApplyOverride` | agent work → `applied`, `comment.md` optional |
| 32 | "Every comment or issue posted … must start with this disclaimer" | triggers of 24–26, 29, 31 | code (a check in each trigger) |

Not a stage: the role lists (category and state roles: enums in the forms), the PR deltas (prompts
of 5, 8, 12, 16, 24; `kind` from 8), "The actual label strings … may differ" (`labels` parameter,
given to every tracker agent), the needs-info template (prompt of 25).

## Ends (root `Triage`)

| End | When |
|---|---|
| `setupMissing` | no label mapping given: tell the user to run `/setup-matt-pocock-skills` |
| `shown` | attention buckets shown, the maintainer picked nothing |
| `listed` | the ready-for-agent list shown |
| `stopped` | the maintainer stopped at a role conflict, or at Direction |
| `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage` | the item got that state role (with its comment) |
| `wontfix` | the item was closed (implemented, rejected bug, rejected enhancement) |
| `overridden` | quick override applied |
| `overrideCancelled` | the maintainer declined the confirmation of an override |
| `failed` | an agent could not do its work (unparseable request, item not found, tracker unreachable) |

## Loops

- Grill: `Questions → Answer → Questions` while the maintainer answers `more` (no bound in the source).
- Pick → item triage: a single item per run (the maintainer re-invokes for the next one).
- `needs-info → needs-triage once the reporter replies`: across runs, not inside one; a later run
  sees it as bucket 3 of `ShowAttention` and as `priorNotes` in `Fetch`/`Gather` (resume).

## Outside resources (parameters)

| Resource | Parameter |
|---|---|
| the issue tracker (and its config: request surface, who is external) | `tracker` (string, required), `prsInScope` (boolean, default false) |
| the label mapping (canonical role → tracker label) | `labels` (object, optional; missing → `setupMissing`) |
| the codebase (domain glossary, ADRs, `.out-of-scope/`, `GLOSSARY.md`) | `repo` (string, required) |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md (reference docs of the skill) | `skillDir` (string, default `.`): prompts point to them |
| the Skill tool ("grilling", "domain-modeling") | agent tool `Skill` of `Grill/Questions` |
| test knob for the stand-ins: what the tracker holds | `fixture` (object, default `{}`) |

## Goals (step 3)

- `Triage` — outcome: "The maintainer's request is answered: shown, listed, or the item carries its new state role with its comment."
  - shown ← `ShowAttention` (+ `Pick` done); listed ← `ListReady`; item state ← `Item`; request understood ← `Ask`, `Interpret`, `RouteIntent`; mapping present ← `CheckSetup`.
- `Item` — outcome: "The item carries exactly one category and one state role (or the maintainer stopped), and what the change needs was posted."
  - labels known and not conflicting ← `Fetch`, `CheckRoles`, `ResolveConflict`; mode chosen ← `RouteMode`; decision made ← `Assess` (triage) or `ConfirmOverride` (override); applied ← `Apply` or `ApplyOverride`.
- `Assess` — outcome: "The final category, state (and wontfix reason) are decided with the maintainer, the claim verified, and open questions grilled out."
  - context ← `Gather`; recommendation ← `Recommend`; direction ← `Direction`; claim checked ← `Verify`, `CheckVerdict`, `Reconsider`; questions answered ← `RouteGrill`, `Grill`; decision fixed ← `Settled`.
- `Grill` — outcome: "The maintainer answered every round; glossary/ADRs updated; notes in `grill.md`." ← `Questions` (asks and updates), `Answer` (answers, stops).
- `Override` — outcome: "The maintainer confirmed and the role was applied, or cancelled." ← `ConfirmOverride`, `ApplyOverride`.
- `Apply` — outcome: "The tracker shows the final state role and the comment its outcome needs, starting with the disclaimer; a wontfix item is closed." ← `RouteOutcome`, `PostBrief`, `PostNotes`, `ApplyRole`, `RouteWontfix`, `RecordOutOfScope`, `CloseItem`.
