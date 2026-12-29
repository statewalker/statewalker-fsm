# Evaluation: s7-followup-skill, n2 (Formalize3 compiler)

Everything below was rerun on copies of the work folder with a frozen copy of the skill's scripts. The folder was compiled from `model.json`, so there is no session log and there are no `FRICTION:` lines to quote. Friction is taken from `logs/` and RESULT.md instead.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate processes --strict`: `valid: Followup, Lane, PullRequest, Release`, no warning. `check.sh`: `validate: ok; build: ok`, on both copies. |
| C2 | 2 | 82 of 83 generated paths pass under the stock `check.sh`, on both copies. The other, `lane-branch-name-no-answer-yet-late-waiting-on-human`, waits on a real 15 min deadline and is `NOT ENDED` there; it passes on both copies with the timers shortened by the compiler's own `short.ts`. Every expected end and test has a path, but three expected behaviours have none (see "Coverage"). |
| C3 | 2 | Every stage, person, wait and parallel group is in the chart, and the departures give reasons (batches of seven, joined releases). Two gaps: a blocked branch can be restarted, and a list of references never gets a handoff note (see "Fidelity"). |
| C4 | 2 | The primitives, hierarchy, tiers and context are right. One fault, reproduced: when one lane fails, the running lanes beside it are cancelled and their results lost (see "Failed lane"). |
| C5 | 2 | Descriptions are imperatives, outcomes are checkable, and each composite's outcome is produced by its children. `PostNote.notePosted` "The note is committed and linked." joins two facts (the lint reports it). About 40 decision events describe the mechanism, not a fact of the process ("The decision read ..."). |
| C6 | 3 | Rules are CEL tables with no imported code. Spawn keys are fixed per item and visit (`"lane-" + slug + "-v" + state.visit`). Every loop without a person is bounded: 3 review passes, 3 refreshes, 1 publish re-run, 1 send-back, 3 rounds per agent, 96 ask rounds. `routes: ok`; `cases: ok (85 table leaves, 46844 cases)`. |
| C7 | 3 | Two fresh copies: the same 82 PASS lines, 398 instances with no difference in count on any path, and 949 data and shared files identical. The deadline path ends the same way on both. |
| C8 | 1 | From LOG.md: 7 `Compile` (validate attempts, so <= 10), 5 `Check`, 14 agent calls, 3 question rounds, 2618 s machine time without the expert's wait, $11.42. It did not give up, but 11 `cover:` findings and 2 medium review findings were still open at the end. |

**Total: 18 / 24. C9: fail**

## Coverage (C2)

Expected tests, and the path that shows each:

