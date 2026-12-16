# MAPPING — Triage skill → process `Triage`

Source: `evals/scenarios/s3-triage-skill/source.md` (an agent skill, `/triage`, started with words).
One process, `Triage`. The skill is started with a request in natural language: start parameter `request`.

## Outside resources

| Source assumes | In the run | Fake |
| --- | --- | --- |
| "the project issue tracker" (issues, PRs, labels, comments, close) | parameter `tracker`: a folder with a CLI `tracker.mjs` (`list`, `show`, `label`, `comment`, `close`) that keeps `log.jsonl` | `fixtures/tracker/` built by `setup.sh` from `processes/Triage/scripted/tracker.json` |
| "the issue-tracker config" (PRs in scope, who counts as external) | `config.json` inside the tracker folder (read through `tracker.mjs config`) | same fake |
| "the codebase", domain glossary, ADRs, `.out-of-scope/*.md` | parameter `repo`: a git repository | `fixtures/repo/` (git init in `setup.sh`) |
| "The mapping [canonical role → label string] should have been provided to you" | parameter `labels` (text, `role=label` per line) | given in path params |
| AGENT-BRIEF.md (linked, not given) | parameter `briefGuide` (path), a step works from it | `fixtures/docs/AGENT-BRIEF.md`, a short fake written from what the source says |
| OUT-OF-SCOPE.md (linked, not given) | parameter `scopeGuide` (path) | `fixtures/docs/OUT-OF-SCOPE.md` |
| Skills "grilling" and "domain-modeling" | agent work whose prompt names them (tools include `Skill`), with how to grill when not installed | — |

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 1 | "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `Setup` (data decision on `labels`: `given`/`missing`) → `AskLabels` (form, the notice in its message; decline → end `unconfigured`) | decision + person's step |
| 2 | "The maintainer invokes `/triage` and describes what they want in natural language. Interpret the request and act." | `Interpret` (agent: `mode`, `item`, `target`; its trigger routes by mode) | agent work + router |
| 2a | (engine) a request `Interpret` cannot map to a mode | `AskRequest` (form, asked until usable; decline → `cancelled`) | person's step, loop |
| 3 | "Resolve a bare `#42` to an issue or PR per the tracker config." | `Interpret` checklist (`item` is a number) + `Gather`/`Plan` report `kind` (issue/pr) | agent work |
| 4 | "Show what needs attention: Query the issue tracker and present three buckets, oldest first: Unlabeled; needs-triage; needs-info with reporter activity since the last triage notes" | `Attention/ListAttention` (agent: `attention.md`, three buckets) | agent work |
| 4a | "When PRs are in scope, include external PRs in these buckets and tag each line `[PR]` or `[issue]`. Discovery surfaces only external PRs" | `ListAttention` checklist | agent work |
| 4b | "Show counts and a one-line summary per item." | `ListAttention` checklist (`attention.md`) | agent work |
| 4c | "Let the maintainer pick." | `Attention/PickItem` (form showing `attention.md`; a pick → `Assess`; none/decline → end `shown`) | person's step |
| 5 | "What's ready for agents to pick up?" (an invocation example, no section of its own) | `Query` (agent: `answer.md`, items matching the question) → end `answered` | agent work |
| 6 | "Gather context. Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too)." | `Assess/Gather` (agent: `context.md` `## Item`) | agent work |
| 6a | "Parse any prior triage notes so you don't re-ask resolved questions." / "Resuming a previous session: … check whether the reporter has answered … present an updated picture" | `Gather` checklist (`context.md` `## Prior triage notes`, var `replied`) shown in `Direction` via `recommendation.md` | agent work |
| 6b | "Explore the codebase using the project's domain glossary, respecting ADRs" | `Gather` checklist | agent work |
| 6c | "(a) redundancy: search … by domain concept … and report where you looked. If found, it's an already-implemented wontfix" | `Gather` checklist (`context.md` `## Redundancy`, var `implementedAt`) | agent work |
| 6d | "(b) prior rejection: read `.out-of-scope/*.md` and surface any that resembles this request" | `Gather` checklist (`context.md` `## Prior rejection`) | agent work |
| 7 | "Every triaged issue should carry exactly one category role and one state role. If state roles conflict, flag it and ask the maintainer before doing anything else." | `Assess/Roles` (data decision on `currentState`) → `Assess/AskConflict` (form) | decision + person's step |
| 8 | "Recommend. Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary … (including whether it's already implemented)." | `Assess/Recommend` (agent: `recommendation.md`, vars `recCategory`, `recState`) | agent work |
| 8a | "Wait for direction." | `Assess/Direction` (form showing `recommendation.md`) | person's step |
| 9 | "Verify the claim. … For a bug, reproduce it … For a PR, confirm the diff does what it claims: check it out, run the relevant tests" | `Assess/Verify` (agent: `verify.md`, var `verification`) | agent work |
| 9a | "Report what happened: confirmed (with code path), failed, or insufficient detail (a strong needs-info signal)." | `verify.md` shown in `Assess/Settle` (form: final category/state, grill?) | output + person's step |
| 10 | "State transitions: unlabeled → needs-triage first; from there to needs-info, ready-for-agent, ready-for-human, or wontfix. needs-info returns to needs-triage once the reporter replies. The maintainer can override at any time; flag transitions that look unusual and ask before proceeding." | `Assess/Usual` (data decision, (engine)) → `Assess/ConfirmUnusual` (approval; reject → back to `Settle`) | decision + person's step, loop |
| 11 | "Grill (if needed). If the request needs fleshing out, call the Skill tool twice, for "grilling" and "domain-modeling", and grill it into shape a round of questions at a time, sharpening domain terms and updating GLOSSARY.md/ADRs inline" | `Assess/GrillRound` (agent, tools incl. `Skill`; `grill.md`, vars `questions`, `established`; GLOSSARY/ADRs in `repo`) ↔ `Assess/GrillAnswers` (form) | agent work + person's step, loop |
| 12 | "Apply the outcome" (which comment) | `Assess/Outcome` (data decision: sets `commentKind`, `draft`/`apply`) | decision |
| 12a | "ready-for-agent: post an agent brief comment (AGENT-BRIEF.md)" | `Draft` (agent: `comment.md`, kind `brief`) → `Post` | agent work |
| 12b | "ready-for-human: same structure as an agent brief, but note why it can't be delegated" | `Draft` (kind `humanBrief`) → `Post` | agent work |
| 12c | "needs-info: post triage notes (template below)" + "Capture everything resolved during grilling under established so far … Questions must be specific and actionable" | `Draft` (kind `notes`) → `Post` | agent work |
| 12d | "wontfix, close the issue … Already implemented: point to where it lives; do not write to `.out-of-scope/`" | `Draft` (kind `implemented`) → `Post` (close) | agent work |
| 12e | "Rejected (bug): give a polite explanation, then close." | `Draft` (kind `rejectBug`) → `Post` (close) | agent work |
| 12f | "Rejected (enhancement): write to `.out-of-scope/`, link to it from a comment, then close" | `Draft` (kind `rejectEnhancement`: `comment.md` + `outofscope.md`) → `Post` (writes `repo/.out-of-scope/<slug>.md`, close) | agent work |
| 12g | "needs-triage: apply the role. Optional comment if there's partial progress." | `Outcome` → `Post` without a comment (the optional comment left out: RESULT.md) | decision |
| 13 | "Every comment or issue posted … must start with this disclaimer" | `Draft`'s trigger checks `comment.md` (bounded send-back, `checkFailed` on the 3rd) | check, loop |
| 14 | Applying roles, posting, closing in the tracker | `Post` (agent with `Bash`: one category + one state role, comment, close; `posted.md`, var `applied`) | agent work (outside effect) |
| 15 | "Quick state override: If the maintainer says "move #42 to ready-for-agent", trust them and apply the role directly." | `Override` composite | — |
| 15a | "Confirm what you're about to do (role changes, comment, close), then act." | `Override/Plan` (agent: `plan.md`) → `Override/ConfirmOverride` (form showing `plan.md`) | agent work + person's step |
| 15b | "Skip grilling." | `Override` has no grilling (structure) | — |
| 15c | "If moving to ready-for-agent without a grilling session, ask whether they want to write an agent brief." | `ConfirmOverride` field `brief` → `Override/OverrideRoute` (data decision) → `Draft` (kind `brief`) or `Post` | person's step + decision |
| 15d | "flag transitions that look unusual and ask before proceeding" (override) | `Plan` writes an `Unusual:` line in `plan.md`; the confirmation form is the ask | agent work |
| 16 | "For a PR, the same states read against the attached code" | prompts of `Recommend`, `Draft` (kind `pr`) | checklist |
| 17 | "Every comment or issue posted …" — "or issue": the skill never says to post a new issue | `out of scope` (no step creates issues) | — |
| 18 | "The actual label strings used in the issue tracker may differ." | `Gather`, `Plan`, `Post` translate through `labels` | checklist |
| 19 | needs-info "waiting on reporter for more information" / "returns to needs-triage once the reporter replies" | `out of run`: the run ends `needsInfo`; the reply is seen by the next run (`Gather` var `replied`, `Usual` treats needs-info with a reply as needs-triage) | end |

