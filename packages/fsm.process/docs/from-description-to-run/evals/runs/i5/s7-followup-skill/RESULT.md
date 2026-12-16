# RESULT — eval i5 s7-followup-skill

Source: the `followup` agent skill (resolve follow-up issues across repositories). Library in `processes/`:
`Followup` (root) → `Lane` (one per repository, all at once) → `Issue` (one per issue, in sequence) → `Gate`
(the merge gate, also spawned by `Lane` for the version pull request). Mapping: `MAPPING.md`.

## Scripted run (`check.sh <work>`, logs/check/summary.txt)

```
validate: ok; build: ok
PASS       branch-declined (handedOff)
PASS       issue-fails (handedOff)
PASS       judge-waits (handedOff)
PASS       prepare-fails (failed)
PASS       reverify-reproduce (handedOff)
PASS       review-fails (handedOff)
PASS       root-ticket (handedOff)
PASS       scope-declined (cancelled)
PASS       scope-notfound-twice (cancelled)
PASS       scope-notfound (handedOff)
PASS       stubborn-newbranch (handedOff)
PASS       work-fails (handedOff)
```

12/12 PASS, no AMBIGUOUS, no VACUOUS.

| Path | What it covers |
|---|---|
| root-ticket | root ticket expanded to its follow-ups; 3 set aside (closed, live claim, duplicate); 2 lanes ordered by layer; core lane ordered bug → built-on → dependent (#6, #5, #3), released; api lane: critical (class d, "responses unreadable") → fix → re-verify → merge, and a below-the-gate fail-open note upgraded to high → fix → merge; release held for a brand-new package (first publish) |
| reverify-reproduce | a test that calls the handler directly is not evidence: `reverify` (reproduce through the shipped dependencies), pass 2 clean, merge, release |
| stubborn-newbranch | the same critical finding on three passes with unchanged data → `limit` → Waiting on human; the open PR blocks the branch → `AskBranch` answered → next issue on the new branch → release; publish 404 on an existing package → `npm trust github` + re-run comment |
| branch-declined | `AskBranch` declined → lane stops for the repository, no release, report names the branch to give |
| work-fails | the lane cannot fix without production credentials (`Work` failed) → Waiting on human; nothing merged → nothing to release |
| issue-fails | `Waiting` cannot comment (locked issue) → the Issue fails → `Lane/RunIssue:childFailed` → lane reports the failure → hand-off still runs |
| judge-waits | the judge decides Waiting on human (production deploy) → gate `hold` |
| review-fails | the reviewer cannot get the change (private submodule) → `Review:failed` → gate `hold` without a verdict |
| scope-declined | the scope form declined → `cancelled` |
| scope-notfound | a reference the tracker does not hold → `notFound` → asked again (reason in the form) → a root ticket whose follow-ups are all set aside → `empty` → hand-off |
| scope-notfound-twice | the same unusable reference twice (loop with unchanged data), then declined |
| prepare-fails | a repository without a remote cannot be cloned → `failed` |

## Real agent (`check.sh <work> claude real-scope-loop`, logs/check/summary-claude.txt)

```
validate: ok; build: ok
PASS       real-scope-loop (handedOff)
```

Route: `Scope -given-> Collect -notFound-> Scope -given-> Collect -empty-> Gather -gathered-> Handoff -handedOff->`, as the stand-ins went.
What the files showed:
- `Collect` (real) rejected `acme/ghost#99` with a precise reason ("there is no acme/ghost repository (the tracker holds only acme/api, acme/core, …)"), shown in the second `scope` form.
- For `acme/research#6` it set aside all three follow-ups with the right reasons: closed, a live claim by session-0412, and a duplicate of acme/core#6.
- `Handoff` (real) appended a `Progress:` comment with the table and the set-aside list to the root ticket in the fake tracker. It wrote no note ("nothing is left that the issues can't hold"). It added no label, correctly reasoning that the ticket is Wayfinder and the list is empty.
- `report.md` leads with `## Blocked on you` / `Nothing.`, as the prompt fixes.
- Where it differed from the stand-in: only in wording, which is richer. The ends and decisions are the same.
- Not covered by a real agent: the lanes, gate and release agents (`Work`, `Review`, `Judge`, `Fix`, `Merge`, `Waiting`, `VersionPr`, `Publish`, `HoldRelease`, `Prepare`). They would need a real PR/CI/npm world that the fakes only sketch.

## Effort

- validate runs (by hand): 3 (logs/01, 02, 06); check.sh runs: 4 (logs/03, 04, 05, 07) (scripted) + 1 (logs/08) (real agent). Each check.sh also validates.
- See LOG.md for the timeline and every FRICTION entry.

## Outside resources and their fakes

| Resource | Parameter | Fake |
|---|---|---|
| `docs/process/README.md`, `merging.md`, `prevention.md`, `handoffs.md`, `docs/agents/issue-tracker.md`, `docs/projects.md`, `LANE-BRIEF.md`, `REVIEWER-BRIEF.md` (linked by the source, not available) | `workspace` | `fixtures/workspace/` — short versions written for this test (rubric classes, record row and gate line, claims, checkpoints) |
| GitHub issues, comments, labels, claims, PRs | `tracker` | `fixtures/tracker/` JSON files built by `fixtures/setup.sh` from `processes/Followup/scripted/tracker.json` (the stand-ins import the same file) |
| GitHub repositories (`add_repo`, clone, push, CI, publish job) | `remotes` | `fixtures/remotes/<owner>-<repo>` git repositories with `PUBLISHING.md`, `DEFERRED.md`, `ci.sh`, built by `setup.sh` |
| npm (`npm view`, trusted publishers) | — | `trusted-publisher: yes/no` and `New packages:` lines in each fake `PUBLISHING.md` |
| The session branch | `branch` | fallback `claude/followup` in code |

## Where the source was ambiguous, and what I decided

1. **Who runs the gate.** The source says the session runs the gate because lanes cannot launch reviewers. A process has no actors; `Gate` is its own process (reused by issues and by the version PR), and its prompts say who acts (fresh reviewer, the session judging, the lane fixing).
2. **Lanes in parallel, issues in sequence.** One `Lane` child per repository, spawned at once; within a lane one `Issue` child at a time (`Next` → `RunIssue` → `Next`).
3. **The batch split** (more than ~7 issues, to fit one agent's context) and **background pollers** (10-minute limit) exist only for the source's runtime: out of scope; the waits live inside the agent states (`Work`, `Fix`, `Publish`).
4. **"Ask the human for another branch name"** became the form `Lane/AskBranch`; its decline means the lane stops for that repository (the source: "the lane then stops for that repository and hands back"); no release runs for a stopped lane.
5. **The scope form** (root ticket or references) can be declined: the source names no end for it; I end `cancelled`. A scope naming nothing the tracker holds is asked again (loop), with the reason in the form.
6. **Agent failures inside an issue** (lane cannot fix, merge fails, gate agents fail): the source names only two issue ends, merged or Waiting on human; every failure goes to Waiting on human. Only a failed Waiting comment fails the issue; the lane then reports the issue as failed and the session still hands off.
7. **Re-verification bound.** "Re-verify after a critical fix (at most three passes)" and "a critical finding still open after three passes" → `Gate/Route` sends `limit` when pass 3 still asks for a fix/re-verify. "Reproduce through the shipped dependencies" is a `reverify` decision that counts as a pass.
8. **Brand-new package**: checked after the gate clears the version PR (the source runs the gate first, then lists the cases); the PR is left open and `HoldRelease` comments the first-publish steps.
9. **A lane's failure at the root.** `Followup/Lanes` routes `childFailed` to `Gather` (hand off with what exists); with several lanes, a failing lane makes `Lanes` leave before the other lanes end — their results may then be missing from the table. Untested beyond one lane.
10. **Handoff note** "only when the issues can't hold what is left": left to the Handoff agent's judgement (the stand-in writes one when two or more items wait on a human).
11. **Report to the human**: `report.md` (output file), leading with `## Blocked on you`.

## Untested routes

- `timedOut` of `Collect`, `Review`, `Judge`, `Fix` (rule 5 timeouts on looping agents with optional outputs).
- `failed` of `Collect` and `Handoff` (same end as `prepare-fails`), `Merge:failed`, `VersionPr:failed`, `Publish:failed` (lead to `Waiting` / `HoldRelease`, places reached by other paths), `Judge:failed`, `Fix:failed` (same place as `review-fails`), `ReleaseGate:childFailed`, `GatePr:childFailed`, `Followup/Lanes:childFailed` (a Lane itself failing: only if `HoldRelease` fails).
- `ReadReleaseGate:hold` (a gate holding a version PR).
