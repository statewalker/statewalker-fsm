# Result

The follow-up skill as two processes: `Followup` (10 states, the session) and `Lane` (20 states, one child per repository). No triggers or handlers: every leaf is an events table.

## Runs

| path | kind | end |
| --- | --- | --- |
| `all-merged` | hand, scripted: two lanes; evidence asked, a fix, a critical fix re-verified, a release waiting for a lower layer | PASS `resolved` |
| `left-to-human` | hand, scripted: five lanes; three passes used up, a branch asked twice and declined once, first publish, missing trust, a queued defect, versions npm does not serve, a lane that breaks off | PASS `waitingOnHuman` |
| `gen-waitingOnHuman`, `gen-resolved`, `gen-checkFailed` | generated, scripted | PASS `waitingOnHuman`, `resolved`, `checkFailed` |
| `real-all-aside` | real agent (claude) | PASS `resolved` |

`check.sh --static`: ok, 32 of 32 states reached, 7 ends witnessed, 1 warning. `MAPPING.md: ok`. `$K diff`: contracts unchanged, `STUBS none`: converged.

The warning: `Gather` reads `lanes/*.json`, which no lane wrote on the route `Collect:allAside`. The read is guarded by `has(vars.laneOrders)`, absent on that route; `real-all-aside` and `gen-resolved` take it.

**Not generated** by `--paths`: end `resolved` through the lanes and branch `Lanes:settled` ("no child end makes its join take settled": the solver did not walk a lane to its end), and branch `TicketLeft:ticketOpen`. The hand paths take all three. No generated path runs a lane.

## The real agent (step 5b)