## Done-when list (checked by triggers)

| Done when | Item kind | Checked by |
| --- | --- | --- |
| `labels` mapping given | run | `Setup` / `AskLabels` triggers |
| request mapped to a mode; triage/override name an item number; override names a canonical state role | request | `Interpret` trigger (fails at once otherwise) |
| `attention.md` has the three buckets | attention list | `ListAttention` trigger (`## Unlabeled`, `## needs-triage`, `## needs-info`) |
| `context.md` has `## Item`, `## Redundancy`, `## Prior rejection`; `kind` is issue/pr; `currentState` is a state role, `unlabeled` or `conflict` | issue and PR alike | `Gather` trigger |
| recommendation names a category (bug/enhancement) and a state role | issue and PR alike | `Recommend` trigger (fails at once) |
| verification is confirmed / failed / insufficient | issue and PR alike | `Verify` trigger |
| comment starts with the disclaimer; notes carry `## Triage Notes`; rejected enhancement links `.out-of-scope/` and has `outofscope.md` | every comment | `Draft` trigger |
| exactly the chosen state role and the category applied; closed iff wontfix; comment posted iff drafted | every item | `Post` trigger (fails at once) |

## Ends

| End | Required by the source | Routes into it |
| --- | --- | --- |
| `readyForAgent` | an agent brief comment posted (or, by override, the maintainer declined the brief), labels category + ready-for-agent | `Post` (Assess and Override) |
| `readyForHuman` | brief-structured comment noting why it can't be delegated (triage); labels | `Post` |
| `needsInfo` | triage notes comment posted (template), labels | `Post` |
| `wontfix` | closed, with the comment by why (implemented: where it lives, no `.out-of-scope/` write; rejected bug: polite; rejected enhancement: `.out-of-scope/` file + link) | `Post` |
| `needsTriage` | role applied (comment optional, none) | `Post` |
| `shown` | three buckets shown, maintainer picked nothing | `PickItem` |
| `answered` | the answer to a query request | `Query` |
| `unconfigured` | no label mapping, the user told to run `/setup-matt-pocock-skills` | `AskLabels` decline |
| `cancelled` | nothing changed in the tracker | `AskRequest`, `AskConflict`, `Direction`, `Settle`, `ConfirmOverride` declines; override `cancel` choice |
| `checkFailed` | (engine) disclaimer check failed 3 times; nothing posted | `Draft` |
| `failed` | (engine) an agent failed (item not found, bad output) | every agent state |

