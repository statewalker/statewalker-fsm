# MAPPING: triage skill → process `Triage`

Source: `evals/scenarios/s3-triage-skill/source.md` (an agent skill, `/triage`). One process `Triage`
(no children: nothing in the source runs per item at the same time).

Start parameters: `request` (the maintainer's words), `repo` (the codebase: a fake git repository),
`labels` (the role → label-string mapping, an object), `skillDocs` (folder holding the linked
`AGENT-BRIEF.md` and `OUT-OF-SCOPE.md`, which the source links but does not give: short fakes).
The issue tracker is the `tracker` command (a fake on the run's PATH, `fixtures/bin/tracker`).

## Stages

| # | Source (quoted) | State | Kind | Notes |
|---|---|---|---|---|
| 1 | "The maintainer invokes `/triage` and describes what they want in natural language. Interpret the request and act." | parameter `request`; `Interpret` | agent (router) | Router (patterns.md, "One request, several kinds of work"): an agent classifies `request` into `mode` attention / triage / override, the item `issue`, the `target` state of an override. Events `attention`, `triage`, `override`. |
| 2 | Examples "Show me anything that needs my attention", "Let's look at #42", "Move #42 to ready-for-agent", "What's ready for agents to pick up?" | `Interpret` | agent | The first three are the three modes. "What's ready for agents to pick up?" is a listing query: mode `attention`, its agent answering the request (listing what the request asks for) inside the same buckets report. Decision recorded in RESULT.md. |
| 3 | "These are canonical role names. The actual label strings … may differ. The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `CheckLabels` (data) → `AskLabels` (form) | decision + person | patterns.md "A notice that does not stop the work": `labels` is a start parameter; `CheckLabels` routes `given` / `missing`; `AskLabels` asks the seven label strings, its message telling the maintainer to run `/setup-matt-pocock-skills`; decline → end `unconfigured`. Placed first: every mode reads or writes labels, and no earlier check fails without asking anyone. |
| 4 | "If this repo treats external pull requests as a request surface (see the issue-tracker config), triage covers them too" | prompts of `List`, `Inspect` | agent | The tracker config is `docs/agents/issue-tracker.md` in `repo` (fake says PRs are in scope and names the collaborators). |
| 5 | "Resolve a bare `#42` to an issue or PR per the tracker config." | `Inspect` | agent | Output `kind` issue / pr. |
| 6 | "Every comment or issue posted … **must** start with this disclaimer" | `Draft` (writes), its trigger (checks), `Post` (posts only `comment.md`) | agent + check | Checked before the effect: Draft's trigger checks the first line of `comment.md`; a miss sends Draft back (bounded: `tries`, third miss → `checkFailed`). Post posts the checked file unchanged. |
| 7 | Reference docs AGENT-BRIEF.md, OUT-OF-SCOPE.md | parameter `skillDocs` | context | Linked documents we lack: the brief-writing and out-of-scope steps work from them, so they are a start parameter with short fakes `fixtures/skill/AGENT-BRIEF.md`, `fixtures/skill/OUT-OF-SCOPE.md`. |
| 8 | Roles: category `bug`, `enhancement`; states `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix` | variable `decision` `{category, state}`; `labels` | values | The enums of `Direction`, `Confirm`, `AskConflict`, `Interpret`'s target. |
| 9 | "For a PR … `ready-for-agent` means a brief is attached and an agent should take the next step on the diff; `ready-for-human` means it's ready for a human to merge." | prompts of `Draft` (PR variant) | agent | Variant: `kind` pr. Path `pr-grill-human`. |
| 10 | "Every triaged issue should carry exactly one category role and one state role." | `Plan` (code) + `Post` (agent) | code + agent | Plan lists the label changes: add the decided category and state labels, remove every other category / state label; Post applies them. Override keeps the item's category (it names none). |
| 11 | "If state roles conflict, flag it and ask the maintainer before doing anything else." | `Inspect` event `conflict` → `AskConflict` (form) | agent + person | Inspect (the first step reading the item) returns its state roles; its trigger sends `conflict` when more than one. AskConflict asks which state holds; decline → `cancelled`. Shared by triage and override (both read the item through Inspect). |
| 12 | "State transitions: an unlabeled issue normally goes to `needs-triage` first; from there … `needs-info` returns to `needs-triage` once the reporter replies." | `CheckSessionMove`, `CheckOverrideMove` (data) | decision | (engine) the normal machine, read by the unusual-move check. |
| 13 | "The maintainer can override at any time; flag transitions that look unusual and ask before proceeding." | `CheckSessionMove` → `ConfirmSessionMove`; `CheckOverrideMove` → `ConfirmOverrideMove` | decision + approval form | patterns.md "Something unusual to confirm" / "Rules at any time": a data decision after every state that sets the applied target (`Confirm` in a session, `Interpret` in an override, through `RouteMode`), guarding every route into `Apply`. "Unusual" read as: leaving `ready-for-agent`, `ready-for-human` or `wontfix` for another state (a done item reopened). Unlabeled counts as `needs-triage` (the session is its evaluation). Approve sets `moveConfirmed`, the decision reads it on its next visit; reject in a session returns to `Confirm` with the reason; reject in an override (no earlier choice to return to) → `cancelled`. `Direction`'s choice is provisional (it is confirmed or changed at `Confirm`), so the check sits after `Confirm`. |
| 14 | "Query the issue tracker and present three buckets, oldest first: Unlabeled; `needs-triage`; `needs-info` with reporter activity since the last triage notes" | `List` | agent | Writes `attention.md`, three bucket headings with counts, one line per item, oldest first; output `items` (the refs listed). |
| 15 | "When PRs are in scope, include external PRs … tag each line `[PR]` or `[issue]`. Discovery surfaces only *external* PRs … an explicitly named PR is always triaged regardless of author." | `List` (filter), `Inspect` (no filter) | agent | Path `attention-none` checks `[PR] #8` listed, collaborator PR `#7` absent; path `pr-grill-human` triages collaborator PR #7 named explicitly. |
| 16 | "Show counts and a one-line summary per item. Let the maintainer pick." | `Pick` (form showing `attention.md`) | person | Answer → triage of the picked item (`picked` → `Inspect`). An item not in the list is re-asked (asked until given: loop `Pick` → `Pick`). Decline (picks nothing) → end `shown` (the list was shown; nothing else to do). |
| 17 | "1. Gather context. Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too). Parse any prior triage notes so you don't re-ask resolved questions. Explore the codebase using the project's domain glossary, respecting ADRs" | `Gather` | agent | Checklist in `context.md`: `## Item`, `## Prior triage notes`, `## Redundancy check`, `## Prior rejections`. |
| 18 | "(a) redundancy: search for an existing implementation … by domain concept …, and report where you looked. If found, it's an already-implemented `wontfix` (step 5)." | `Gather` (`## Redundancy check` with a `Looked in:` line; output `implementedAt`) | agent | `implementedAt` (path or `""`) feeds Recommend and the wontfix-implemented comment (Draft's check: the comment names it). |
| 19 | "(b) prior rejection: read `.out-of-scope/*.md` and surface any that resembles this request." | `Gather` (`## Prior rejections`) | agent | |
| 20 | "2. Recommend. Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary … (including whether it's already implemented). Wait for direction." | `Recommend` (agent, `recommendation.md`) → `Direction` (form showing it) | agent + person | patterns.md "A report for a person who decides". Direction pre-filled with the recommendation; decline → `cancelled`. |
| 21 | "3. Verify the claim. Before any grilling … For a bug, reproduce it … For a PR, confirm the diff does what it claims: check it out, run the relevant tests … Report what happened: confirmed (with code path), failed, or insufficient detail (a strong `needs-info` signal)." | `Verify` (agent, `verify.md`, `verification`) → `Confirm` (form) | agent + person | Report after the person decided → a second form confirming or changing the choice, the earlier answer as default (patterns.md). `Confirm` also asks whether to grill. |
| 22 | "4. Grill (if needed). … call the Skill tool twice, for "grilling" and "domain-modeling", and grill it into shape a round of questions at a time, sharpening domain terms and updating `GLOSSARY.md`/ADRs inline" | `NeedGrill` (data on `grill`) → `Grill` (agent with `ask`, `Skill`, `Bash`) | decision + agent | "if needed": the maintainer says so at `Confirm` (boolean `grill`). The agent asks the maintainer through the engine's `ask` tool, a round at a time; it edits `GLOSSARY.md`/ADRs in `repo`; `grill.md` lists the decisions. Its prompt says how to work without the skills. A loop the agent drives (rounds of questions): ends when the agent is done. |
| 23 | "5. Apply the outcome" | `Apply` composite: `Plan` (code) → `Draft` (agent) → `Post` (agent) | code + agent | Outside effects: Draft writes, trigger checks, Post posts (patterns.md "Outside systems"). |
| 24 | "`ready-for-agent`: post an agent brief comment" | `Plan` action `brief` → `Draft` → `Post` | | Check: headings from the AGENT-BRIEF fake (`## Summary`, `## Acceptance criteria`). End `readyForAgent`. |
| 25 | "`ready-for-human`: same structure as an agent brief, but note why it can't be delegated" | action `humanBrief` | | Check: brief headings + `## Why this needs a human`. End `readyForHuman`. |
| 26 | "`needs-info`: post triage notes (template below)" + Needs-info template + "Capture everything resolved during grilling under "established so far" … Questions must be specific and actionable, not "please provide more info"." | action `needsInfo` | | Check: `## Triage Notes`, `**What we've established so far:**`, `**What we still need from you (@`, no "please provide more info". Grill decisions: Draft's input `grill.md`, prompt says to carry them over. End `needsInfo` (the reporter's reply starts the work anew: the run stops, patterns.md "A reply from someone outside the run"). |
| 27 | "For `wontfix`, close the issue, with the comment depending on why: Already implemented … Point to where it lives; do not write to `.out-of-scope/`" | state `wontfix-implemented`, action `wontfixImplemented` | | Reason folded into the state choice (patterns.md). Check: comment names `implementedAt`; `out-of-scope.md` not written; path checks no `.out-of-scope` op in the tracker log. End `wontfix`. |
| 28 | "Rejected (bug): give a polite explanation, then close." | `wontfix-rejected` + category bug → `wontfixBug` | | End `wontfix`. |
| 29 | "Rejected (enhancement): write to `.out-of-scope/`, link to it from a comment, then close" | `wontfix-rejected` + enhancement → `wontfixEnhancement` | | Draft writes `out-of-scope.md` and `outOfScopeSlug`; check: comment links `.out-of-scope/<slug>.md`; Post writes the file into `repo` and commits it. End `wontfix`. |
| 30 | "`needs-triage`: apply the role. Optional comment if there's partial progress." | action `progressNote` (grilled) / `roleOnly` | | "Partial progress" read as: a grilling session ran (its decisions are progress). End `needsTriage`. |
| 31 | "Quick state override: … trust them and apply the role directly. Confirm what you're about to do (role changes, comment, close), then act. Skip grilling." | `Override` composite: `CheckOverrideMove` → `ConfirmOverride` (form) | person | ConfirmOverride's message lists the role changes, comment and close (handler). Decline/reject → `cancelled`. Override to `wontfix` closes the item without a comment (no reason given: RESULT.md). |
| 32 | "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief." | `ConfirmOverride` field `writeBrief` | person | Only read when the target is `ready-for-agent`. Yes → action `brief` (Draft + Post), no → `roleOnly`. |
| 33 | "Resuming a previous session: If prior triage notes exist …, read them, check whether the reporter has answered any outstanding questions, and present an updated picture before continuing. Don't re-ask resolved questions." | `Gather` (`## Prior triage notes`), `Recommend` (`## Updated picture` when notes exist) | agent | Path `resume-needs-triage` (#15). |
| 34 | "`needs-info` returns to `needs-triage` once the reporter replies." | out of run | | The reply happens after the run ends at `needsInfo`; a later run (bucket 3 of the attention list) re-evaluates. |

### Ends

| End | Source | Required of it | Routes in |
|---|---|---|---|
| `readyForAgent` | step 5 ready-for-agent; override | labels set (category + `ready-for-agent`); a brief comment starting with the disclaimer (session always; override when `writeBrief`) | Post |
| `readyForHuman` | step 5 ready-for-human | labels; brief + "why a human" | Post |
| `needsInfo` | step 5 needs-info | labels; triage notes from the template | Post |
| `wontfix` | step 5 wontfix (3 reasons); override | labels; item closed; comment per reason (override: no comment); enhancement: `.out-of-scope/<slug>.md` written and linked | Post |
| `needsTriage` | step 5 needs-triage | label; optional comment | Post |
| `shown` | "Let the maintainer pick" with no pick | `attention.md` with three buckets | Pick decline |
| `unconfigured` | "If not, tell the user to run `/setup-matt-pocock-skills`" | nothing posted | AskLabels decline |
| `cancelled` | (engine) declines of Direction, Confirm, AskConflict, ConfirmOverride; reject of ConfirmOverrideMove | nothing posted (patterns.md "Declines": no non-success end of the source does nothing outside) | as listed |
| `checkFailed` | (engine) Draft's check failed three times | nothing posted | Draft |
| `failed` / `timedOut` | (engine) an agent failed or a check of an agent's value failed at once | `posted` names what Post already did | every agent state |

### Loops

- `Pick` → `Pick` (`unlisted`): asked until the item is one of the list.
- `Draft` → `Draft` (`revise`): the draft breaks the disclaimer/template rule; bounded (third miss → `checkFailed`).
- `ConfirmSessionMove` reject → `Confirm` (with the reason) → `CheckSessionMove` → … (a person's loop, unbounded).
- `ConfirmSessionMove` / `ConfirmOverrideMove` approve → `Check…Move` again (reads `moveConfirmed`).
- `Grill`: rounds of questions inside one agent turn (the agent's own loop through `ask`).

### Persons

- The maintainer: every form (`AskLabels`, `Pick`, `AskConflict`, `Direction`, `Confirm`, `ConfirmSessionMove`, `ConfirmOverrideMove`, `ConfirmOverride`) and the grilling questions (`agent-ask-n`).
- The reporter: `out of run` — addressed by the needs-info comment; the run stops at `needsInfo`.

### Outside resources

- Issue tracker → `fixtures/bin/tracker` (a node script on PATH) over `fixtures/tracker/issues.json`, each change appended to `fixtures/tracker/log.jsonl`.
- Codebase (glossary, ADRs, `.out-of-scope/`, tracker config, a PR branch) → `fixtures/setup.sh` builds a git repository `repo/` from `fixtures/repo-src/`.
- Linked skill docs → `fixtures/skill/AGENT-BRIEF.md`, `fixtures/skill/OUT-OF-SCOPE.md`.
- Skills "grilling", "domain-modeling" → named in Grill's prompt, `Skill` in its tools, with how to work without them.

### Out of scope

- `disable-model-invocation: true` (front matter): only how the source's runtime loads the skill.
- "The mapping should have been provided to you": how it is provided is the setup skill's work; here a start parameter.

## Goals

Root outcome: "The item named or picked carries exactly one category label and one state label with the comment its state requires posted (starting with the disclaimer), or the attention list was shown, or the run stopped without posting (unconfigured, cancelled, a failed check)."

- item labelled + comment posted → `Apply` (`Plan` lists the changes, `Draft` writes the comment, `Post` applies and posts).
- which item and what to do → `Interpret` (mode, item, target), `Attention/Pick` (picked item).
- the state and category decided → `Session` (Gather, Recommend, Direction, Verify, Confirm, Grill) or `Override` (ConfirmOverride).
- one state role before deciding → `Inspect` + `AskConflict`.
- unusual move asked → `CheckSessionMove`/`ConfirmSessionMove`, `CheckOverrideMove`/`ConfirmOverrideMove`.
- the attention list shown → `Attention` (`List`, `Pick`).
- labels known → `CheckLabels`, `AskLabels`.

`Session` outcome "decision holds the confirmed category and state; grill.md holds the grilling decisions when the maintainer asked for grilling" → Gather/Recommend/Direction (provisional), Verify/Confirm (confirmed), Check/ConfirmSessionMove (unusual asked), NeedGrill/Grill (grill.md).
`Override` outcome "decision holds the target state and the item's category; writeBrief says whether a brief is written" → CheckOverrideMove/ConfirmOverrideMove, ConfirmOverride.
`Attention` outcome "attention.md lists the three buckets, and issueRef names the picked item when one was picked" → List, Pick.
`Apply` outcome "the tracker log holds the label change, the comment (when the action has one), the close (wontfix) and the out-of-scope file (rejected enhancement)" → Plan, Draft, Post.
