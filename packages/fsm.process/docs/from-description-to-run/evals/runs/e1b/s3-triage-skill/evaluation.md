# Evaluation: s3-triage-skill, e1b (Formalize3)

**Total 22 / 24. C9: pass.** Everything was rerun on two fresh copies with a frozen copy of the skill's scripts. The library is the output of a compiler run on one `model.json`, not of a session following the skill.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh`: `validate: ok; build: ok` on both copies, no validator warning. |
| C2 | 3 | 95 of 95 scripted paths PASS on both copies. All expected ends are covered: `readyForAgent` (with and without a brief), `readyForHuman`, `wontfix` (three reasons), `needsInfo`; so are the loops through `GrillAnswer` and `Settle`. 7 of 174 event pairs are unproved, all of them forms asked again (`reask`). |
| C3 | 3 | Every stage, decision and person of the source is in the chart: conflicting roles, the direct move, unusual transitions, the three `wontfix` comments, the needs-info template, resuming from notes. Pull requests are the variable `itemKind`, with instructions in the prompts. Nothing is invented. |
| C4 | 2 | People are `asks`, data decisions are event tables, tracker work is agent work through `gh`. The four composites are real phases. Taken off: two briefs over-tiered, the agent brief hardly checked, and a dependency on two skills with no fallback. |
| C5 | 2 | Descriptions are imperatives. Two event descriptions join two facts (lint lines below). Some decision outcomes are hard to read: `Mode`, "Whether the item is moved directly is known: only when mode is move." |
| C6 | 3 | Rules are CEL tables sending one event each. Agent retries are bounded (`rounds.max` 3) and every other loop has a person in it. `cases: ok (68 table leaves, 17565 cases)`. The only TypeScript is the stand-in player. |
| C7 | 3 | The 95 traces of the two copies are identical once ids, times and folder names are removed. |
| C8 | 3 | 2 `Compile`, 1 `Check`, no dead end; 651 s machine time, $3.21, 2 agent calls, 1 question round. The writer also ran the model check inside its first call ("from 53 findings to 7"); those runs are not counted in `LOG.md`. |
| C9 | pass | See below. |

Lint lines, the same on both copies:

```
Gather.contextGathered "The triager gathered the context and found no reporter's reply to earlier notes." joins two facts ("and found")
Gather.replyFound "The triager gathered the context and found the reporter's reply to earlier notes." joins two facts ("and found")
```

## C9: real agent

`check.sh a claude real-settle-outcome-settled` → `PASS real-settle-outcome-settled (readyForAgent)`, in 80 s, each of the 8 agent states called once.

- `verification.md`: ran the reporter's call, got 5 instead of 10, and names `total` in `src/cart.js`. `git status` was clean afterwards.
- `comment.md`: starts with the disclaimer and gives current and desired behaviour, acceptance criteria and scope.
- The fake tracker's log shows the comment posted, `bug` and `ready-for-agent` added, then the item read back.

That path has no agent loop, so I added one on a third copy (`real-grill`, not part of the session): at `Settle` the maintainer asks for grilling. It also ended `readyForAgent`, after two `GrillRound` calls, with `GLOSSARY.md` updated in the repository. Both rounds got `Unknown skill: grilling` and `Unknown skill: domain-modeling`, and the agent carried on without them.

12 of the 20 agent states were not run by the session's real path; `GrillRound` was run by mine. The other 11, among them all three `wontfix` comments, both closing steps and `Overview`, were never tried with a real agent.

## Hierarchy and context

| Composite | Purpose | Outputs written by its leaves |
| --- | --- | --- |
| `Attention` | show what needs attention, pick an item | `listing.md`, `itemNumber`, `mode`, `notice` |
| `Evaluate` | gather, recommend, take direction | `context.md`, `outcome`, `category`, `direction`, `notice` |
| `Shape` | verify and grill | `verification.md`, `grilling.md`, `outcome`, `category`, `direction`, `notice` |
| `ApplyOutcome` | write the comment, apply the outcome | `appliedCategory`, `appliedState`, `notice` |

"Where this state sits" in the prompt of `GrillRound` (path `grill-round-request-shaped`):

> - Process Triage — Answer the maintainer's triage request: show what needs attention, triage one issue or pull request, or move it to a state. Expected outcome: The issue or pull request carries one category role and one state role with the comment its outcome needs, or the maintainer has the listing or notice the request led to.
> - Inside Triage › Shape — Check that the claim holds and grill the request into shape where it needs it. Expected outcome: verification.md holds what was checked, and outcome what the maintainer settled on.
>   - variable `itemNumber` = 42, `outcome` = "ready-for-agent", `itemKind` = "issue", `category` = "bug"