## Loops

| Loop | Driven by | Bound |
| --- | --- | --- |
| `Interpret` → `AskRequest` → `Interpret` (request not understood) | person | unbounded (a person's loop) |
| `Settle` → `Usual` → `ConfirmUnusual` reject → `Settle` | person | unbounded |
| `GrillRound` ↔ `GrillAnswers` ("a round of questions at a time") | person (enough / blank answers ends it) and agent (no more questions) | unbounded |
| `Draft` → `Draft` (disclaimer check) | none | 3 tries → `checkFailed` |

## People

| Person | Asking states |
| --- | --- |
| maintainer (the user) | `AskLabels`, `AskRequest`, `PickItem`, `AskConflict`, `Direction`, `Settle`, `ConfirmUnusual`, `GrillAnswers`, `ConfirmOverride` |
| reporter | `out of run`: ends `needsInfo` (questions in the comment); the next run sees the reply |

## Goals

Root `Triage` outcome: "The request is answered: a list shown, a query answered, or one item carries one category and one state role in the tracker with the comment its state needs."
- a list shown → `Attention` (`ListAttention`, `PickItem`)
- a query answered → `Query`
- the request understood → `Interpret`, `AskRequest`; labels known → `Setup`, `AskLabels`
- one category + one state role decided → `Assess` or `Override`
- the comment its state needs → `Draft`
- applied in the tracker → `Post`

`Attention` outcome: "attention.md lists the three buckets and the maintainer picked an item or none."
- three buckets → `ListAttention`; pick → `PickItem`

`Assess` outcome: "The item has a confirmed category and state, verified, grilled if asked, and a comment kind."
- context and redundancy/rejection → `Gather`; one state role → `Roles`, `AskConflict`
- recommendation → `Recommend`; direction → `Direction`
- verification → `Verify`; final choice → `Settle`
- usual transition or confirmed → `Usual`, `ConfirmUnusual`
- shaped request → `GrillRound`, `GrillAnswers`
- comment kind → `Outcome`

`Override` outcome: "The maintainer confirmed the role change (and brief or not) or cancelled."
- what will change → `Plan`; confirmation → `ConfirmOverride`; comment kind → `OverrideRoute`
