# MAPPING: the `triage` skill → process `Triage`

Source: `evals/scenarios/s3-triage-skill/source.md` (an agent skill, invoked as `/triage <words>`).
One process, `Triage`, in `processes/Triage/`. No children: nothing in the source runs per item at once.

Kinds: **person** (a form), **decision** (data, a trigger), **agent**, **code**, **engine**, **out of scope**.

## Start parameters (outside resources and the words the skill is started with)

| parameter | what | fake |
| --- | --- | --- |
| `request` | the maintainer's words ("Let's look at #42") | given per path |
| `labels` | the role → label-string mapping ("The mapping should have been provided to you") | object per path; missing on two paths |
| `tracker` | the issue tracker (with its config: PRs in scope, who is external) | `fixtures/tracker/` (items as JSON + `tracker.mjs` CLI, `log.jsonl` of every change) |
| `repo` | the codebase (domain glossary, ADRs, `.out-of-scope/`) | `fixtures/repo/` (git repository built by `setup.sh`, branch `pr-47` for the PR) |
| `agentBriefGuide` | linked doc `AGENT-BRIEF.md`, not given: Draft works from it | `fixtures/docs/AGENT-BRIEF.md`, written from what the source says |
| `outOfScopeGuide` | linked doc `OUT-OF-SCOPE.md`, not given: Draft and Post work from it | `fixtures/docs/OUT-OF-SCOPE.md` |

## Rows

