# RESULT: triage skill → `Triage`

One process, `processes/Triage/` (chart written by `tools/chart.py`, paths by `tools/paths.py`). Composites `Survey` (show what needs attention / what is ready), `Assess` (triage one item), `Override` (quick state override), `Apply` (shared by `Assess` and `Override`), and a final decision `Outcome` routing to one end per state the item is left in.

## Runs

`logs/check/summary.txt` (scripted, every path):

```
PASS attention (shown)            PASS needs-triage (needsTriage)      PASS pr-out-of-scope (notTriageWork)
PASS bug-agent (readyForAgent)    PASS override-brief (readyForAgent)  PASS ready-list (readyForAgent)
PASS conflict (needsInfo)         PASS override-cancel (decline)       PASS rejected-bug (rejected)
PASS draft-bound (checkFailed)    PASS override-plain (needsTriage)    PASS rejected-enhancement (rejected)
PASS gather-missing (failed)      PASS post-dropped (checkFailed)      PASS unconfigured (unconfigured)
PASS grill-agent (readyForAgent)  PASS post-stale (readyForAgent)      PASS unmatched (unmatched)
PASS implemented (alreadyImplemented)  PASS pr-human (readyForHuman)   PASS unusual-flag (readyForAgent)
PASS needs-info-resume (needsInfo)
```

22/22 PASS, no `AMBIGUOUS`, no `MAPPING.md` line.

`logs/check/summary-claude-real-bug-agent.txt`: `PASS real-bug-agent (readyForAgent)`; agent states run by claude: Interpret, Gather, Recommend, Verify, Draft, Post; `not run by a real agent here: Grill Query ReadItem`.

Counts: `validate` run on its own 3 times (`logs/01..03-validate.txt`; also inside every `check.sh`); `check.sh` 5 times (`logs/04` full, one throw-away negative check, `logs/05` scripted dry-run of the real path, `logs/06` claude, `logs/07` full).

## Real agent (step 5b)

Path `real-bug-agent`: "Let's look at #1", the maintainer accepts bug / ready-for-agent. Ended `readyForAgent`, the route as the scripted path (`Gather`, `Recommend`, `Direction`, `Verify`, `GrillGate:skip`, `Draft`, `Post`). No loop was taken (every check passed first time). What the files showed:

- `context.md`: all five sections; `Looked in:` names `src/`, `test.js`, `GLOSSARY.md`, `docs/adr/`; it found `applyDiscount` unused, read ADR 0001, surfaced `.out-of-scope/themes.md` as unrelated. It already ran `node test.js --discount` during gathering (the stand-in leaves this to Verify).
- `recommendation.md`: bug / ready-for-agent, `Already implemented: no`, reasoning includes an ADR-0001 rounding point.
- `verification.md`: `Result: confirmed`, a script plus `node test.js --discount`, code path `src/cart.js total()`.
- `comment.md`: the disclaimer first, then the five brief sections of the `briefGuide` fake with checkable acceptance criteria.
- The fake's log: one `issue edit` adding `type: bug,agent-ready`, one `issue comment --body-file comment.md` whose body starts with the disclaimer, no close; every call had `-R acme/shop`.
- Different from the stand-in: the record's `comment` is the comment URL (the stand-in returns the id `1001`); `Interpret` returned `itemRef` as the number `1` (the trigger normalises it).
- Fake mechanics leaking: none of `.server/` was named, but the fake codebase's own comment in `src/cart.js` ("the cart's discount code is never applied here") and the `--discount` flag in `test.js` make the bug easy to find; a harder real check would remove that hint.

Not run by a real agent: `Query` (attention list), `Grill` (needs `ask` answers a path cannot know in advance), `ReadItem` (override). `Post`'s and `Draft`'s outside effects were passed on the real path.

## Outside resources and their fakes

