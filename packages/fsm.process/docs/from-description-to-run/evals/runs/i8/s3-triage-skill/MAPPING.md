# MAPPING — Triage skill → `Triage` process

Source: `scenarios/s3-triage-skill/source.md` (an agent skill, `/triage`).
One process, `Triage`, with three composites (`Attention`, `TriageItem`, `Override`) and two
root states they share (`Draft`, `Post`).

## Outside resources

| Resource the source assumes | In the process | Fake |
| --- | --- | --- |
| "the project issue tracker" (issues, PRs, labels, comments, close) and its config (PRs in scope, who is external, bare `#42` resolution) | start parameter `tracker` (a folder); agent states read and change it with `Read`/`Bash`/`Write` | `fixtures/tracker/` (`config.json`, `items/<n>.json`), written by `fixtures/setup.sh` from `processes/Triage/scripted/tracker.json` |
| "the codebase", domain glossary, ADRs, `.out-of-scope/*.md` | start parameter `repo` | `fixtures/repo/` (git repo built by `setup.sh`: `src/`, `test/`, `GLOSSARY.md`, `docs/adr/`, `.out-of-scope/`) |
| "The mapping [canonical role → label string] should have been provided" | start parameter `labels` (object); missing → form `labels` with the notice | path params |
| AGENT-BRIEF.md (linked, not given) | start parameter `briefGuide` (a path), read by `Draft` | `fixtures/guides/AGENT-BRIEF.md` (written for the eval) |
| OUT-OF-SCOPE.md (linked, not given) | start parameter `outOfScopeGuide` (a path), read by `Draft` and `Post` | `fixtures/guides/OUT-OF-SCOPE.md` |
| The maintainer's natural-language request ("/triage …") | start parameter `request` (text) | path params |
| Skills "grilling", "domain-modeling" | named in `Grill`'s prompt, `Skill` in its tools | not faked: the stand-in plays them; the real run has no such skills (RESULT.md) |

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 1 | "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `Labels` (given / missing) → `AskLabels` (form, the notice in its message; declined → end `notConfigured`) | decision + person |
| 2 | "The maintainer invokes `/triage` and describes what they want in natural language. Interpret the request and act." | `Interpret` (agent: `mode`, `item`, `target`) | agent work |
| 2a | (engine) routes the four kinds of request the examples name | `Route` | decision |
| 3 | "Query the issue tracker and present three buckets, oldest first: Unlabeled / needs-triage / needs-info with reporter activity since the last triage notes" | `Attention/Buckets` → `attention.md` (three headings, oldest first) | agent work |
| 3a | "When PRs are in scope, include external PRs in these buckets and tag each line `[PR]` or `[issue]`. Discovery surfaces only external PRs" | `Buckets` checklist (tags, collaborator PRs left out) | agent work |
| 3b | "Show counts and a one-line summary per item." | `Buckets` checklist (`attention.md` heading counts) | agent work |
| 3c | "Let the maintainer pick." | `Attention/Pick` (form, `attention.md` displayed; an id not listed is asked again; declined → end `shown`) | person (loop: asked until given) |
| 4 | "What's ready for agents to pick up?" | `ListReady` → `ready.md` | agent work |
| 5 | "Resolve a bare `#42` to an issue or PR per the tracker config." | `TriageItem/Gather` checklist → `kind` | agent work |
| 6 | "Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too)." | `Gather` → `context.md` `## Item` | agent work |
| 7 | "Parse any prior triage notes so you don't re-ask resolved questions." / "Resuming a previous session: read them, check whether the reporter has answered" | `Gather` → `context.md` `## Prior triage notes`, `priorNotes` (none / unanswered / answered) | agent work |
| 8 | "Explore the codebase using the project's domain glossary, respecting ADRs in the area." | `Gather` → `context.md` `## Codebase` | agent work |
| 9 | "(a) redundancy: search … by domain concept … and report where you looked. If found, it's an already-implemented wontfix" | `Gather` → `context.md` `## Redundancy` (where looked), `implementedAt` ("" when not found) | agent work |
| 10 | "(b) prior rejection: read `.out-of-scope/*.md` and surface any that resembles this request" | `Gather` → `context.md` `## Prior rejection` | agent work |
| 11 | "Every triaged issue should carry exactly one category role and one state role. If state roles conflict, flag it and ask the maintainer before doing anything else." | `Gather` → `stateRoles`; `Conflict` (decision) → `AskConflict` (form; declined → `post` needs-triage, `status: "declined"`) | decision + person |
| 12 | "Recommend. Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary … (including whether it's already implemented)." | `Recommend` → `recommendation.md`, `recCategory`, `recState`, `needsGrilling` | agent work |
| 12a | "present an updated picture before continuing" (resume) | `Recommend` checklist: `## Updated picture` when `priorNotes` ≠ none | agent work |
| 13 | "Wait for direction." | `Direction` (form pre-filled with the recommendation; declined → `post` needs-triage, `status: "declined"`) | person |
| 14 | "Verify the claim. Before any grilling … For a bug, reproduce it … For a PR, … check it out, run the relevant tests" | `NeedVerify` (bug or PR, and target needs a brief or notes) → `Verify` → `verify.md`, `verification` (confirmed / failed / insufficient) | decision + agent work |
| 14a | "Report what happened: confirmed (with code path), failed, or insufficient detail" | `Verify` checklist (`verify.md` names the outcome, a code path when confirmed) | agent work |
| 15 | "Grill (if needed). … call the Skill tool twice, for "grilling" and "domain-modeling", … a round of questions at a time, … updating `GLOSSARY.md`/ADRs inline" | `NeedGrill` (maintainer's `grill` answer) → `Grill` (agent with `ask`, `Skill`; `grill.md`, edits `GLOSSARY.md` in `repo`) | decision + agent work (person in the loop through `ask`) |
| 16 | "ready-for-agent: post an agent brief comment (AGENT-BRIEF.md)" | `Draft` (`comment.md` per `briefGuide`) → `Post` | agent work |
| 17 | "ready-for-human: same structure as an agent brief, but note why it can't be delegated" | `Draft` (`## Why a human`) → `Post` | agent work |
| 18 | "needs-info: post triage notes (template below)" + template + "Capture everything resolved during grilling under established so far … Questions must be specific and actionable" | `Draft` (template headings) → `Post` | agent work |
| 19 | "For wontfix, close the issue, with the comment depending on why" | `Draft` (`why`: implemented / rejectedBug / rejectedEnhancement / maintainer) → `Post` (closes) | agent work |
| 19a | "Already implemented: Point to where it lives; do not write to `.out-of-scope/`" | `Draft` checklist (comment names `implementedAt`; no `out-of-scope.md`) | agent work |
| 19b | "Rejected (bug): give a polite explanation, then close." | `Draft` | agent work |
| 19c | "Rejected (enhancement): write to `.out-of-scope/`, link to it from a comment, then close (OUT-OF-SCOPE.md)" | `Draft` → `out-of-scope.md` + `outOfScopePath`; `Post` writes it into `repo/.out-of-scope/` | agent work |
| 20 | "needs-triage: apply the role. Optional comment if there's partial progress." | `NeedGrill` → `post` without a comment | decision |
| 21 | "Every comment or issue posted … must start with this disclaimer" | `Draft`'s trigger checks the first line; `retry` back to `Draft` (at most 3 tries, then `failed`) | (engine) check, loop |
| 22 | "Quick state override: If the maintainer says "move #42 to ready-for-agent", trust them and apply the role directly." | `Override` composite (`ReadItem` → …) | agent + persons |
| 23 | "flag transitions that look unusual and ask before proceeding" + "State transitions: unlabeled → needs-triage; needs-triage → needs-info / ready-for-agent / ready-for-human / wontfix; needs-info → needs-triage" | `Override/Confirm`'s message names an unusual transition (computed from `currentState` and `target`) | person |
| 24 | "Confirm what you're about to do (role changes, comment, close), then act. Skip grilling." | `Override/Confirm` (form; `cancel` or declined → end `unchanged`) | person |
| 25 | "If moving to ready-for-agent without a grilling session, ask whether they want to write an agent brief." | `Override/BriefWanted` (decision) → `Override/AskBrief` (form) | decision + person |
| 26 | "For a PR, the same states read against the attached code: ready-for-agent means a brief is attached …; ready-for-human means it's ready for a human to merge." | `Draft` checklist (PR wording) | agent work |
| 27 | "apply the outcome" (labels, comment, close) | `Post` (agent on `tracker`): one category + one state label, other state labels removed, `comment.md` posted, closed on wontfix; writes `post.md` | agent work (outside action) |
| 28 | "These are canonical role names. The actual label strings … may differ." | `labels` input of `Gather`, `Buckets`, `ListReady`, `ReadItem`, `Post` | data |
| 29 | "Two category roles … Five state roles …" | enums of `Direction`, `AskConflict`, `Override/Confirm`; checks in `Recommend`'s trigger | data |
| — | "`needs-info` returns to `needs-triage` once the reporter replies." | out of run: the run stops at end `needsInfo`; the reporter's reply starts a new run ("Let's look at #42"), whose `Gather` reads the prior notes (step 7) | out of run |
| — | `disable-model-invocation: true` (front matter) | out of scope: the source's own runtime | out of scope |

### Ends (root events)

| End | Source requirement | Checked on every route in |
| --- | --- | --- |
| `readyForAgent` | labels: category + `ready-for-agent`; agent brief comment with the disclaimer (override without a brief: no comment) | Triage → Draft (brief) → Post; Override → Draft → Post; Override (no brief) → Post |
| `readyForHuman` | brief structure + why it can't be delegated, disclaimer | Triage → Draft → Post |
| `needsInfo` | triage-notes template, specific questions, disclaimer | Triage → Draft → Post |
| `wontfix` | closed; comment by why: implemented → where it lives, no `.out-of-scope/` write; rejected bug → polite; rejected enhancement → `.out-of-scope/` file + link; override → maintainer's reason | Triage → Draft → Post; Override → Draft → Post |
| `needsTriage` | role applied; no comment required | Direction (needs-triage) → Post; Direction/AskConflict declined → Post (`status: "declined"`) |
| `shown` | three buckets shown with counts and one-line summaries | Attention: Pick declined |
| `listed` | the ready-for-agent items listed | ListReady |
| `notConfigured` | the user is told to run `/setup-matt-pocock-skills` | AskLabels declined (the notice is in the form's message) |
| `unchanged` | nothing applied (engine end: a cancelled override) | Override/Confirm cancelled or declined |
| `failed` | engine | any agent failing (tracker missing), Draft retries used up |

### Loops

- `Draft` → `retry` → `Draft`: comment does not start with the disclaimer (no person; bounded to 3 tries, `tries` reset by every state entering `Draft`).
- `Attention/Pick` → `unusable` → `Pick`: the picked id is not one of the listed items (asked until given).
- `Grill`: the agent's own rounds of questions (`ask`), inside one visit.
- needs-info → next run: out of run (above).

### People

| Person | Asking state |
| --- | --- |
| maintainer (the user invoking `/triage`) | `AskLabels`, `Attention/Pick`, `TriageItem/AskConflict`, `TriageItem/Direction`, `TriageItem/Grill` (`ask`), `Override/AskBrief`, `Override/Confirm` |
| reporter (replies to needs-info) | out of run: end `needsInfo`; the reply starts the next run |

## Goals

Root `Triage` outcome: "The request is answered: the buckets shown, the ready list given, or one item carries one category label and one state label, with the comment its state needs posted (and closed on wontfix)."

- buckets shown → `Attention` (Buckets, Pick)
- ready list → `ListReady`
- what the request means → `Interpret`, `Route`
- label strings known → `Labels`, `AskLabels`
- one category + one state label on the item → `Post` (from `TriageItem` or `Override`)
- the comment its state needs → `Draft`
- closed on wontfix, `.out-of-scope/` written for a rejected enhancement → `Post`

`TriageItem` outcome: "The item has a category and state chosen by the maintainer, verified and grilled when needed, and leaves for Draft or Post."

- context read, prior notes parsed, redundancy and prior rejection checked → `Gather`
- state-role conflict resolved before anything else → `Conflict`, `AskConflict`
- recommendation with reasoning → `Recommend`
- maintainer's direction → `Direction`
- claim verified (bug / PR) → `NeedVerify`, `Verify`
- request fleshed out when needed → `NeedGrill`, `Grill`
- one exit for the Draft route → `ToDraft`

`Attention` outcome: "attention.md shows the three buckets and the maintainer picked an item or stopped."

- buckets → `Buckets`; pick → `Pick`

`Override` outcome: "The maintainer confirmed the role change (with a brief when asked) or cancelled."

- current roles read → `ReadItem`; brief wanted → `BriefWanted`, `AskBrief`; confirmation, unusual transitions flagged → `Confirm`
