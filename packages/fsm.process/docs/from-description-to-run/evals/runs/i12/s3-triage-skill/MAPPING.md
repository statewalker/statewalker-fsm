# MAPPING: the `triage` skill → process `IssueTriage`

Source: `scenarios/s3-triage-skill/source.md` (an agent skill, `/triage`). One process, `IssueTriage`; its
composites are `Queue` (show what needs attention, what is ready), `TriageItem` (the five steps for one
issue or PR), `Override` (quick state override) and `Apply` (the outcome every route shares: draft the
comment, post it, set the roles).

Outside resources: the issue tracker (start parameter `tracker`, a folder; fake: `fixtures/tracker`,
with a small command line `node <tracker>/bin/tracker.mjs list|show|label|comment|close` logging every
write to `tracker/log.jsonl`), the codebase (`repo`; fake: `fixtures/repo`, a git repository with a PR
branch, `GLOSSARY.md`, `docs/adr/`, `.out-of-scope/`, tests), the label mapping (`labels`), and the two
linked documents the source lacks, which steps work from: `AGENT-BRIEF.md` (`briefGuide`) and
`OUT-OF-SCOPE.md` (`outOfScopeGuide`), short fakes in `fixtures/docs/` written from what the source says
of them.

## Stages

| # | source (quoted) | state | kind | notes |
| --- | --- | --- | --- | --- |
| 1 | "The maintainer invokes `/triage` and describes what they want in natural language. Interpret the request and act." | `request` start parameter; `Interpret` | agent (router) | outputs `mode` (attention, triage, override, ready, unknown), `item`, `target`; the four example requests are the four modes |
| 2 | "Resolve a bare `#42` to an issue or PR per the tracker config." | `Interpret` (item as `#42`), `Gather` (kind `issue`/`pr`) | agent | the tracker config is `tracker/config.json` |
| 3 | "These are canonical role names. The actual label strings … may differ. The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `CheckLabels` → `AskLabels` | decision + person's step | a notice whose value later steps need (patterns.md): start parameter `labels`; missing → a form with the notice in its message; decline → end `unconfigured` |
| 4 | (engine) the request is none of the four | `Route:unclear` → end `unclear` | decision | the source is silent on a request it cannot interpret; one new end |
| 5 | "Query the issue tracker and present three buckets, oldest first: Unlabeled; `needs-triage`; `needs-info` with reporter activity since the last triage notes" | `Queue/Query` (mode `attention`) | agent | checklist in the prompt; `queue.md` holds the three bucket headings |
| 6 | "When PRs are in scope, include external PRs in these buckets and tag each line `[PR]` or `[issue]`. Discovery surfaces only external PRs" | `Queue/Query` | agent | the fake holds an external PR (#7) and a collaborator's PR (#9); checked in `files` |
| 7 | "Show counts and a one-line summary per item." | `Queue/Query` | agent | each bucket heading carries its count `(n)` |
| 8 | "Let the maintainer pick." | `Queue/Pick` | person's step | form `pick` showing `queue.md`; an item not in `items` is asked again (loop: asked until given); decline → end `presented` (the source's end that fits: the list was shown, nothing picked) |
| 9 | "What's ready for agents to pick up?" | `Queue/Query` (mode `ready`) → end `listed` | agent | `queue.md` with heading `## ready-for-agent` |
| 10 | "Gather context. Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too). Parse any prior triage notes … Explore the codebase using the project's domain glossary, respecting ADRs … (a) redundancy … report where you looked … (b) prior rejection: read `.out-of-scope/*.md`" | `TriageItem/Gather` | agent | checklist; `context.md` headings `## The item`, `## Prior triage notes`, `## Redundancy check`, `## Prior rejections`; `implementedAt` carries "already implemented" to step 5 |
| 11 | "If found, it's an already-implemented `wontfix` (step 5)." | `implementedAt` → `Apply/Compose` (action `implemented`) when the state chosen is `wontfix` | data | the maintainer still directs (step 2 waits for direction) |
| 12 | "Every triaged issue should carry exactly one category role and one state role. If state roles conflict, flag it and ask the maintainer before doing anything else." | `Gather:conflict` → `TriageItem/AskConflict` | agent decision + person's step | `stateRoles` (the state roles the item carries); more than one → form; decline → end `cancelled` (nothing may be done before the answer); Post removes the other state roles |
| 13 | "Recommend. Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary … (including whether it's already implemented). Wait for direction." | `TriageItem/Recommend` → `TriageItem/Direction` | agent → person's step | report for a person who decides: the form shows `recommendation.md`; decline → `declined` (see Declines) |
| 14 | "Verify the claim. Before any grilling … For a bug, reproduce it … For a PR, confirm the diff does what it claims: check it out, run the relevant tests … Report what happened: confirmed (with code path), failed, or insufficient detail" | `TriageItem/Verify` → `TriageItem/Decide` | agent → person's step | a report after the person decided: second form `decide`, the direction as `default` (patterns.md); `verification` ∈ confirmed, failed, insufficient |
| 15 | "Grill (if needed). If the request needs fleshing out, call the Skill tool twice, for 'grilling' and 'domain-modeling', and grill it into shape a round of questions at a time, … updating `GLOSSARY.md`/ADRs inline" | `TriageItem/Grill` | agent asking a person mid-turn (`ask`) | "if needed": the `grill` field of `decide`, its default the recommendation's `needsGrilling`; the skills are named in the prompt with how to work without them; `GLOSSARY.md` an output file at its project path; ADRs out of run (no ADR is written by the stand-in; the prompt allows it in `grill.md`) |
| 16 | "a round of questions at a time" | `Grill` (`agent-ask-n`) | loop | the agent asks until the request is in shape; a decline of an ask ends grilling with what is established |
| 17 | "Apply the outcome" | `Apply/Compose` | decision | `action` from `targetState`, `targetCategory`, `implementedAt`, `writeBrief`, `declined`, `mode` |
| 18 | "`ready-for-agent`: post an agent brief comment (AGENT-BRIEF.md)" | `Apply/Draft` (action `brief`) → `Apply/Post` | agent → agent | brief headings from the guide fake: `## Summary`, `## Current behavior`, `## Desired behavior`, `## Acceptance criteria`, `## Out of scope` |
| 19 | "`ready-for-human`: same structure as an agent brief, but note why it can't be delegated" | `Draft` (action `humanBrief`) | agent | plus `## Why not delegated` |
| 20 | "`needs-info`: post triage notes (template below)" + "Needs-info template" + "Capture everything resolved during grilling under 'established so far'. Questions must be specific and actionable" | `Draft` (action `notes`) | agent | headings `## Triage Notes`, `**What we've established so far:**`, `**What we still need from you (@<reporter>):**`; reads `grill.md` when present; "specific and actionable" stays in the prompt (soft rule) |
| 21 | "For `wontfix`, close the issue, with the comment depending on why: Already implemented … Point to where it lives; do not write to `.out-of-scope/`" | `Draft` (action `implemented`), `Post` closes | agent | the comment names `implementedAt`; Post's `posted.outOfScope` must be empty |
| 22 | "Rejected (bug): give a polite explanation, then close." | `Draft` (action `rejectBug`), `Post` closes | agent | politeness stays in the prompt |
| 23 | "Rejected (enhancement): write to `.out-of-scope/`, link to it from a comment, then close (OUT-OF-SCOPE.md)." | `Draft` (action `rejectEnhancement`) writes `out-of-scope.md` + `oosSlug`; `Post` writes `<repo>/.out-of-scope/<slug>.md`, comments, closes | agent | the comment must contain `.out-of-scope/<slug>.md` |
| 24 | "`needs-triage`: apply the role. Optional comment if there's partial progress." | `Compose` → `Draft` (action `progress`) after a triage that got to `Decide`; `labels` only on a decline | decision | reading of "partial progress": a verification was reported |
| 25 | "Every comment or issue posted to the issue tracker during triage must start with this disclaimer" | `Draft` trigger | check | first line of `comment.md` is the disclaimer; send back, bounded (3 tries, `checkFailed`); a rule no honest input breaks: the stand-in breaks it on #18 once and on #57 always |
| 26 | "Quick state override. If the maintainer says 'move #42 to ready-for-agent', trust them and apply the role directly. Confirm what you're about to do (role changes, comment, close), then act. Skip grilling." | `Override/Plan` → `Override/Confirm` → `Apply` | agent → person's step | `plan.md` headings `## Role changes`, `## Comment`, `## Close`; Confirm shows it; reject/decline → end `cancelled` |
| 27 | "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief." | `Confirm:askBrief` → `Override/AskBrief` | person's step | yes → action `brief`, no or declined → `labels` only (a decline goes on without that option) |
| 28 | "State transitions: … unlabeled → needs-triage; from there to needs-info, ready-for-agent, ready-for-human, or wontfix. needs-info returns to needs-triage … The maintainer can override at any time; flag transitions that look unusual and ask before proceeding." | `Override/Unusual` → `Override/FlagUnusual` | decision + approval | unusual = any move not in that table (reading in RESULT.md); approve sets `confirmed` and returns to `Unusual`; reject → `cancelled`. In `TriageItem` the maintainer chooses the state in `decide` from the table itself, so no flag there |
| 29 | "`needs-info` returns to `needs-triage` once the reporter replies." / "Resuming a previous session: If prior triage notes exist … read them, check whether the reporter has answered any outstanding questions, and present an updated picture before continuing. Don't re-ask resolved questions." | `Gather` (`## Prior triage notes`), `Recommend` | agent | the run stops at `needsInfo` (out of run: the reporter); a later run resumes from the tracker (item #40 in the fake) |
| 30 | "For a PR, the same states read against the attached code: `ready-for-agent` means a brief is attached and an agent should take the next step on the diff; `ready-for-human` means it's ready for a human to merge." | prompts of `Recommend`, `Draft` | agent | variant: PR #7, checked out from branch `pr/7` and tested in `Verify` |
| 31 | "Post" (the outside act of step 5) | `Apply/Post` | agent | sets the category and state labels (actual strings from `labels`, removing other state labels), posts `comment.md`, closes for wontfix, writes the out-of-scope entry; check fails at once (`checkFailed`) with what the tracker holds in `posted` |

## Moved or left out

- "disable-model-invocation: true", the frontmatter: out of scope (the source's runtime).
- "Reference docs" list: the two documents become start parameters (`briefGuide`, `outOfScopeGuide`) with fakes.
- "(see the issue-tracker config)", "the tracker config defines who counts as external": `tracker/config.json` (`prsInScope`, `collaborators`), read by agents.
- "Show me anything that needs my attention", "Let's look at #42", "Move #42 to ready-for-agent", "What's ready for agents to pick up?": the four modes of `Interpret`.
- "oldest first": the order inside `queue.md` (prompt).
- "This filter is discovery-only; an explicitly named PR is always triaged regardless of author": `Gather` has no author filter (prompt).
- "Explore the codebase using the project's domain glossary, respecting ADRs in the area": `Gather`'s prompt.
- "A confirmed verification makes a much stronger agent brief": `Draft` reads `verify.md`.
- "updating `GLOSSARY.md`/ADRs inline as decisions land": GLOSSARY.md is an output file of `Grill`; ADRs are written into `grill.md` as proposals (an ADR file at a computed path would need a code state; left out, listed in RESULT.md).

## Each "otherwise" / "if not"

- Label mapping not provided → `AskLabels` (decline → `unconfigured`).
- No state-role conflict → straight to `Recommend`.
- Redundancy not found → `implementedAt: ""`; a `wontfix` then is a rejection, by category.
- Grilling not needed → `Decide:apply` straight to `Apply`.
- Override not to `ready-for-agent` → no brief question.
- Transition not unusual → no flag.
- PRs not in scope (config) → `Query` lists issues only (prompt; the fake has them in scope).

## Ends

| end | route(s) into it | what the source requires of it, checked |
| --- | --- | --- |
| `readyForAgent` | Apply/Post | category + `ready-for-agent` labels; a brief comment with the disclaimer (except an override where the brief was refused) |
| `readyForHuman` | Apply/Post | labels; brief + `## Why not delegated` |
| `needsInfo` | Apply/Post | labels; triage notes from the template |
| `wontfix` | Apply/Post | labels; closed; comment by reason (implemented: names where; rejected enhancement: `.out-of-scope/<slug>.md` written and linked) |
| `needsTriage` | Apply/Post | labels; comment only with partial progress |
| `listed` | Queue/Query (ready) | `queue.md` lists ready-for-agent items |
| `presented` | Queue/Pick decline | `queue.md` with the three buckets |
| `unconfigured` | AskLabels decline | nothing posted |
| `unclear` | Route | nothing posted |
| `cancelled` | AskConflict decline, FlagUnusual reject/decline, Confirm reject/decline | nothing posted |
| `checkFailed` | Draft bound (3 tries), Post mismatch | `posted` says what the tracker holds |
| `failed` / `timedOut` | any agent state failing or timing out | engine |

## Loops

- `Queue/Pick` → `Pick` on an item not listed (asked until given; person-driven, unbounded).
- `Override/FlagUnusual:confirmed` → `Override/Unusual` (once: `confirmed` makes it usual).
- `Apply/Draft` → `Draft` on a failed check (no person: bounded at 3 tries, then `checkFailed`).
- `Grill`'s rounds of questions (inside the agent, through `ask`).

## Persons

- The maintainer: every form (`AskLabels`, `Pick`, `AskConflict`, `Direction`, `Decide`, `FlagUnusual`, `Confirm`, `AskBrief`, Grill's asks).
- The reporter: out of run; the run stops at `needsInfo` to wait for them (resumed by a new run, row 29).
- "the user" of the skill = the maintainer.

## Goals

Root outcome: "The request is answered: a queue is shown, or the item carries exactly one category role and one state role, with the comment its state needs posted, starting with the disclaimer."

- "a queue is shown" → `Queue` (Query, Pick).
- "the item carries exactly one category and one state role" → `Apply/Post` (fed by `TriageItem` or `Override`, which choose them).
- "with the comment its state needs" → `Apply/Compose` (which comment), `Apply/Draft` (writes it).
- "starting with the disclaimer" → `Apply/Draft`'s check.
- `Interpret`, `CheckLabels`, `AskLabels`, `Route` serve "the request is answered" (which request, with which labels).

`Queue` outcome: "queue.md lists the items asked for, and for attention the maintainer picked one or none." → Query (list), Pick (choice).

`TriageItem` outcome: "targetState and targetCategory hold the maintainer's choice, with context.md, recommendation.md, verify.md (and grill.md when grilled) behind it." → Gather (context.md, stateRoles, implementedAt), AskConflict (keptState), Recommend (recommendation.md), Direction (directed*), Verify (verify.md), Decide (target*, grill), Grill (grill.md).

`Override` outcome: "targetState is the maintainer's target, confirmed, with plan.md and the brief choice." → Plan (plan.md, currentState), Unusual + FlagUnusual (confirmed), Confirm (target*), AskBrief (writeBrief).

`Apply` outcome: "The tracker holds the labels, the comment and the close the action needs." → Compose (action), Draft (comment.md, out-of-scope.md), Post (posted).