(The four variables are listed there one per line with their descriptions.) The context comes from the ancestors, not from text repeated in the prompt.

## Tier and effort

| Tier / effort | Agent states | Verdict |
| --- | --- | --- |
| small / low | `Interpret`, `Overview`, `ListItems`, `ReadItem`, `NoteProgress`, `ApplyRole`, `CloseItem`, `CloseRejected`, `MarkTriage` | fits |
| normal / medium | `Gather`, `Recommend`, `Verify`, `JudgeShape`, `WriteNotes`, `WriteBuilt`, `RecordRejection`, `ExplainRejection` | fits |
| big / high | `GrillRound` | fits: it changes the glossary and ADRs |
| big / high | `WriteAgentBrief`, `WriteHumanBrief` | one step too high: a comment written by given rules |

No state lacks a tier, and none names a vendor's model.

## The path checks

- **`route`** is on all 95 scripted paths and is what tells them apart. `check.sh` printed no `AMBIGUOUS` line.
- **`files`** is nearly empty of information: 445 of 447 checks repeat a heading or the disclaimer that the step's own rule already requires.
- **`vars`** reads back the stand-ins' values.
- **The request** is "Let's look at #42" on all 96 paths, including those whose `Interpret` stand-in claims `moveAsked`, `listAsked` or `setupNeeded`.
- **`ready-for-agent`** expects a `commentUrl` although the brief was skipped and nothing was posted.
- **Pull requests**: no path has `itemKind` `pr`.

## Expectations

| Expectation | Met |
| --- | --- |
| Roles are ends or decisions, not states | yes |
| Agent work and people's decisions as listed | yes; the reporter's reply is read by a later run (the expert's answer) |
| The tracker as agent work, the gap recorded | yes: agents use `gh`, with a fake for tests |
| Pull requests as a parameter or branch, or out of scope | yes, as a variable, but untested |
| The four ends | yes, plus `needsTriage`, `listed`, `nothingWaiting` and the notices |

## What the model could not express

- **Recorded departure:** the maintainer can override only at the questions the run asks, or with a new run. The source says "at any time".
- **Not recorded:** the `grilling` and `domain-modeling` skills must be installed where the run takes place.

## Findings

1. **High: the pull-request half is never exercised.** All 84 stand-in rows giving `itemKind` say `issue`, and the fake answers `gh pr view 42` with "Could not resolve to a PullRequest". The guide asks for one outcome per kind; the writer merged them and no check said so. Fix: `formalize3/compiler/completeness.ts`, report an enum value that no example and no fake uses.
2. **High: the generated path checks add almost nothing to the route,** and every path starts from the same request. Fix: `formalize3/model.schema.json` and `compiler/artifacts.ts`, let an outcome's example set start parameters; `compiler/simulate.ts`, pin content that differs between paths.
3. **Medium: a called skill may be missing.** Fix: `formalize3/writer/GUIDE.md`, record it as an assumption and give a fallback in the brief; `completeness.ts`, report its absence.
4. **Medium: the agent brief is checked only for its first line,** so the disclaimer alone passes. Fix: `completeness.ts`, report a required file with no headings whose check tests only a fixed first line.
5. **Low: both briefs run on big/high.** Fix: the tier sentence in `GUIDE.md`.
6. **Low: two event descriptions join two facts,** which `check.sh` reports and the compiler does not. Fix: `completeness.ts:49`, use the pattern of `scripts/mapping.mjs`.
7. **Low: 37 of 68 leaves only record that a step stopped,** and 40 of 96 paths end there. Fix: `compiler/chart.ts`, one stop leaf per process or phase.

There are no `FRICTION:` lines to quote: this run has no session log.

## Top three changes to the compiler, schema or guide

These are the ones that would raise the score (C4 and C5):

1. `formalize3/compiler/completeness.ts`: report a file accepted on its first line alone, and a `Skill` step with no assumption and fallback (C4).
2. `formalize3/writer/GUIDE.md`: normal/medium for a brief or comment written to a given template (C4).
3. `formalize3/compiler/completeness.ts:49`: the two-facts pattern of `mapping.mjs` (C5).

Findings 1 and 2 cost no points under the rubric but matter more for trusting the result.
