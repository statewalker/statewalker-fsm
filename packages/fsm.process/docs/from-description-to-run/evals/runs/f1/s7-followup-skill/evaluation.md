# Evaluation: s7-followup-skill, run f1 (Formalize3)

Rerun on two fresh copies of the work folder with a frozen copy of the skill's scripts, one after the other, then the real-agent path on a third copy. Each quoted result comes from those reruns.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `logs/check/validate.txt`: `valid: Followup, Lane`, no warning; `validate: ok; build: ok` on both copies. |
| C2 | 2 | 58 of 58 scripted paths pass on both copies. One expected path is incomplete: a critical finding that is fixed, re-verified and then cleared. |
| C3 | 3 | Every step of the source is in the chart or in `MAPPING.md` with a reason. The added failure states rest on the owner's answers. |
| C4 | 2 | Primitives, children and tiers are right. The release stage has no composite, 13 prompts name a parameter they do not give, and a verdict outlives its pull request. |
| C5 | 2 | Descriptions and events are good. A run that worked nothing ends `resolved` and is reported as "every issue in a lane landed". |
| C6 | 2 | Tables are pure, spawn keys are fixed and loops are bounded. The final report cuts multi-line steps out of its lead section. |
| C7 | 3 | 58 of 58 traces (route, visits, children, files, variables) are identical between the copies, once run ids, times and copy paths are masked. |
| C8 | 3 | 2 `Compile`, 1 `Check`, no dead end; 1089 s of machine time, $3.427, 2 agent calls, 1 question round (`LOG.md`). |
| **Total** | **20 / 24** | |
| C9 | **fail** | `FAIL real-resolved (expected resolved, got waitingOnHuman)`, after 4 min 20 s. |

## C2: paths

| expected | path | result |
| --- | --- | --- |
| all merged and released | `lane-route-landing-version-cleared` | pass (the second lane has nothing to release) |
| some issues waiting on human | `run-lanes-lane-waiting` and others | pass |
| nothing to do | `resolved` (`Collect:allSetAside`) | pass |
| two lanes at once | `run-lanes-lanes-landed` (`Lane: 2`) | pass; the job times of the two lanes overlap |
| two issues in sequence | the same (`Fix` 2, `Merge` 2) | pass |
| critical finding fixed and re-verified | `lane-judge-reverify-twice-elsewhere` | **partial** |
| three-pass limit | `lane-judge-passes-spent-elsewhere` | pass, then `MarkWaiting:githubRefused` |
| brand-new package | `lane-route-landing-first-publish-needed-elsewhere` | pass |

Only two paths send `reverify`. One spends the bound. The other goes `reverify, criticalFixed, reverify, FixCritical:githubRefused`, although `RESULT.md` says it is "taken twice, then left". No path has `reverify` followed by `clean` or `fixFirst`, so the normal success of the re-verification loop is never run. The cause is `compiler/routes.ts:1017`: the target only counts the event and avoids the exhausted one, so any failure after the second round satisfies it.

### Quality of the path checks

Each path pins its route and visits, and `check.sh` prints no `AMBIGUOUS` or `REPLAY` line. The weak points:

- **The second lane is never pinned.** No path file has a `root.2/` check.
- **Lane tables are checked by their header only.** `run-lanes-lanes-landed` checks `| issue | pull request | release |`, not a row. A wrong result row passes.
- **Some file checks repeat others.** `Not posted: the Progress comment on ` is contained in the full line checked beside it.
- **The stand-in data contradicts itself.** 44 paths send `Checkpoint:noTicket` while `rootTicket` is `acme/root#10`. Both lanes hand back `acme/shop-core#31`, even for `acme/shop-api#21`.
- **`check.sh` lists 14 `NEEDED` crossings** that no path checks, among them `verdict.md`, `findings.md`, `reviewPasses` and `headSha`.
- **Not taken by any path:** 1 of 47 pairs in Followup and 49 of 112 in Lane.

## C3: fidelity

Checked against `expectations.md`:

- **Collect:** the request is a start input. Issues are checked, ordered and set aside with a reason, and a rule refuses an issue that is in two places.
- **Lanes:** one child per repository, with the issues in strict sequence. The batch split is a departure with the reason the expectations accept.
- **Gate:** fresh reviewer, judge, verdict, at most three passes. It runs in the lane as the `Gate` phase, and `MAPPING.md` gives the reason under "Out of scope".
- **Waiting on human:** stops the lane, asks for another branch name, and leaves the other lanes running.
- **Release:** the version pull request goes through the gate, then publish, then `npm view`. A brand-new package and a 404 each end in a waiting note.
- **Hand off:** table, gate findings, filed issues, waiting list, and the label or comment on the ticket.