| expected | path |
| --- | --- |
| all merged and released | `release-publish-served` |
| waiting on human, with the list | 47 paths end `waitingOnHuman` |
| nothing to do | `nothing-to-do` |
| an agent failing | `collect-failed`, `work-stopped` and others |
| two lanes at once | `collect-collected-in-layers-work-layers-left-held-freed`, weakly: both lanes start together, but neither works an issue through (one finds its issues claimed, the other's is held) |
| two issues in sequence | `root.1/Work: 2` in 74 paths |
| critical finding fixed and re-verified | `pull-request-after-critical-pass-left-twice` |
| three passes spent | `pull-request-after-critical-passes-spent-waiting-on-human` |
| brand-new package | `release-brand-new-first-publish-elsewhere` |

No path covers these; I ran each by hand on a scratch copy:

- **`ready-for-human`.** No path has both a root ticket and something waiting, so `AnyWaiting:someWaiting` and `Flag` never run. By hand it **works**: `HasRoot -rootNamed-> Checkpoint ... AnyWaiting -someWaiting-> Flag -ticketLabelled-> Report`.
- **Two lanes that both do work.** By hand it **works**: `h-two (resolved)`, 2 Lanes and 2 Releases.
- **A child failing.** By hand it ends as routed, but **shows the fault below**.

Of 42 decision branches, `check.sh` counts 23 as taken by a path. `Lane/Enter:cannotStart`, `Release/Enter:lowerMissing`, `Lane/OthersBusy:othersWorking` and `askedLongEnough` are on no path at all.

**The checks themselves.** They are not vacuous: every path pins a route, visit counts and variables, 82 also pin files, and there is no `AMBIGUOUS` line. Some are weak in content, because the stand-in data does not fit the branch:
- `release-publish-not-served-elsewhere` pins "Publish the first version of @acme/token by hand", which is the text for another branch. A wrong `cause` would not show in the report it checks.
- Both issues of a lane come back as `acme/core#51`, so mixing up two pull requests would not show.
- Many paths are `-elsewhere` / `-waiting-on-human` twins of one case, while the branches above have none.

## Fidelity (C3)

- **An open pull request's branch can be restarted.** `Lane/BranchName` accepts any name except the current one (`trim(forms.branchName.value.branch) != vars.branch`). After branch A is blocked and then B, the human can answer A, and `Work` restarts A over its open pull request. The source says "never restart the branch over an open pull request". RESULT.md lists this as an open review finding.
- **No handoff note for a list.** With a list of references, `HasRoot:listOnly` goes straight to `Report`, so `DraftNote` never runs. The model states this as an assumption, but the source's condition is only that the issues cannot hold what is left.
- Correct and reasoned: the gate as a child of the lane, no batches ("Each issue is worked by an agent call of its own"), releases joined per layer, and set-aside issues listed with reasons.

## Failed lane (C4)

The owner answered: "Let the other lanes run to completion; do not fail Followup." The chart routes `childFailed` out of `Lanes` as soon as one child fails. Leaving a state cancels its running children. I made one of two lanes fail in its last code step:

```
root.1: - (cancelled, Lane)
root.1.1: - (completed, PullRequest)
root.1.2: - (cancelled, PullRequest)
root.2: - (failed, Lane)
```

The healthy lane was stopped in the middle of its second pull request. `SettleFailedLanes` can recover from GitHub what had already merged, but the rest of that lane's work is not done. In my run its stand-in did not match the failed lanes, so the fallback listed `acme/core#41` as waiting with no pull request, although its pull request had merged, and its release as nothing to release. The departures say that letting the others finish "is left to the engine's join"; the engine does not do that. It is limited by the fact that agent failures inside a lane are routed, so a lane fails only on a code or engine error.

A related fault, found by the review and left open: `Lane/SeeOthers` counts a failed lane as still working, because it wrote neither `lanes/<lane>.json` nor an `asking` mark. The cancellation above hides it today; fixing the cancellation would expose it.

## Hierarchy, context, tiers (C4)

The composites are real phases with one purpose each, a description, an outcome and declared outputs that their leaves write: `Followup/Work`, `Release`, `HandOff` (with `Ticket`), `Lane/Issue`, `PullRequest/Gate`, `PullRequest/Merge`, `Release/Ship`. Results flow up through shared data (`lanes/*.json`, `pulls/*.json`, `releases/*.json`).

Context comes from the ancestors, not from hand-written text. From `agent.Review.1.json` of `pull-request-after-critical-pass-left-twice`:

> ## Where this state sits
> - Part of the process Lane — Work one repository's issues strictly in sequence, each through its fix and the gate. [...]
> - Started by its state Lane › Gate — Take the pull request handed back through the gate. Expected outcome: The pull request is merged, or left open waiting on the human.
>   - variable `currentRef` = "acme/core#41" — The issue being worked, owner/repo#n.
> - Process PullRequest — Take one pull request through the merge gate, to merged, cleared or waiting on human. [...]
> - Inside PullRequest › Gate — Review the pull request, judge the findings, and have them fixed. Expected outcome: verdict holds the gate's decision, and headSha the head it holds for.

| tier / effort | agent states | fits? |
| --- | --- | --- |
| big / high | `Collect`, `Lane/Work`, `Lane/Assess`, `Review`, `Judge`, `Fix`, `Refresh` | yes for code and adversarial review; `Collect` (checks and ordering by given rules) would do with normal / medium |
| normal / medium | `Prepare`, `Brief`, `SettleFailedLanes`, `SettleFailedReleases`, `DraftNote`, `LaneMerge`, `SessionMerge`, `Compare`, `VersionPull`, `Publish`, `TellHuman` | yes |
| small / low | `Checkpoint`, `PostNote`, `Flag`, `Park`, `PostWaiting` | yes: posting prepared text |

All 23 agent states have a tier and an effort, and none names a vendor's model. People are asked through a form (`BranchName`, 15 min deadline), decisions are CEL rules, and lanes, gates and releases are spawned children.

## C9: the real agent

**Fail.** `check.sh <copy> claude real-release-publish-served` expects `resolved`. The run could no longer reach it, so I stopped it before its end: `acme/core#41` was recorded as waiting on the human, and from there the only end is `waitingOnHuman`.

| step | what the real agent did |
| --- | --- |
| `Collect` | `collectedInLayers`: core in layer 1, app in layer 2, `acme/app#12` needs `acme/core#41`. Correct. |
| `Prepare`, `Brief` | passed. `Prepare` named the branch `claude/followup-planning-40`. |
| `Lane/Work` | `handedBack` with a real fix and tests, head `907cbfc`. The app lane ran beside it and held its issue for the release, as intended. |
| `Review` | `reviewed`: no defect in the code, but F1 high: "GitHub does not confirm that #51 is at the reviewed head". |
| `Judge` | `fixNeeded`; it kept F1 high and raised F4 because it fails open, as the source asks. |
| `Fix` | `cannotFix`: the code fix was pushed (`357ba84`), but `headRefOid` stayed empty and `gh pr edit` is an `unknown command`. |
| `PostWaiting` | `waitingPosted`, with exact and useful steps for the human. |
| `Lane/BranchName` | open, waiting for a person's answer. The path has none, so it would have waited out the 15 minute deadline. |

The cause is the test world, not the chart. The fake ties #51 to the branch `followup/session`, and no agent is told that name. Every route the run took was right, and the outputs matched the stated outcomes (`review.md`, `verdict.md` with its record and gate line, the comment). What stays unproven with real agents: `LaneMerge`, `VersionPull`, `SessionMerge`, `Publish`, `TellHuman` and the hand-off.

## What the model could not express

- **Children that outlive a failed sibling.** The schema gives a spawn only `next.childFailed`, with no way to say "wait for the others first". This is the departure that turned out to be a fault.
- **Listening for an act on GitHub or npm** (a first publish or an npm trust setting done during the run). Departure; the source does not require it, and the hand-off lists the step.
- **A lane's release as soon as that lane is done.** Releases wait for all lanes. Departure, harmless.
- **A branch question open until everything else is finished.** It is approximated by asking again every 15 minutes, up to 96 times. The review's open finding: a lane can give up while the question of the lane beside it is still fresh.
- Batches of about seven issues are left out by design, not for lack of expression.

## Findings

1. **skill, high.** When one lane fails, the running lanes beside it are cancelled and their results lost. Reproduced: one of two lanes made to fail; inspect shows `root.1: - (cancelled, Lane)`, `root.1.2: - (cancelled, PullRequest)`, `root.2: - (failed, Lane)`. The owner had answered "Let the other lanes run to completion". The model's departures leave this to "the engine's join", which does not do it, and nothing warned the writer.
   *Fix:* packages/fsm.process/docs/from-description-to-run/formalize3/compiler/chart.ts (the join's rules) and model.schema.json (spawn): compile a child's failure to a domain end of the child that the join counts, as reference/children.md rule 7 says. Until then, have compiler/completeness.ts (the `child-failure` question) and writer/GUIDE.md (the **spawn** paragraph) say that `childFailed` cancels the other children.
2. **skill, high.** The generated paths miss combinations of ordinary cases, though 83 paths exist. None has a root ticket and something waiting, so `AnyWaiting:someWaiting`, `Flag` and the source's `ready-for-human` label never run. None has two lanes that both work an issue, and none has a failing child. By hand the first two work; the third shows the fault above. logs/data.txt says so itself: "no generated path sends someWaiting (a path made for it stops ...)".
   *Fix:* packages/fsm.process/docs/from-description-to-run/formalize3/compiler/routes.ts and compiler/artifacts.ts: when a branch cannot be reached with the default example, search with the other values an earlier step may return (a real rootTicket, two lanes in one layer), and make a child fail through a stand-in. Drop near-twin paths (`-elsewhere` / `-waiting-on-human`) to pay for them.
3. **skill, high.** The fake GitHub does not follow the branch a real agent chooses, which is the main cause of the C9 failure. It ties pull request #51 to `followup/session`; the real `Prepare` named `claude/followup-planning-40`, so `gh pr view 51` returned `headRefOid: ""`. The real reviewer rated that high ("GitHub does not confirm that #51 is at the reviewed head"), `Fix` could not repair it from the code and sent `cannotFix`, and the issue ended waiting on the human. The fake has no `gh pr edit` or `gh api`, and answers `gh run list` only when the repository is named in the call; `pr create` returns #51 for every pull request of the repository.
   *Fix:* packages/fsm.process/docs/from-description-to-run/formalize3/compiler/completeness.ts: a finding when a fake's pull request shows a fixed branch while the branch name is an agent's choice. packages/fsm.process/docs/from-description-to-run/formalize3/compiler/artifacts.ts (the fake CLI) and writer/GUIDE.md (the `fake` paragraph): let `pr create` keep its `--head` and give each call its own number, and let `pr view` show that branch and its head.
4. **skill, medium.** `Lane/BranchName` refuses only the current branch (`trim(forms.branchName.value.branch) != vars.branch`). After A and then B are blocked, the human can answer A, and Work restarts A over its open pull request, which the source forbids. The review found it, and the run still ended `formalized`.
   *Fix:* In model.json: keep the list of the lane's blocked branches, carry it into the resumed pass, and refuse any name in it. In packages/fsm.process/docs/from-description-to-run/formalize3/processes/Formalize3 (Weigh): send medium findings that break a "never" of the source back to the writer in the last round too.
5. **skill, medium.** Stand-in data that does not fit its branch weakens the checks: `release-publish-not-served-elsewhere` pins "Publish the first version of @acme/token by hand", the text for a first publish, and both issues of a lane come back as `acme/core#51`.
   *Fix:* packages/fsm.process/docs/from-description-to-run/formalize3/compiler/artifacts.ts: give each outcome its own sample text, and each item of a list its own pull request, so that a wrong cause or a mixed-up pull request fails a path.
6. **skill, low.** With a list of references the run skips `DraftNote`, so no handoff note is written even when the issues cannot hold what is left.
   *Fix:* In model.json: route `HasRoot:listOnly` through DraftNote, skipping only the root ticket's comment, link and label.
7. **skill, low.** About 40 decision events are described by their mechanism ("The decision read ..."), and `PostNote.notePosted` joins two facts.
   *Fix:* packages/fsm.process/docs/from-description-to-run/formalize3/writer/GUIDE.md and compiler/completeness.ts: a finding for a branch description that starts with "The decision read"; name the fact ("Nothing waits on the human.").
8. **engine, medium.** A path that ends on a form's 15 minute deadline can never pass the stock check.sh: it is reported as `NOT ENDED ... the path has no answer left for it`, which reads like a fault in the path. Only Formalize3's own short.ts shows that it passes.
   *Fix:* .claude/skills/fsm-process-from-description/scripts/check.sh: when the open form's state has a timer longer than CHECK_LIMIT, say "waits on its 15m deadline", or run it with shortened timers as short.ts does.
9. **scenario, low.** expectations.md asks that a child failing is routed, but not what should happen to the other lanes, so a session that cancels them could pass.
   *Fix:* scenarios/s7-followup-skill/expectations.md: add that one lane failing does not stop the others.

## Top three changes to Formalize3

1. **Let a spawn wait for the other children before it reports a failure** (`compiler/chart.ts`, the join's rules near line 641; `model.schema.json`, `spawn`; `writer/GUIDE.md` line 47). The library already has the pattern (`reference/children.md`, rule 7): the child ends on a domain end of its own, and the join counts it. Compile a child's code errors to such an end where the engine allows it. Until then, `completeness.ts` (the `child-failure` question) should say that the others are cancelled, so that neither the owner nor the writer assumes they go on. Raises C4.
2. **Cover combinations, not only single branches** (`compiler/routes.ts`; `compiler/artifacts.ts`). When a branch is unreachable with the default example, search with the other values an earlier step may return: a real `rootTicket` with a waiting release, or two lanes in one layer. Give each item of a list its own stand-in values (a pull request per issue). Drop near-twin paths to pay for them. Raises C2.
3. **Make the fake follow the agent's own names** (`compiler/artifacts.ts`, `compiler/completeness.ts`, `writer/GUIDE.md`). `pr create` should keep its `--head` and return a new number each time; `pr view` should show that branch and its head. It should also know the commands a lane needs (`pr edit`; `run list` without `-R`). Turns C9 from fail to a fair test.
