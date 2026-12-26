# RESULT: the follow-up skill as an FSM process library

`processes/Followup` (the session) spawns one `Lane` per repository; both spawn `Gate`, the merge gate. `MAPPING.md` maps the source to them.

## State of the checks

The last full check (20:48, `logs/12-check-full.txt`, `logs/check/summary.txt`):

```text
validate: ok; build: ok
routes: ok (Followup 60 pairs, 24 covering routes; Gate 22 pairs, 11 covering routes; Lane 32 pairs, 12 covering routes)
cases: 18 finding(s) (36 table leaves, 20932 cases, 40 from cases.json)      contested below
  shared generator stopped after 240 s                                       no generated path
dataflow: ok
proof: Followup 3/4 ends; Gate 1/3 ends; Lane 1/1 ends                       contested below
PASS own-mixed (waitingOnHuman), own-nothing (resolved), own-refused (waitingOnHuman), own-unreadable (failed), smoke (resolved)
```

`MAPPING.md: ok`. Steps that need `cases: ok` and a proof of every end are therefore not met as written; the runs and hand cases stand in for them. No run takes 50 of the 114 (state, event) pairs. Most are engine events (`revise`, `checkFailed`, `failed`, `childFailed`), shown by layer 1 only; `Gate/PublishGate:notCleared` is another.

Validate was run 3 times on its own; `check.sh` 8 times (one `--static`, one stopped by hand, one with the real agent), and once more with `--mapping`.

## Ends and loops