| resource | parameter | fake |
| --- | --- | --- |
| the issue tracker | `tracker` (`acme/shop`; `acme/stale`: the first read after an edit shows the old labels; `acme/drop`: the tracker silently drops `agent-ready`) | `fixtures/bin/gh` → `fixtures/.server/gh.mjs` (issue/pr list, view, diff, edit, comment, close; refuses calls without `-R`; `gh issue view` on a PR number fails as the real CLI does), state built by `fixtures/setup.sh` from `processes/Triage/scripted/tracker.json`, every call in `.server/log.jsonl` |
| the codebase | `repo` | `fixtures/repos/shop/` (cart, discount, rounding, CSV export, `test.js` with `--discount` and `--rounding` checks failing on `main`; PR #5's diff makes `--rounding` pass), `GLOSSARY.md`, `docs/adr/0001`, `.out-of-scope/themes.md`; `setup.sh` makes it a git repository |
| AGENT-BRIEF.md (linked, not given) | `briefGuide` | `fixtures/docs/AGENT-BRIEF.md`: five sections (Summary, Current behaviour, Desired behaviour, Acceptance criteria, Out of scope); `Draft`'s check reads the same five headings |
| OUT-OF-SCOPE.md (linked, not given) | `outOfScopeGuide` | `fixtures/docs/OUT-OF-SCOPE.md`: one file per concept, `Decision:` line, `Requests:` list, a matching request is added to an existing file |
| the issue-tracker config | `labels` (no default), `prsInScope` (default false), `collaborators` | start parameters |

## Ambiguities and decisions

- **Override vs flagging**: "trust them and apply the role directly" and "flag transitions that look unusual and ask before proceeding": the flag wins (written in the same breath as "the maintainer can override at any time"); `override-brief`, `override-cancel`.
- **What is unusual** (`unusual()` in the triggers): from `needs-triage` to any of the four; `needs-info` back to `needs-triage` (or anywhere `needs-triage` may go, once the reporter replied); anything out of `ready-for-agent`, `ready-for-human`, `wontfix`, or out of conflicting roles. Unlabeled: in a triage session read as `needs-triage` (the evaluation is that step); in an override, anything but `needs-triage` is unusual.
- **Verification after the direction**: the source orders Recommend → wait for direction → Verify. An `insufficient` verdict does not reopen the decision (people.md: a report after the decision feeds the next step); it goes into the brief or notes. A second form is a possible addition.
- **Grilling**: decided by the recommender's `needsGrilling` and skipped for `wontfix`; it runs before `needs-info` notes too ("capture everything resolved during grilling").
- **needs-info and the reporter's reply**: an end (`needsInfo`), not a wait: the reply starts the next `/triage`, which reads `reporterReplied` (waits.md).
- **A named PR when PRs are no request surface**: an end `notTriageWork` (assumed); with `prsInScope` the PR is triaged whatever its author.
- **Override details** (assumed): the category is kept (or asked in `Confirm` when the item has none); an override posts a comment only when the maintainer asked for an agent brief; an override to `wontfix` closes with no comment (`wontfixReason` `maintainer`, end `rejected`).
- **Conflicting roles in an override**: read as unusual, so `FlagOverride` asks before anything is done.
- **ADRs "inline"**: `Grill` writes `GLOSSARY.md` as an output at its project path; ADR changes are notes in `grilling.md` (narrowing: ADR files have computed paths).
- **`.out-of-scope/` and `GLOSSARY.md`** are outputs of the run at the project's relative paths, not commits to the fake repository.
- **Declines**: every maintainer form declining ends on `decline` (`status` `declined`), the source naming no non-success end; `Pick`'s decline is `shown` (looking was the point); `AskBrief`'s decline goes on without a brief (`briefDeclined`).
- **Mode "ready"** ("What's ready for agents to pick up?") is a mode of its own, sharing `Survey` with "attention".
- **Post's record** going back once (outside.md's one re-read): `post-stale` re-reads and passes; `post-dropped` ends `checkFailed` with `facts.posted` naming the labels the tracker holds.
- The `Cast` roles `maintainer` and `triager` are assumed names (the source says "the maintainer" and "you").

## Untested or shared

- `failed` of every agent state but `Gather` (nothing honest makes them fail): routed, no path. `Query`'s and `Gather`'s failures share the `failed` end with `gather-missing`.
- Checks without a wrong-once path (they share `checked()`, whose bound `draft-bound` drives): `Interpret`, `Query`, `Gather`, `Recommend`, `Grill`, `ReadItem`. Wrong-once paths: `Draft` (`grill-agent`), `Verify` (`pr-human`), `Post` (`post-stale`).
- `Any:empty` (every fake bucket has items), `Direction:decline`, `Conflict:decline`, `FlagDirection:decline`, `Confirm` declined or `apply: false`, `AskBrief` declined or `writeBrief: false`: share the `decline` / no-brief routes shown by `override-cancel` and `override-plain`.
- "Show counts … oldest first" order is pinned by `attention`'s `forms` (the listed order), not by a trigger.
- "Capture everything resolved during grilling" is in `Draft`'s prompt and pinned by `needs-info-resume`'s `files`, not by a trigger.
