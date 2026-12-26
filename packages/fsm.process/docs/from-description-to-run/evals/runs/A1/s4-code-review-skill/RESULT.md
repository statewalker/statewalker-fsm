# RESULT: the code-review skill as an FSM process library

Root `CodeReview`, child `AxisReview` (one per axis). No process code: every leaf is an events table.

## Checks

From `logs/check/summary.txt` (final run):

```
routes: ok; cases: ok (13 table leaves, 6932 cases, 8 from cases.json)
dataflow: ok
proof: AxisReview 2/2 ends; CodeReview 6/6 ends
PASS axis-lost (reported)
PASS no-spec (reported)
PASS smoke (reported)
```

The run also lists `unproved` pairs: transitions no scripted path takes (failures, exhausted rounds, some re-asks). Those are shown by the static layers only.

Proof lines (`logs/check/proof.md`):

- `CodeReview` `notReviewable`: CheckFixedPoint:given → PinFixedPoint:notReviewable
- `CodeReview` `failed`: CheckFixedPoint:given → PinFixedPoint:failed (engine)
- `CodeReview` `notReviewed`: … → FindStandards:listed → Review:notReviewed
- `CodeReview` `checkFailed`: … → PinFixedPoint:revise twice (engine) → PinFixedPoint:checkFailed (engine)
- `CodeReview` `reported`: … → FindStandards:listed → Review:reviewed → Aggregate:reported
- `CodeReview` `childFailed`: … → FindStandards:listed → Review:childFailed (engine)
- `AxisReview` `published`: Dispatch:standards → ReviewStandards:reviewed → Publish:published
- `AxisReview` `notDone`: Dispatch:standards → ReviewStandards:failed (engine) → RecordLoss:notDone

The Mermaid sequence diagram is in `logs/check/sequence.md`.

Runs of the tools: 2 direct `validate --strict`; 9 `check.sh` (1 `--mapping`, 2 `--static`, 3 full, 1 scripted dry run of `real-shop`, 2 with claude).

## Path files

- `paths/smoke.json` is taken over from the generator: its `repo` was a placeholder text, and it expected `CheckFixedPoint:given` while leaving `fixedPoint` at its empty default. It now names the fake and goes through the form.
- `paths/no-spec.json` and `paths/axis-lost.json` are written by hand, beyond what the skill asks: the static layers do not evaluate a `write`, and `Aggregate` and `RecordLoss` compose different texts on those routes.

## Real agent

`paths/real-shop.json` ran with claude twice, both `PASS real-shop (reported)`: the second after the isolation fix below (`logs/11-check-claude.txt`, `logs/check/summary-claude-real-shop.txt`). In each, all five agent states ran and were accepted on their first visit, so there was no send-back. What follows is the second run.

- The run found issue #12 through the tracker document, and listed `CODING_STANDARDS.md` and `CONTRIBUTING.md`.
- `## Standards`: 4 documented violations (fractional money, plain `Error`, default export, no tests) and 1 smell marked as a judgement call (Duplicated Code). All follow from the fake's code.
- `## Spec`: 3 findings (expired codes accepted, `pointsFor` not asked for, a minimum of 0 instead of 100 cents), each with a spec line quoted. These are the three faults put in the fake.
- Differences from the stand-ins: 5 standards findings instead of 3, and no send-back of the spec report, which the stand-in plays once on purpose. The agents' send-back was therefore exercised only with stand-ins.
- The first run had a sixth standards finding, `pointsFor` as Speculative Generality, a smell defined by what the spec needs. That run's standards reviewer had been shown the spec, which may be why.
- `AskSpec` and the paths without a spec were not run with a real agent.

## Outside resources and fakes

| resource | fake |
| --- | --- |
| the git repository (`repo`) | `fixtures/repos/shop`, `fixtures/repos/plain`, built by `fixtures/setup.sh` from `fixtures/sources/` |
| the tracker document (`trackerDoc`), which the source refers to and does not give | `docs/agents/issue-tracker.md` in `shop`, issues as Markdown files; no hosted tracker (GitHub, GitLab) was tried |

The stand-ins' commit ids are made up (`1111…`); the real agent read the fake's real ones.

## Owner answers (`logs/owner-1.json`)

- `tracker-missing`: tell the user and go on without the tracker. The notice is in `AskSpec`'s form and at the top of `review.md`.
- `axis-lost`: deliver the report with the axis that worked; the other heading says its review failed and why, and so does the summary line (`RecordLoss`).

Both are marked `assume` by the owner.

## Assumptions

| the source says | chosen | why |
| --- | --- | --- |
| "A bad ref or empty diff should fail here" | one end `notReviewable`, `status` naming the cause; a user giving no fixed point ends there too | the caller's next act is the same: give a usable fixed point |
| two reviewers, one possibly lost (owner) | when no reviewer gives a report, the end is `notReviewed`, without `review.md` | there is no working axis to deliver |
| "ask the user where the spec is" | the place they name goes back to `FindSpec`, and they are asked again if nothing is there, without a bound | they can always answer that there is none |
| the spec form can be declined | read as no spec | the review can go on without it |
| "skip and report" (step 2) against "skip the Spec sub-agent" (step 4) | no spec child; the report says no spec is available | step 4 is the more specific |
| "Quote the spec line for each finding" | also for scope creep: the line setting the scope exceeded | the source says "each finding" |
| "Under 400 words" | asked in the prompts, not checked | a soft limit no later step reads |
| no bound for malformed agent output | three rounds in all, then `checkFailed` | the skill bounds loops with no person in them |
| the main agent has no name | role `coordinator` (assumed) | it coordinates the two sub-agents |

## Departures

None changes a route. Three checks rest on the agent's own account, since a table cannot run git: that the ref resolves and the diff is not empty (`commit`, `commits`, `changedFiles`), which sources were tried for the spec (`tried`), and which conventional standards files exist (`conventional`).

Isolation: the engine shows a child's agent the inputs of the state that spawned it, except names the child has as parameters. In the first real run the spec's text, then in a variable `specText`, reached the standards reviewer's prompt that way. The variable is now named `spec`, like the child's parameter. In the second real run the spec's text is only in the records of `FindSpec` and `ReviewSpec`. The standards reviewer still sees the names of the axes.

## Contested findings

None: every finding of `validate` and `check.sh` was fixed.
