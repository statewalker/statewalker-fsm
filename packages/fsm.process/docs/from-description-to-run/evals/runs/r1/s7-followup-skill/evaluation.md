# Evaluation: s7-followup-skill, iteration r1 (Formalize3)

Rerun on fresh copies `a`, `b` (scripted) and `c` (real agent), with a frozen copy of the skill's scripts.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate processes`: `valid: Followup, Gate, Lane, Release`, exit 0, no warning. `cli build` prints four digests, exit 0. |
| C2 | 3 | 74 of 74 scripted paths PASS on both copies. Every expected case is run: two lanes at once and a lane of two issues (`resolved-layer-left`, children Lane 2, Gate 3, Release 2); a critical fix re-verified (`gate-judge-fix-then-reverify-twice-layer-left`); the three-pass limit (`gate-judge-passes-spent-elsewhere`: `root.3.1` Review ×4, Fix ×3, then `passesSpent`, on a version pull request, not an issue's); a brand-new package (`release-new-package-first-publish-needed-elsewhere`); all four ends. |
| C3 | 2 | Every stage, wait, person and branch of the source is in the chart. The batches are a reasoned departure. The point is lost on "so lower layers merge and release first": only releases are layered. The departure (`model.json:5123`) says so, but no brief tells the gate, and the process documents say the opposite, so the real session held the web pull request (see C9). Issues filed by `WatchPublish` (a publish flake) and by `Fix` (a CI flake) have no output, so "every issue filed along the way" is incomplete. |
| C4 | 2 | See "Primitives and hierarchy". Right on people, children, timers in briefs, tools and returned results; `FlagRoot` gives a data decision to an agent and its checks ignore the data. `Release/HandBackVersion` has no event for a version pull request that is not ready (C9, cause 2). |
| C5 | 2 | Descriptions are imperatives and events name one fact. `Gate/Verdict`'s outcome, "gate-record.md holds the verdict and decision what follows", is not produced on its exits `reviewStopped`, `judgeStopped` and `fixStopped` (they set `waitingSteps`). `Followup/Releases` contains `HasRoot`, "Route the hand-off by whether there is a root ticket", which is not part of releasing. |
| C6 | 3 | All rules are CEL event tables, one event per visit. Spawn keys are fixed (`"gate-" + slug(item) + "-v" + state.visit`). Agent rounds stop at 3 and `reverifyPasses` at 3. No handler code imports anything else. The weak `cleared` rule is a finding below. |
| C7 | 3 | All 74 traces compared between the copies (end, visits, children, files, variables, forms): 74 same, 0 different. |
| C8 | 3 | `LOG.md`: 2 Compile, 1 Check, 1 question round (10 answers), 2 agent calls, 1673 s machine time, $4.92. No dead end. |

**Total: 21 / 24. C9: fail (ended `waitingOnHuman`, expected `resolved`)**

## Primitives and hierarchy (C4)

- `Lane`, `Gate` and `Release` are real units: one per repository, pull request and repository. `Lane/IssueWork`, `Gate/Verdict`, `Release/Publish`, `Followup/Releases` and `Followup/Note` have a description and an outcome, and `Verdict` and `Releases` own real loops.
- `Followup` still has 19 direct children, 7 of them generated `…Stopped`/`…ChildFailed` leaves. Collect, Prepare and BriefLanes, and the hand-off steps, have no phase of their own.
- **`FlagRoot` is wrong for the data it has.** `anyWaits` and `rootKind` already decide it, yet the agent counts `waiting.md`. Its rules (`model.json:1798` onwards) test only `waitingCount`: `nothingToFlag` passes while something waits, and `labelled` passes on a Wayfinder ticket, which "takes no triage label".
- Context reaches the agents from ancestors. `root.1.1`, `agent.Review.2`, "Where this state sits":

> - Part of the process Lane — Work one repository's issues strictly in sequence, each through the gate to its merge. […]
> - Started by its state Lane › IssueWork › GateIssue — Run the gate on the pull request handed back. […]
>   - variable `issueNote` = "published API" — The note on the issue: the risk to watch.
> - Process Gate — Run the merge gate on one pull request: review, judge, have it fixed, then merge it or leave it waiting on human. […]
> - Inside Gate › Verdict — Review the pull request, judge the findings and have them fixed, until it may merge or waits on the human. […]

Tiers and efforts (each state declares its own; no vendor model):

| States | Tier, effort | Fit |
| --- | --- | --- |
| `Followup/Collect` | big, high | acceptable: checks plus ordering across trackers |
| `Followup/Prepare` | big, high | too high: attach, list, copy the mechanics from `PUBLISHING.md`; normal, medium fits |
| `Lane/Work`, `Gate/Review`, `Gate/Judge`, `Gate/Fix` | big, high | fits |
| `Followup/BriefLanes`, `Checkpoint`, `DraftNote`; `Gate/MergeIssue`, `MergeVersion`; `Release/HandBackVersion`, `WatchPublish` | normal, medium | fits |
| `Followup/CommitNote`, `LinkNote`, `FlagRoot`; `Lane/Claim`; `PostWaiting` (Lane, Gate, Release); `Release/ConfirmVersions` | small, low | fits |

## The path checks

- Each path pins its route, visits, children, files and variables. No `AMBIGUOUS` line was printed and no two paths have the same checks once the route is counted. Without the route, two pairs are identical (`release-layer-layer-waiting` and `release-hand-back-version-new-package-handed-back-elsewhere`; `release-post-waiting-stopped-…` and `release-new-package-first-publish-needed-elsewhere`).
- **The hand-off paths contradict the data.** In all 37 paths ending `waitingOnHuman`, `FlagRoot` answers `nothingToFlag` with `waitingCount` 0 while `waiting.md` holds items. The only paths sending `labelled` and `waitingCommented` end `resolved` with `anyWaits` "nothing". No path shows a non-empty list leading to `ready-for-human`.
- `check.sh` lists 20 `NEEDED` crossings that no path checks (for example `decision` from Judge to AfterFix).
- Its 5 `BRANCH` lines for `Gate/Kind` and `Gate/AfterFix` are false: the routes show `Kind -issueKind->`, `-versionKind->`, `-firstPublishKind->` and `AfterFix -criticalFixed->`, `-fixesIn->` in children.
- No path plays `childFailed`. The writer contests the four findings; the reason given is fair.

## C9

`check.sh c claude real-link-note-note-linked`: **fail**. The path expects `resolved`; the run ended `waitingOnHuman`. Every agent call ran on a real model; `Fix`, `MergeVersion`, `WatchPublish` and `ConfirmVersions` were never reached. Four causes, from the job files and the route:

1. **Layer order.** `root.2.1` Judge found nothing to fix on acme/web#21 but sent `humanNeeded`: "It is held only because acme/web is layer 2 and acme/core (layer 1) must land and release first, and has done neither." The fake's `docs/process/README.md` says "Lower layers land and release first", and the model releases core only after all lanes have ended.
2. **No event for a blocked release.** `root.3` HandBackVersion waited about 9 minutes for a version pull request the fake never refreshes, then wrote "NOT RELEASED, NEEDS A HUMAN. This is not \"no changes to release\"". It could only send `noVersion`, so the release ended `nothingToRelease` and core's release got no entry of its own in `waiting.md`. It is mentioned there only inside the two acme/web items.
3. **Stale version branch.** `root.4.1` Judge rightly refused acme/web#30: the changelog says 2.0.1, `package.json` 2.0.0.
4. **Label read-back.** `FlagRoot` was refused three times and ended `checkFailed`, because the fake returns the whole command line as the label's name.

What the agents wrote is sound: core #12 and #15 were implemented with tests, gated and merged; the gate records hold findings, severities, reasons and the gate line; `handoff-note.md` has the issue → pull request → release table and says plainly that nothing was released. `report.md` leads with what waits.

## What the model could not express

Stated departures:

- A long lane is not split into batches. Correct here: each issue is its own agent call.
- Merges are not ordered by layer, only releases. The stated reason, that running lanes cannot wait for each other, is a limit of the model; starting lanes layer by layer was possible but goes against "all at once". The two sentences conflict and this should have been a question to the owner. It was not among the ten asked.
- No path can play a failed child.

Not stated:

- A version pull request that exists but cannot be handed back (red CI, stale): `HandBackVersion` can only claim there is nothing to release.
- No way to say that a decision's data must agree with an agent's answer: neither the schema nor the compiler relates `FlagRoot`'s outcome to `anyWaits`.
- Issues filed by `Fix` and `WatchPublish` are lost.

## Findings

See `evaluation.json` for the full list with fixes. The top three changes:

1. `formalize3/compiler/completeness.ts` (and the rule in `formalize3/writer/GUIDE.md`): require an outcome for "it did not come" on every agent step that waits for an outside state, and check each agent outcome against the cells that already decide it (`FlagRoot`).
2. `formalize3/writer/GUIDE.md`, departures: ask the owner when a stated order also covers work started all at once, and put the answer in the brief of every agent that can block on it.
3. `formalize3/compiler/artifacts.ts` and `formalize3/model.schema.json`: end `setup.sh` on `main`, let a merge refresh the version branch, number created items, and keep a label's value, not the command line.