| end or loop | shown by |
| --- | --- |
| `Followup` `resolved` | `smoke`, `own-nothing`, `real-greet` with the real agent, `proof.md` |
| `Followup` `waitingOnHuman` | `own-mixed`, `own-refused` (runs); `proof.md` cannot walk it, see Contested |
| `Followup` `failed` | `own-unreadable` |
| `Followup` `checkFailed` | `proof.md` only: the engine sends it once the rounds of `Collect` or `Prepare` are spent; the send-back itself runs in `smoke` |
| `Gate` `cleared`, `waiting` | `smoke`, `own-mixed` (runs); `proof.md` cannot walk them, see Contested |
| `Gate` `notCleared` | `proof.md`; also run by an earlier version of `own-mixed` (check 4) |
| `Lane` `handedOver` | every run with a lane |
| critical fix, reviewed again; three passes spent | `smoke` (acme/core#2); `own-mixed` (acme/core#11) |
| merge after a fix; reproduction asked | `smoke` (acme/core#1, acme/api#5) |
| another branch asked, a used one refused, then a new one; the question declined | `own-mixed`; `own-refused` |
| first publish; missing trusted publisher | `own-mixed` |
| `childFailed` of a lane or gate | routes only (layer 1): every failure inside them has a route, so only a crash of the engine's child sends it |

No path needs a timer. The diagram is `logs/check/sequence.md`.

## Real agent

`paths/real-greet.json` (written for the fakes, not adapted from the smoke path, whose stand-in issues they do not hold): PASS, end `resolved`, 15 agent calls (`logs/check/summary-claude-real-greet.txt`). Its scripted dry run passed before the checks on the fakes were added; it was not repeated with them.

- `Collect` took acme/greet#1 and set acme/greet#2 aside for its live claim. The lane claimed the issue, wrote two tests first and opened pull request 3. The gate found nothing to fix; the lane posted the record and merged at the cleared head.
- **Loop taken:** on the version pull request the reviewer found two faults in the fake's release workflow (its npm too old for trusted publishing; no `repository` field for provenance). The coordinator judged both high, class e; the lane fixed them; the session merged at the new head. The stand-ins clear every version pull request at once.
- npm then served 1.0.2. Two problems outside the issue, a crash on `GET //` and stray files in the package, were filed as acme/greet#5 and #6. The checkpoint was posted; no note was needed.
- **Weak points it showed:** the gate line posted on the version pull request names the reviewed head (`86f3dd8`), not the merged one (`6872204`), because `Judge` writes it before the fix. A problem two reviewers found is listed twice in the report, with one issue. Neither is fixed.
- **Not run by the real agent:** `CommentWaiting`, `FlagTicket`, `MarkWaiting` (the waiting branches). They post comments and a label, and only stand-ins have run them.
- The wording of the waiting lines and the progress table was corrected while this run was under way; the run shows the earlier wording ("worked"). The corrected texts are checked by `own-mixed`.

## Assumptions

No question was put to the owner: each open point below has a hint in the source.

| the source says | chosen | why |
| --- | --- | --- |
| "at most three passes" | three reviews in all, the first included (`maxPasses`) | "still open after three passes" |
| "bugs before features", then "an issue that another one builds on before that other one" | a bug goes first even when it builds on a feature | the source numbers the criteria |
| class d "does not lower a newly opened hole" | the rule fixes the class only; the severity is the coordinator's judgement | the rubric itself is in `merging.md`, not given |
| "upgraded to high when it fails open" | high or critical, and always fixed | an upgrade sets a minimum |
| "Ask the reviewer to reproduce the fix" | once per pass, then judged as a finding | an unbounded loop between agents |
| "Comment `Waiting on human: first publish …`" | on the version pull request; repeated on the root ticket by the checkpoint | the source names no place |
| nothing on a lower layer that fails to release | the next repositories go on | each release is handled on its own in the source |
| no other branch name given | the rest of the lane waits on the human; what is merged is still released | "never restart the branch over an open pull request" |
| any failure once work has started | the item waits on the human and the hand-off goes on | "Each one ends merged and closed, or waiting on human" |
| a list instead of a root ticket | no checkpoint, link or flag; `report.md` and, when needed, the note | nothing to comment on |
| every issue set aside | straight to the hand-off, `resolved` | nothing waits on the human |

Participants named by the source's acts: human, coordinator ("you"), lane, reviewer.

## Narrowed, and departures

- **The gate and the branch question run inside the lane's process**, not in the root after a join, so that no lane waits for the slowest. `Review` and `Judge` stay separate calls from the lane's.
- **Batches of about seven issues**: not a rule. Each issue is one agent call with a fresh context, which is what the split is for.
- **Lanes merge at once, releases go by layer.** Merges of a higher layer do not wait for a lower one: the source starts all lanes at once.
- **Order by issue number** is checked only in a repository where no issue builds on another; with such a pair, a table cannot tell which exceptions the pair causes.
- **`add_repo`** is used where the tool exists; the run here clones.

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| root repository with the process documents | `homeRepository` | `fixtures/.server/seed/plan`, built by `setup.sh`; the documents are short versions written from what the source says of them |
| repositories | `workspace` | `fixtures/.server/seed/greet` (a small service with one real bug) |
| GitHub (issues, pull requests, checks, runs) | `request`, `sessionBranch` | `fixtures/bin/gh`; its checks run the head's own tests |
| npm | | `fixtures/bin/npm` |
| `LANE-BRIEF.md`, `REVIEWER-BRIEF.md` | `laneBrief`, `reviewerBrief` | short defaults; the real files were not given |

`paths/smoke.json` was generated, then taken over: its guessed route skipped the releases the data asks for.

## Contested

- **`GAP`, `SET FAILS`, `DECLINE` (18 lines, 10 leaves)**: every example feeds a rule a value no run can give it: `["x"]` for a list of records, a parameter or an earlier `set` left out, a file the state itself writes missing or not JSON. Each event of these leaves has a hand case in `processes/cases.json` or a run.
- **`proof.md`, `Followup` `waitingOnHuman`, `Gate` `cleared` and `waiting`**: the walk takes the shortest route and cannot carry the lists the earlier steps build. Runs reach all three.
- **No `gen-*` or `walk-*` paths**: the shared generator did not finish in 10 minutes, nor in the 240 s a later `check.sh` allows it (LOG.md, FRICTION); the `own-*` paths stand in.