The added states (`Recover`, `CheckMerge`, `NoteUnposted`, `MarkDependency`, `ReportUnprepared`, `ReportUncollected`) are marked as assumed from the owner's answers.

## C4: hierarchy, context, tiers

**Composites.** `HandOff` and `Gate` are real phases, each with one purpose, a description, an outcome and declared outputs or cells. The rest of `Lane` is flat. `OpenVersion`, `MergeVersion`, `ConfirmVersions`, `AskFirstPublish` and `AskTrust` are step 5 of the source and have no phase. `model.json` declares only `Gate` for `Lane`, so this is the writer's choice and not a phase the compiler dissolved.

**Context.** From the prompt of `Merge` (`claim-revised`, `root.1/jobs/agent.Merge.1.json`):

> ## Where this state sits
> - Part of the process Followup — Resolve a set of follow-up issues across repositories: collect and claim them, run one lane per repository, and hand off. […]
> - Started by its state Followup › RunLanes — Run one lane per repository, all at once. […]
> - Process Lane — Work one repository's issues strictly in sequence, each through the gate, then release the repository. […]

This context is useful and is not hand-written. The faults are in the rest of the prompt:

- **Dangling reference.** The same prompt ends "…reached with gh and git is reached with the `gh` command (Bash), on the resource the start parameter `workspace` names", but `workspace` is not among its inputs. This also holds for `MarkDependency`, `FixCritical`, `Amend`, `CheckMerge`, `MarkWaiting`, `Recover`, `OpenVersion`, `MergeVersion`, `ConfirmVersions`, `AskFirstPublish` and `AskTrust` in Lane, and `MarkTicket` in Followup: 13 prompts. The sentence comes from `compiler/artifacts.ts:98`.
- **Repeated text.** The same rule on retries and refusals is written into nearly every GitHub brief.
- **Bookkeeping shown as reading.** `position`, `results` and `waitingList` are listed under "What to read" where only the event table uses them.

**A verdict outlives its pull request.** `verdict.md` belongs to the whole lane and is never cleared. In `lane-ask-branch-branch-given-elsewhere`, `Recover` runs for `acme/shop-core#12` with no pull request, and its inputs say `verdict.md (optional; present)`. That file is the verdict on #11. After a merged issue it would be a merge verdict, and the `Recover` brief asks for the gate only "when no verdict lets it merge".

**Tiers.** Every agent state has a tier and an effort, and none names a vendor's model. They all fit the work.

| tier, effort | states |
| --- | --- |
| big, high | `Fix`, `Judge`, `FixCritical` |
| big, medium | `Review` |
| normal, medium | `Collect`, `BriefLanes`, `DraftNote`, `Prepare`, `Commission`, `Amend`, `Recover`, `MergeVersion` |
| small, low | `Claim`, `Checkpoint`, `CommitNote`, `MarkTicket`, `MarkDependency`, `Merge`, `CheckMerge`, `MarkWaiting`, `OpenVersion`, `ConfirmVersions`, `AskFirstPublish`, `AskTrust` |

## C5: goals and events

- When every issue is set aside, the run ends `resolved` ("Every issue not set aside is merged and closed") and `report.md` opens with "# Follow-up: every issue in a lane landed". No lane existed. The source's "nothing to do" deserves its own end, or at least its own heading.
- `HandOff`'s outcome says the root ticket "carries the progress", but a refused or failed `Checkpoint` still leaves the phase normally. The report does say what was not posted.

## C6: code

`ReportBlocked` builds its lead with `lines(progress.md).filter(l, l.contains("Waiting on human:"))` (`model.json`, step `ReportBlocked`). `NoteUnposted` puts `waitReason` into that list, and `waitReason` comes from `failedAction`, which nothing limits to one line. In the C9 run the lead of `report.md` therefore reads:

> 1. acme/shop-core#11: Waiting on human: Not carried out: pushing the fix […]
> 4. Wait for CI on that SHA, then hand back. […]
> 1. Post on acme/shop-core#11 a `Waiting on human:` comment with the state and steps here.

