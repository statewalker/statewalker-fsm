# MAPPING: triage skill → process `Triage`

Source: `evals/scenarios/s3-triage-skill/source.md` (an agent skill, `/triage`).
One process, `Triage`, with four composites: `Survey` (show what needs attention / what is ready),
`Item` (triage one issue or PR), `Override` (quick state override), `Apply` (write, check and post the outcome).

## Stages

| # | Source (quoted) | State | Kind |
|---|---|---|---|
| 1 | "The maintainer invokes `/triage` and describes what they want in natural language." | `Request` | person's step (form `request`) |
| 2 | "Interpret the request and act." | `Interpret` | agent work (classifies into `mode`, `item`, `targetState`) |
| 3 | (engine) serves "Interpret the request and act": one composite per kind of request | `Route` | decision from data (`mode`) |
| 4 | "Query the issue tracker and present three buckets, oldest first: Unlabeled … `needs-triage` … `needs-info` with reporter activity since the last triage notes" | `Survey/Query` | agent work (file `survey.md`) |
| 5 | "When PRs are in scope, include external PRs in these buckets and tag each line `[PR]` or `[issue]`. Discovery surfaces only *external* PRs" | `Survey/Query` (order/filter of 4, prompt) | agent work |
| 6 | "Show counts and a one-line summary per item." | `Survey/Query` (`survey.md` format, var `count`) | agent work |
| 7 | "What's ready for agents to pick up?" (invocation example) | `Survey/Query` with `mode` = `ready` | agent work |
| 8 | "Let the maintainer pick." | `Survey/Pick` | person's step (form `pick`; the picked item is triaged in `Item`) |
| 9 | "Resolve a bare `#42` to an issue or PR per the tracker config." | `Item/Assess` (and `Override/PlanOverride`) | agent work (var `kind`) |
| 10 | "Gather context. Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too)." | `Item/Assess` | agent work (file `context.md`) |
| 11 | "Parse any prior triage notes so you don't re-ask resolved questions." / "Resuming a previous session: … read them, check whether the reporter has answered any outstanding questions, and present an updated picture before continuing." | `Item/Assess` (section "Prior triage" of `context.md`) | agent work |
| 12 | "Explore the codebase using the project's domain glossary, respecting ADRs in the area." | `Item/Assess` | agent work (repo given as parameter `repo`) |
| 13 | "(a) redundancy: search for an existing implementation … and report where you looked. If found, it's an already-implemented `wontfix`" | `Item/Assess` (var `implementedAt`, section "Where I looked") | agent work |
| 14 | "(b) prior rejection: read `.out-of-scope/*.md` and surface any that resembles this request." | `Item/Assess` (var `priorRejection`) | agent work |
| 15 | "Every triaged issue should carry exactly one category role and one state role. If state roles conflict, flag it and ask the maintainer before doing anything else." | `Item/Assess` (var `roleConflict`) → `Item/Direct` (form message leads with the conflict; the maintainer's chosen state resolves it) | agent work + person's step |
| 16 | "Recommend. Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary … (including whether it's already implemented)." | `Item/Assess` (file `recommendation.md`, vars `category`, `recommendedState`) | agent work (an output, shown by `Direct`) |
| 17 | "Wait for direction." | `Item/Direct` | person's step (form `direction`: apply with category/state/grill/notes, or cancel) |
| 18 | "flag transitions that look unusual and ask before proceeding" | `Item/Assess` (var `unusual`) shown in `Item/Direct`'s message | agent work + person's step |
| 19 | (engine) serves "For a bug, reproduce it … For a PR, confirm the diff": verify only bugs and PRs | `Item/NeedVerify` | decision from data |
| 20 | "Verify the claim. … For a bug, reproduce it from the reporter's steps. For a PR, confirm the diff does what it claims: check it out, run the relevant tests or commands." | `Item/Verify` | agent work (file `verification.md`, var `verdict`) |
| 21 | "Report what happened: confirmed (with code path), failed, or insufficient detail (a strong `needs-info` signal)." | `Item/Verify` events `confirmed`/`notReproduced`/`insufficient`; `Item/Reconsider` when not confirmed | agent work + person's step (form `reconsider`) |
| 22 | (engine) serves "Grill (if needed)" | `Item/NeedGrill` | decision from data (`grill`, from the direction form) |
| 23 | "If the request needs fleshing out, call the Skill tool twice, for "grilling" and "domain-modeling", and grill it into shape a round of questions at a time" | `Item/Questions` (agent, prompt names both skills) ↔ `Item/Answer` (form `answers`) | loop: agent work + person's step |
| 24 | "sharpening domain terms and updating `GLOSSARY.md`/ADRs inline as decisions land" | `Item/Questions` (writes into `repo`) | agent work |
| 25 | (engine) one exit for every way the item is decided | `Item/Decided` | pass-through |
| 26 | (engine) serves "Apply the outcome": picks the kind of comment | `Apply/Outcome` | decision from data (`finalState`, `category`, `implementedAt`, `via`, `notes`, `writeBrief`) |
| 27 | "`ready-for-agent`: post an agent brief comment ([AGENT-BRIEF.md](AGENT-BRIEF.md))." | `Apply/Draft` (kind `brief`) + `Apply/Publish` | agent work |
| 28 | "`ready-for-human`: same structure as an agent brief, but note why it can't be delegated" | `Apply/Draft` (kind `humanBrief`) + `Apply/Publish` | agent work |
| 29 | "`needs-info`: post triage notes (template below)." + "Needs-info template" + "Capture everything resolved during grilling under "established so far" … Questions must be specific and actionable" | `Apply/Draft` (kind `notes`) + `Apply/Publish` | agent work |
| 30 | "For `wontfix`, close the issue … Already implemented: … Point to where it lives; do **not** write to `.out-of-scope/`" | `Apply/Draft` (kind `implemented`) + `Apply/Publish` (close) | agent work |
| 31 | "Rejected (bug): give a polite explanation, then close." | `Apply/Draft` (kind `rejectBug`) + `Apply/Publish` | agent work |
| 32 | "Rejected (enhancement): write to `.out-of-scope/`, link to it from a comment, then close ([OUT-OF-SCOPE.md](OUT-OF-SCOPE.md))." | `Apply/Draft` (kind `rejectEnhancement`, file `out-of-scope.md`, var `outOfScopeFile`) + `Apply/Publish` | agent work |
| 33 | "`needs-triage`: apply the role. Optional comment if there's partial progress." | `Apply/Outcome` → `progress` (direction notes given: `Draft` + `Publish`) or `roleOnly` (`Publish` only) | decision + agent work |
| 34 | "Every comment or issue posted to the issue tracker during triage **must** start with this disclaimer" | `Apply/CheckDraft` (code check, bounded loop back to `Draft`, 3 tries then `failed`) | decision from data (loop) |
| 35 | "Every triaged issue should carry exactly one category role and one state role." / "The actual label strings … may differ. The mapping should have been provided to you." | `Apply/Publish` (labels from the tracker config's mapping) | agent work (outside action on the tracker) |
| 36 | "If not, tell the user to run `/setup-matt-pocock-skills`." | `Interpret` (var `mapped`, file `notice.md` with the instruction) → `Route` event `noMapping` → end `noMapping` | agent work (an output) + decision |
| 37 | "Quick state override. If the maintainer says "move #42 to ready-for-agent", trust them and apply the role directly." | `Override/PlanOverride` | agent work (file `plan.md`) |
| 38 | "Confirm what you're about to do (role changes, comment, close), then act." | `Override/ConfirmOverride` | person's step (form `confirm`, or `confirmBrief` for ready-for-agent) |
| 39 | "Skip grilling." | `Override` has no grill states | (order) |
| 40 | "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief." | `Override/ConfirmOverride` form `confirmBrief` (field `writeBrief`) | person's step |
| 41 | "For a PR, the same states read against the attached code: `ready-for-agent` means a brief is attached …; `ready-for-human` means it's ready for a human to merge." | `Apply/Draft` prompt (input `kind`) | agent work |
| 42 | "State transitions: an unlabeled issue normally goes to `needs-triage` first; … `needs-info` returns to `needs-triage` once the reporter replies. The maintainer can override at any time" | `Item/Assess` (judges `unusual` against these) | agent work (order) |
| 43 | Roles list (`bug`, `enhancement`; 5 state roles) | enums of the forms `direction`, `reconsider`, `request` | (data) |
| 44 | "Reference docs: AGENT-BRIEF.md, OUT-OF-SCOPE.md" | parameters `agentBriefDoc`, `outOfScopeDoc` (documents we do not have) | start parameters |
| 45 | "This was generated by AI during triage." (the disclaimer text) | constant in `CheckDraft` and the `Draft` prompt | (data) |
| 46 | `disable-model-invocation: true` (frontmatter) | out of scope (the skill's own runtime) | out of scope |

## Ends

| End (root event) | Reached by |
|---|---|
| `shown` | `Survey/Pick` answered "done" (attention list or ready list shown, nothing picked) |
| `readyForAgent` | `Apply/Publish` with `finalState` = ready-for-agent (via triage, or via override with or without brief) |
| `readyForHuman` | `Apply/Publish` with ready-for-human |
| `needsInfo` | `Apply/Publish` with needs-info |
| `wontfix` | `Apply/Publish` with wontfix (implemented, rejected bug, rejected enhancement) |
| `needsTriage` | `Apply/Publish` with needs-triage (progress comment or role only) |
| `noMapping` | `Interpret` finds no label mapping in the tracker config (`notice.md` tells the user to run `/setup-matt-pocock-skills`); `Route` ends |
| `cancelled` | any form declined (`request`, `pick`, `direction`, `reconsider`, `answers`, `confirm`, `confirmBrief`), or "cancel" chosen in `direction` / `confirm` |
| `failed` | an agent fails (`Interpret`, `Query`, `Assess`, `Verify`, `Questions`, `Draft`, `Publish`, `PlanOverride`; `Questions` timing out goes to `Answer`, `Draft` timing out goes to `CheckDraft`), or the disclaimer check fails 3 times |

## Loops

| Loop | Way out |
|---|---|
| `Item/Questions` → `Item/Answer` → `Item/Questions` (grill, one round at a time) | `Questions` says the request is shaped, or the maintainer answers "enough", or declines |
| `Apply/CheckDraft` → `Apply/Draft` (comment does not start with the disclaimer) | the disclaimer is there, or `failed` after 3 drafts |

## Outside resources

| Resource | How | Fake |
|---|---|---|
| The issue tracker (issues, PRs, labels, comments, close) and its config (label mapping, PRs in scope, who is external) | parameter `tracker` (a folder); agents read and write it with `Bash`/`Read`/`Write` | `fixtures/tracker/` built by `fixtures/setup.sh` from `processes/Triage/scripted/tracker.json` (`config.json`, `issues/<n>.json`) |
| The codebase (domain glossary, ADRs, `.out-of-scope/`, code, tests) | parameter `repo` (a folder) | `fixtures/repo/` (`GLOSSARY.md`, `docs/adr/`, `.out-of-scope/`, `src/`, `test.sh`) |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md (linked, not given) | parameters `agentBriefDoc`, `outOfScopeDoc` (paths); when missing, the prompts' fallback structure | not given in the paths (fallback used) |
| Skills "grilling" and "domain-modeling" | named in the `Questions` prompt | the stand-in |
| Posting a comment, applying labels, closing, writing `.out-of-scope/` | `Apply/Publish` agent on `tracker`/`repo` | fixtures; the stand-in records `actions.md` |
| `/setup-matt-pocock-skills` | told to the user (`notice.md`), never run | — |

## Goals

`Triage` outcome: "The request is served: a list shown, or one issue or PR carries one category role and one state role with the outcome's comment posted, or nothing changed because the maintainer cancelled."
- a list shown → `Survey` (`Query` writes `survey.md`, `Pick` closes it)
- one category role and one state role → `Item` (`Direct`/`Reconsider` fix `category`, `finalState`) or `Override` (`ConfirmOverride`), then `Apply/Publish`
- the outcome's comment posted → `Apply` (`Outcome`, `Draft`, `CheckDraft`, `Publish`)
- the request's kind is known, or the missing label mapping reported → `Interpret`, `Route`
- cancelled → every form's decline (`Request`, `Pick`, `Direct`, …)

`Survey` outcome: "survey.md lists the requested items with counts, and the maintainer picked one or none."
- survey.md with counts → `Query`; picked or none → `Pick`

`Item` outcome: "The item's category and final state are decided, with the evidence (context, recommendation, verification, grilling) written."
- context and recommendation → `Assess`; decision → `Direct`; verification → `NeedVerify`, `Verify`, `Reconsider`; grilling → `NeedGrill`, `Questions`, `Answer`; one exit → `Decided`

`Override` outcome: "The maintainer confirmed the role change (and whether to write a brief) or cancelled."
- plan → `PlanOverride`; confirmation → `ConfirmOverride`

`Apply` outcome: "The tracker shows the item with its category and state roles and, when the outcome has one, a comment that starts with the disclaimer; a closed wontfix; a rejected enhancement written to `.out-of-scope/`."
- which comment → `Outcome`; comment → `Draft`; disclaimer → `CheckDraft`; labels/comment/close/out-of-scope on the tracker → `Publish`