| # | source (quoted) | state | kind | note |
| --- | --- | --- | --- | --- |
| 1 | "Move issues on the project issue tracker through a small state machine of triage roles." | root `Triage` | – | the root's outcome |
| 2 | "If this repo treats external pull requests as a request surface (see the issue-tracker config), triage covers them too" | `Show` (discovery), `Gather` (`itemKind`) | agent | the tracker config (`tracker/config.json`) says `prsInScope` and who is a collaborator |
| 3 | "Resolve a bare `#42` to an issue or PR per the tracker config." | `Gather`, `Lookup` → `itemKind` | agent | |
| 4 | "Every comment or issue posted … **must** start with this disclaimer" | `Draft` (prompt + trigger check), `Post` posts only the checked draft | agent + check | bounded loop: `revise` ×2 then `checkFailed` (no person in it). The skill never posts a new issue, only comments: rule applies to comments |
| 5 | "Reference docs: AGENT-BRIEF.md, OUT-OF-SCOPE.md" | parameters `agentBriefGuide`, `outOfScopeGuide` | – | linked, not given: fakes written from the source |
| 6 | "Two category roles … Five state roles …" | enums in forms, Gather's outputs, triggers | – | canonical names; the label strings come from `labels` |
| 7 | "For a PR, the same states read against the attached code: ready-for-agent means a brief is attached … ready-for-human means it's ready for a human to merge." | `Draft` prompt (PR wording), `Verify` (diff) | agent | the PR variant: path `human-pr` |
| 8 | "Every triaged issue should carry exactly one category role and one state role." | `Plan` (labels to add/remove), `Post` (applies them), Post's trigger | decision + agent + check | Post's trigger checks the labels it reports against the plan |
| 9 | "If state roles conflict, flag it and ask the maintainer before doing anything else." | `Conflict` → `AskConflict` | decision + person | conflict = the item carries more than one state role (read by Gather, the first step that can see labels); decline → `cancelled` |
| 10 | "These are canonical role names … The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `HasLabels` → `AskLabels` | decision + person | patterns.md "notice that a later step needs": the form's message carries the notice; asked until given (all 7 roles mapped); decline → new end `unconfigured` (the source's own condition) |
| 11 | "An unlabeled issue normally goes to `needs-triage` first; from there it moves to … `needs-info` returns to `needs-triage` once the reporter replies." | `CheckMove` | decision | "usual" moves; see row 12 |
| 12 | "The maintainer can override at any time; flag transitions that look unusual and ask before proceeding." | `CheckMove` → `AskUnusual` | decision + person | unusual = the item already carries `ready-for-agent`, `ready-for-human` or `wontfix` and the new state differs (re-opening a decided item). Approve sets `confirmed`, CheckMove passes on its next visit; reject/decline → `cancelled` |
| 13 | "The maintainer invokes `/triage` and describes what they want in natural language. Interpret the request and act." | parameter `request` → `Interpret` | agent (router) | modes: `attention`, `ready`, `triage`, `override`; bounded check loop (mode in the list, an item number for triage/override, a state role for override) |
| 14 | "Show me anything that needs my attention" / "What's ready for agents to pick up?" | `Show` (`mode` attention / ready) | agent | "ready" lists items labelled ready-for-agent (the source gives no more) |
| 15 | "Let's look at #42" | `Investigate` | composite | |
| 16 | "Move #42 to ready-for-agent" | `Override` | composite | |
| 17 | "Query the issue tracker and present three buckets, oldest first: Unlabeled; needs-triage; needs-info with reporter activity since the last triage notes" | `Show` → `buckets.md` | agent | one heading per bucket, oldest first |
| 18 | "When PRs are in scope, include external PRs … tag each line `[PR]` or `[issue]`. Discovery surfaces only external PRs" | `Show` prompt | agent | collaborator PR #52 never listed (path `attention-pick`) |
| 19 | "This filter is discovery-only; an explicitly named PR is always triaged regardless of author." | `Gather` prompt | agent | |
| 20 | "Show counts and a one-line summary per item." | `Show` → `buckets.md` | agent | count per bucket heading |
| 21 | "Let the maintainer pick." | `Pick` | person | `triage` + item → `Investigate`; `done` → end `done`; triage without a listed item → asked again (loop `unusable`); decline = done |
| 22 | "Gather context. Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too)." | `Gather` | agent | |
| 23 | "Parse any prior triage notes so you don't re-ask resolved questions." | `Gather` → `recommendation.md` "## Prior triage notes" | agent | |
| 24 | "Explore the codebase using the project's domain glossary, respecting ADRs in the area." | `Gather` prompt | agent | |
| 25 | "(a) redundancy: search for an existing implementation … report where you looked. If found, it's an already-implemented `wontfix`" | `Gather` → `implementedAt`, `recommendation.md` "## Where I looked" | agent | `implementedAt` drives `Plan` (alreadyImplemented) |
| 26 | "(b) prior rejection: read `.out-of-scope/*.md` and surface any that resembles this request." | `Gather` → `recommendation.md` "## Prior rejections" | agent | |
| 27 | "Recommend. Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary … Wait for direction." | `Gather` (writes it: patterns "a report for a person who decides") → `Direction` (shows it) | agent + person | Direction pre-filled with the recommendation; decline → `cancelled` |
| 28 | "Verify the claim. Before any grilling … For a bug, reproduce it … For a PR, confirm the diff … check it out, run the relevant tests" | `NeedsVerify` → `Verify` | decision + agent | an enhancement issue has no claim to reproduce: skipped (recorded) |
| 29 | "Report what happened: confirmed (with code path), failed, or insufficient detail (a strong needs-info signal)." | `Verify` → `verify.md`, `verification` → `Confirm` | agent + person | patterns "a report that comes after the person decided": second form, earlier answer as default |
| 30 | "Grill (if needed) … call the Skill tool twice, for grilling and domain-modeling … a round of questions at a time … updating GLOSSARY.md/ADRs inline" | `NeedsGrill` → `Grill` | decision + agent | "if needed": the maintainer says so in Direction/Confirm (`grill`); Grill asks the maintainer through the engine's `ask` tool; edits GLOSSARY/ADRs in `repo`; `agent.tools` has `Skill`, prompt says what to do without the skills |
| 31 | "Apply the outcome:" | `Plan` → `Draft` → `Post` | decision + agent + agent | Plan picks the action; Draft writes, its trigger checks; Post applies (outside effect) |
| 32 | "`ready-for-agent`: post an agent brief comment" | `Plan` action `brief` | | headings from AGENT-BRIEF.md fake |
| 33 | "`ready-for-human`: same structure as an agent brief, but note why it can't be delegated" | action `humanBrief` | | + "## Why this needs a human" |
| 34 | "`needs-info`: post triage notes (template below)." | action `needsInfo` | | template headings checked |
| 35 | "For `wontfix`, close the issue, with the comment depending on why: Already implemented: point to where it lives; do not write to `.out-of-scope/`" | action `alreadyImplemented` | | comment names `implementedAt`; no out-of-scope file; closed |
| 36 | "Rejected (bug): give a polite explanation, then close." | action `rejectBug` | | closed |
| 37 | "Rejected (enhancement): write to `.out-of-scope/`, link to it from a comment, then close" | action `rejectEnhancement` | | Draft writes `out-of-scope.md` + `outOfScopeSlug`; Post writes `repo/.out-of-scope/<slug>.md`; comment links it |
| 38 | "`needs-triage`: apply the role. Optional comment if there's partial progress." | action `labelOnly` | | optional comment left out (recorded) |
| 39 | "Quick state override … trust them and apply the role directly." | `Override`: `Lookup` → `ConfirmOverride` | agent + person | Lookup reads the item's current roles (needed for rows 8 and 12) |
| 40 | "Confirm what you're about to do (role changes, comment, close), then act. Skip grilling." | `ConfirmOverride` | person | `apply` / `cancel`; decline → `cancelled` |
| 41 | "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief." | `ConfirmOverride` field `brief` | person | folded into the confirm form (one form, flat) |
| 42 | "Needs-info template …" | `Draft` prompt (fenced) + trigger check | agent | |
| 43 | "Capture everything resolved during grilling under 'established so far' … Questions must be specific and actionable" | `Draft` prompt (input `grill.md`) | agent | "specific" only in the prompt (soft rule) |
| 44 | "Resuming a previous session: If prior triage notes exist … check whether the reporter has answered … present an updated picture … Don't re-ask resolved questions." | `Gather` (`recommendation.md` "## Prior triage notes") | agent | |
| 45 | (engine) a router after Interpret | Interpret's trigger routes by `mode` | engine | |
| 46 | (engine) one exit from Investigate | `Decided` | engine | pass-through |
| 47 | (engine) "apply the outcome" needs the action and the label changes computed once | `Plan` | engine | |
| 48 | (engine) every agent state: `timeout` 30m, `timedOut` → where `failed` goes (the root's `failed`) | all agent leaves | engine | |
| 49 | "Invocation: `disable-model-invocation: true`" frontmatter | – | out of scope | the skill's own runtime (only the maintainer starts it) |
| 50 | "If not, tell the user to run `/setup-matt-pocock-skills`" — running that skill | – | out of scope | happens outside the run; the notice is in AskLabels' message |

## Done-when checks

| item | done when (source) | checked by |
| --- | --- | --- |
| issue, PR | carries exactly one category role and one state role | Plan computes add/remove; Post's trigger compares `posted.labels` with the plan; paths check `log.jsonl` (real) / `posted.md` (scripted) |
| ready-for-agent | an agent brief comment is posted | Draft trigger: headings from AGENT-BRIEF.md; Post: `commented` |
| ready-for-human | brief + why not delegated | Draft trigger: "## Why this needs a human" |
| needs-info | triage notes posted (template) | Draft trigger: the template's three lines |
| wontfix | closed, comment by why (implemented → points to code, no out-of-scope; enhancement → out-of-scope file linked) | Draft trigger; Post trigger: `closed`, `outOfScopeFile` |
| every comment | starts with the disclaimer | Draft trigger (first line) |

## Ends

| root end | when | what the source requires | checked |
| --- | --- | --- | --- |
| `posted` | labels (and comment, close, out-of-scope file) applied | rows 8, 32–38 | Post trigger, paths `files`/`vars` |
| `done` | maintainer saw the list and picked nothing (Pick `done` or decline) | buckets shown | path files `buckets.md` |
| `cancelled` | a form declined or cancelled: AskConflict, Direction, Confirm, ConfirmOverride, AskUnusual reject | nothing changed on the tracker | `!posted.md`, `status` var |
| `unconfigured` | AskLabels declined | notice shown | form message |
| `failed` | an agent failed or timed out (item not found, tracker refused) | – | route |
| `checkFailed` | Interpret or Draft check failed three times | nothing posted | `!posted.md` |

## Loops

| loop | driven by | bound |
| --- | --- | --- |
| AskLabels → AskLabels (`unusable`) | person | unbounded (asked until given) |
| Pick → Pick (`unusable`) | person | unbounded |
| AskUnusual → CheckMove → … | person (approve) | one pass (confirmed) |
| Interpret → Interpret (`revise`) | check | 3 attempts, then `checkFailed` |
| Draft → Draft (`revise`) | check | 3 attempts, then `checkFailed` |

## People

| person | asking states |
| --- | --- |
| maintainer | AskLabels, Pick, AskConflict, Direction, Confirm, ConfirmOverride, AskUnusual, Grill (agent `ask`) |
| reporter | out of run: `needs-info` ends the run at `posted`; "returns to needs-triage once the reporter replies" is the next run (Gather reads prior notes) |

## Goals

Root outcome: "The item carries one category and one state role, with the comment its state calls for, or the maintainer saw what needs attention."
- the request is understood → `Interpret`
- labels can be mapped → `HasLabels`, `AskLabels`
- the maintainer saw what needs attention / what is ready → `Show`, `Pick`
- the category and state are decided with the maintainer → `Investigate`, `Override`
- the move is not unusual, or the maintainer confirmed it → `CheckMove`, `AskUnusual`
- the labels, comment, close and out-of-scope file the state calls for → `Plan`, `Draft`, `Post`

`Investigate` outcome: "`choice` names a category and a state the maintainer confirmed."
- the item's context and a recommendation → `Gather`
- one current state role → `Conflict`, `AskConflict`
- the maintainer's direction → `Direction`
- the claim checked (bug or PR) → `NeedsVerify`, `Verify`, `Confirm`
- the request sharpened when asked → `NeedsGrill`, `Grill`
- one exit → `Decided`

`Override` outcome: "`choice` names the item's category and the target state, confirmed."
- the item's current roles → `Lookup`
- the maintainer's confirmation and brief choice → `ConfirmOverride`