Steps 1 to 3 are missing from the lead, and unrelated lines are included. The steps remain further down, in the progress section. The scripted paths miss this because their stand-ins are all one line long.

## C9: real agent

The run ended `waitingOnHuman` instead of `resolved`. Both lanes went `Fix -githubRefused-> Recover -githubRefused-> NoteUnposted -> HandBack -> laneWaiting`.

The agents were right to stop: the fake world cannot support the work.

- **No remote.** `git push -u origin session/followup-10` fails with "'origin' does not appear to be a git repository". Both repositories are folders of one git repository, so the lanes also share a branch and a checkout.
- **Writes cannot be read back.** `gh issue comment 11 -R acme/shop-core` prints a link to `acme/root#10`, and no comment shows afterwards.
- **Fixed answers.** `gh pr view` returns #31 for any number, and `gh api` returns `{"merged":true,"sha":"f6e5d4c"}` for every path.

The files the agents wrote are good. `Fix` wrote a failing test first and committed a correct fix, and `lane-brief.md`, `repository.md` and `handoff.md` meet their outcomes. The run also shows that the failure routes work. 14 agent states never ran with a real agent, the whole gate and release among them. The harness ran the compiler with `--no-trial` (`evals/harness/run-f3.mjs:49`), so nothing caught this before the evaluation.

## What the model could not express

- **Order between parallel children.** "Lower layers merge and release first" became the order of the list, plus an agent in `Fix` that waits for the lower layer's release on npm. This is the one real loss.
- **A child's failure leaving the others running.** `MAPPING.md` says it "is not a rule of the model"; each lane routes its own failures instead.
- **Work per repository before any lane starts.** Preparation moved into each lane.
- **Clearing a file when a loop starts its next item.** An event can `set` variables but not empty a file. This is not listed as a departure, and it causes the stale verdict.
- **Batches of about seven issues and reviewers answering in text** are departures with sound reasons.

## Findings

1. **skill, high: the fake GitHub cannot support a real run.** Fix: in `formalize3/compiler/artifacts.ts`, give each fake repository its own git repository with a bare `origin`, and store what `gh` creates so that it can be read back. In `formalize3/writer/GUIDE.md` ("Outside systems"), ask for responses specific to a repository and number, and no catch-all `^api`. Report a catch-all as a finding.
2. **skill, high: the report's lead loses steps.** Fix: in `formalize3/writer/GUIDE.md`, tell the writer to build a list from the list cell and never by filtering a file's lines. In `formalize3/compiler/artifacts.ts`, give free-text stand-ins two lines so that a path shows the fault.
3. **skill, medium: no path clears a re-verification.** Fix: in `formalize3/compiler/routes.ts:1017`, make "taken twice, then left" leave the loop by one of the loop step's own success events, and end the lane there.
4. **skill, medium: a file outlives its item.** Fix: in `formalize3/model.schema.json` and `formalize3/compiler/chart.ts`, let a cell be scoped to a loop's item and cleared on the event that takes the next one. Until then, have the data check in `compiler/routes.ts` report an optional file read that an earlier item may have written.
5. **skill, medium: prompts name a parameter they do not give.** Fix: in `formalize3/compiler/artifacts.ts:98`, add the system role's `param` to the inputs of each step that `uses` it, and correct the sentence ("…reached with gh and git is reached with…").
6. **skill, medium: weak generated checks.** Fix: in `formalize3/compiler/simulate.ts`, check the full rows of shared files and the second child's route; in `artifacts.ts`, vary the stand-ins by child and do not play "no ticket" when the ticket is set.
7. **skill, low: the release stage has no phase.** Fix: in `formalize3/writer/GUIDE.md` ("phases"), ask for each numbered stage of the source to be a phase or for a reason why not.
8. **skill, low: nothing to do is reported as success.** Fix: in `formalize3/writer/GUIDE.md`, ask for an end, or a report heading, of its own when no item was worked.

There are no `FRICTION:` lines to quote: this run has no session log of the skill's kind.

## Three changes that would have raised the score most

1. `formalize3/compiler/artifacts.ts`: stateful fakes with a remote per repository, and multi-line stand-in text (C9, C6).
2. `formalize3/compiler/routes.ts`: a bounded loop also left by its success event (C2).
3. `formalize3/model.schema.json` with `compiler/chart.ts`: files scoped to a loop's item (C4).