`real-all-aside` starts from a root ticket linking a closed issue, one another session claimed and a duplicate. `Collect` read the root and all three issues and set each aside with the right reason; `Checkpoint` posted one `Progress:` comment holding the table and the reasons, and found that the issues hold everything. No label, no claim, no other write (the fake's log). It took no loop. It differed from the stand-in in naming the duplicate too.

**Not run by a real agent: 16 of the 18 agent states**, the whole lane included. They need a git host, branches and CI, and this session was told not to use git, so the fake holds issues only. The gate, the merge and the release are proved with stand-ins and rule cases alone.

## Levels and restarts

Levels reached: 2 in `Followup` (HandOff), 2 in `Lane` (Gate, Land, Release, Wait), plus the two process roots.
Restarts: 3 (1 owned by `Followup`, 2 by `Lane`), all from level 1; the round limit was not reached. The change log is in `CONTRACTS.md`.

## Counts

`cli validate` run alone: 0 (each check runs it). `check.sh`: 19 (11 static, one of them with `--paths`; 3 mapping; 5 path runs, the first refused by the layers).

## Outside resources and their fakes

| resource | parameter | fake |
| --- | --- | --- |
| tracker | `request` | `fixtures/bin/gh`: issues only, each call logged |
| process documents | `processDocs` | `fixtures/project/docs/`: `process/README.md`, `process/handoffs.md`, `agents/issue-tracker.md`, `projects.md`. `merging.md` and `prevention.md` have none |
| `LANE-BRIEF.md`, `REVIEWER-BRIEF.md` | `laneBriefTemplate`, `reviewerBrief` | none; the prompt of `Brief` says how to work without its template |
| repositories, CI, npm | the lane's parameters | none |

## Ambiguities and decisions

From the owner (`questions-1.json`):

1. "All at once" against "lower layers merge and release first": lanes start together, a release waits only for the lower releases it depends on (assumed by the owner).
2. The gate runs per lane as each handback arrives, so its states sit in `Lane`.
3. The lane claims an issue just before starting it (assumed).
4. Without a root ticket none is created; each waiting issue is marked itself (assumed).
5. No branch name given: what is merged is still released, the rest waits on human (assumed).
6. A waiting issue without an open pull request does not block the branch.
7. A failed publish is sorted by cause; versions npm does not serve are never reported as released.
8. No batches of seven: each issue has a fresh agent.
9. Asking for evidence does not count as a pass (assumed). The three passes count re-verifications after a fix, so a pull request gets at most four reviews; "still open after three passes" could also mean three reviews in all.
10. Reviewers report outside problems, the session files them (assumed).

Mine: at most two release defects are queued per lane, then the human; a lane whose agent fails hands its rest to the human while the others go on; failures after the lanes go on to the report, which names what did not reach the ticket. Participants assumed: `Start`, `NextStep`, `BranchLeft`, `LaneStopped`, `LaneResult` (lane), `Accepted`, `LowerLayers` (session).

## Limits

- One repository that cannot be prepared ends the whole run on `checkFailed`, before any lane starts.
- That a branch is restarted only after its merge, that a flake re-runs only failed jobs, that tests came first and that ports and processes are kept apart rest on prompts and the agent's own record, not on a rule.
- `Judge` checks the number of judged findings against the reviewer's, not their titles.
- A lane reports `finished` even when its issues wait on human; `stopped` is a lane that broke off.

## Sequence

From `cli sequence`, without its `again:` notes and with the cells shortened.

```mermaid
sequenceDiagram
  participant Followup
  participant Followup_agent as Followup agent
  participant Shared as Run's shared data
  participant Lane
  participant Lane_agent as Lane agent
  actor human
  Followup->>Followup_agent: Collect (request, processDocs)
  Followup_agent-->>Followup: lanes, aside, rootTicket
  Followup->>Followup_agent: Prepare (lanes)
  Followup_agent-->>Followup: repos
  Followup->>Followup_agent: Brief (lanes, repos)
  Followup_agent-->>Followup: lane-brief.md, laneOrders
  loop each item of vars.laneOrders
    Followup->>+Lane: Lanes spawns Lane
      Lane->>Lane_agent: WorkIssue (current, workBranch)
      Lane_agent-->>Lane: pr, headSha, riskNote
      Lane->>Lane_agent: Review (pr, headSha, riskNote, passes)
      Lane_agent-->>Lane: findings, evidence, outside
      Lane->>Lane_agent: Judge (findings, evidence, passes)
      Lane_agent-->>Lane: verdict, fixes, records
      Lane->>Lane_agent: Fix (fixes, headSha)
      Lane_agent-->>Lane: headSha, fixed, passes
      Lane->>Lane_agent: Merge (pr, headSha, records)
      Lane_agent-->>Lane: results, unreleased
      Lane->>Lane_agent: Park (waitFor, waitSteps)
      Lane_agent-->>Lane: waiting
      Lane->>human: AskBranch: asks branch
      human-->>Lane: answers branch
      Lane->>Lane_agent: HandVersion (mechanics)
      Lane_agent-->>Lane: pr, headSha, releasing, newPackages, waitsFor
      Lane->>Lane_agent: AwaitLower (waitsFor)
      Lane_agent-->>Lane: lowerSeen
      Lane->>Lane_agent: MergeVersion (pr, headSha, records)
      Lane_agent-->>Lane: versionMergeSha
      Lane->>Lane_agent: WatchPublish (versionMergeSha, releasing)
      Lane_agent-->>Lane: queue, filed, waitFor
      Lane->>Lane_agent: ConfirmNpm (releasing)
      Lane_agent-->>Lane: release
      Lane->>Lane_agent: FileOutside (outside)
      Lane_agent-->>Lane: filed
      Lane->>Shared: LaneResult writes lanes/*.json
    Lane-->>-Followup: finished | stopped
  end
  Shared-->>Followup: Gather reads lanes/*.json
  Followup->>Followup_agent: Checkpoint (results.md, rootTicket)
  Followup_agent-->>Followup: commentUrl, leftOver
  Followup->>Followup_agent: Note (results.md, leftOver)
  Followup_agent-->>Followup: handoff-note.md, noteUrl
  Followup->>Followup_agent: MarkTicket (results.md, noteUrl)
  Followup_agent-->>Followup: linkUrl, marking
```
