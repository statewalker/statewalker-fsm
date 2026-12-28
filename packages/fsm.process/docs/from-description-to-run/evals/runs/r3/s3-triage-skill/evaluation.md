# Evaluation: s3-triage-skill (Formalize3, r3)

**Total: 21 / 24. C9: fail.** The model is faithful to the source and all 71 scripted paths pass twice. The real agent cannot finish, because the generated fake tracker cannot hold two labels. The path generator also leaves the PR branch, the grilling loop and most of the full evaluation's outcomes untested; I ran those by hand and they work.

Everything below was rerun on fresh copies with a frozen copy of the scripts.

## Scores

| Criterion | Score | Evidence |
| --- | --- | --- |
| C1 Valid and built | 3 | `check.sh`: `validate: ok; build: ok`; `logs/check/validate.txt`: `valid: Triage`, no validator warnings. The `NO CASE` and "joins two facts" lines come from check.sh's own layers, not from `cli validate`. |
| C2 Every path runs | 2 | 71 of 71 paths pass. The four expected ends are reached: `readyForAgent` with a brief (`draft-brief-revised`), `readyForHuman`, `wontfix`, `needsInfo`. The expected needs-info loop is not covered: the only path where the reporter replied (`resolve-conflict-resolved`) stops at `EnterTriage:notApplied`. That is 4 of 5. No path sends `prRead`, `enteredTriage` or `shaped` either. |
| C3 Fidelity | 3 | Every stage, decision and person of the source has a state, including label setup, conflicting roles, the three buckets, the redundancy and prior-rejection checks, verification before grilling, the three kinds of wontfix, the unusual-move flag and the quick override. PRs are a parameter (`prsInScope`) and an event (`prRead`). The disclaimer is a constant checked on every draft. Waiting for the reporter is declared out of scope, with how a later run resumes. Nothing material is invented. |
| C4 Right primitives | 2 | People are forms, decisions are CEL tables, agents have the tools they need, and drafting is separate from posting. Against it: the "Apply the outcome" phase was dissolved, leaving 36 direct children of the root, and `ApplyNeedsInfo` + `NameRoles` duplicate `ApplyRoles` (`process.fsm.json:5918`, `:5968`, `:6123`). |
| C5 Goals and events | 2 | Descriptions are imperatives and outcomes name cells. Two events join two facts (`process.fsm.json:2266`, `:3468`), both flagged by check.sh. |
| C6 Code | 3 | No trigger code: CEL event tables only. All 20 agent states have `rounds: max 3`; the loops without `rounds` pass through a person. Effect prompts look before they act ("unless the same comment is there already"). |
| C7 Reproducible | 3 | Copies a and b: 71 of 71 same ends; the 71 traces (steps, visits, files, vars, forms, children) have 0 differences once paths are normalised. |
| C8 Effort | 3 | 2 compiles, 1 check run, no dead end; 859 s of machine time, $3.06, 2 agent calls, 1 question round. The findings on untested branches were left open. |

## C9: fail

`FAIL real-check-transition-usual-arm-1 (expected readyForAgent, got stopped)`, with the note "ApplyRoles stopped: its answers did not pass the check".

- Every step before it did good work. `context.md`, `recommendation.md` and `verification.md` are accurate (the claim was reproduced: got 5, expected 15). `comment.md` starts with the disclaimer and is a complete agent brief. It was posted once.
- `ApplyRoles` was refused three times. The agent reported the cause itself: "The gh CLI in this environment replaces the item's whole label set on every edit, so two labels cannot be held together."
- Reproduced directly on the fake: `--add-label bug --add-label ready-for-agent` reads back `[{"name":"bug"}]`; `--add-label bug,ready-for-agent` reads back one label with that whole name.
- Diagnostic rerun on a scratch copy whose fake `gh` really adds and removes labels, library untouched: `PASS real-check-transition-usual-arm-1 (readyForAgent)`. So the chart and prompts are sound on this route, and the fake alone caused the failure.

## Hierarchy and context

- Composites: `Attention`, `Intake`, `Evaluate` and `Override` are real phases, each with a description, an outcome and declared outputs that its leaves write.
- `DraftComment` was in the model (`model.json:773`) and the compiler dissolved it, so the seven drafting agents see only the root above them.
- Context reaches the agents from ancestors, as in Gather's real prompt:

> ## Where this state sits
> - Process Triage — Move an issue or external pull request through the triage states as the maintainer asks, or show which items need attention or are ready. Expected outcome: The item carries one category role and one state role with the comment its state asks for, or the list asked for is shown; else a note says why not.
> - Inside Triage › Evaluate — Gather the item's context, recommend, verify the claim and grill where needed, until the maintainer settles the outcome. Expected outcome: category and state hold the outcome the maintainer settled.
>   - variable `title` = "Cart total ignores the quantity" — The item's title.
>   - variable `currentState` = "needs-triage" — The one state the item is in; none when it is unlabeled.

## Agent states

No state names a vendor's model, and none lacks a tier or an effort.

| State | Tier | Effort | Judgement |
| --- | --- | --- | --- |
| Interpret | small | low | fits |
| ListAttention | normal | medium | fits; rules are clear, so small would probably do |
| ListReady | small | low | fits |
| ReadItem | small | low | fits |
| EnterTriage | small | low | fits |
| Gather | big | medium | fits: code across files |
| Recommend | normal | medium | fits |
| Verify | big | medium | fits: reproduces in code |
| Grill | big | high | fits: domain modelling |
| DraftBrief | big | medium | fits |
| DraftHumanBrief | big | medium | fits |
| DraftNotes | normal | medium | fits |
| DraftImplemented | normal | medium | fits |
| DraftBugRejection | normal | medium | fits |
| DraftRejection | normal | medium | fits |
| DraftProgress | normal | medium | fits |
| PostComment | small | low | fits |
| ApplyRoles | small | low | fits |
| ApplyNeedsInfo | small | low | fits (duplicate of ApplyRoles) |
| CloseItem | small | low | fits |

## Path checks

- They are strong: the 71 scripted paths pin their full route and most pin visits, form texts, file headings and variables. There are no `AMBIGUOUS` lines.
- They are unbalanced: 36 of 71 end in `stopped` and 9 in `cancelled`. Only one ends in `wontfix`, through the quick override.
- The real-agent path pins only its end.
- `RESULT.md` lists 56 dropped routes. I wrote four paths for what they would have covered: probe-grill (4 question rounds, then shaped), probe-pr-rejected (PR, claim failed, rejected enhancement, closed), probe-reentry (needs-info, reporter replied, back to needs-triage, needs-info again), probe-picked (picked from the list, unlabeled, rejected bug). All four pass once the default stand-in rows are repaired, so the chart is right there and only the tests are missing.

## Expectations

| Expectation | Met |
| --- | --- |
| Roles are ends or decisions, not a copy of the label list | Yes |
| Agent work and people are the right ones | Yes; the reporter's answer comes in a later run |
| Tracker and disclaimer modelled, gap recorded | Yes: `gh` through agents, a fake, drafts in `comment.md` |
| PR branch present or declared | Yes, but no generated path takes it |
| Ends: agent, human, wontfix, needs-info | Yes |

## What the model could not express

- `RESULT.md` declares no departures ("None."), and I found no request of the source that the model misses.
- The nearest gap is the reporter: the process cannot wait on a person who answers on the tracker, so the needs-info loop spans two runs. It is recorded under "Out of scope", not as a departure.
- What the library lacks is in the fake's language: `keep` holds one text, so a tracker item with a set of labels, added and removed, cannot be described.

## Top three changes

1. `formalize3/compiler/artifacts.ts` and `model.schema.json`: give the fake a real label set, and replay each effect step's example against the fake. This fixes C9.
2. `formalize3/compiler/routes.ts` and `simulate.ts`: choose an agent outcome by whether its check holds on the route's data. 40 of the 56 dropped routes stop there; recovering them would raise C2.
3. `formalize3/compiler/chart.ts` (`prunePhases`) and `writer/GUIDE.md`: keep a phase that is a numbered stage of the source, and do not split one effect into two agent steps. This raises C4.

## Findings

1. **compiler, high.** C9 fails because of the generated fake, not the agents. In fixtures/.server/gh.mjs a `keep` response stores one value: the first --add-label argument, overwriting the last. The model's read-back shows {{kept.labels42}} as one label. `--add-label bug --add-label ready-for-agent` reads back as [bug]; `--add-label bug,ready-for-agent` as one label "bug,ready-for-agent". ApplyRoles needs category and state together, so no agent can pass it. Scripted paths never call the fake, so check.sh stays green.
   Fix: formalize3/compiler/artifacts.ts (the fake template, about line 1280): keep labels as a set per item, splitting repeated and comma-separated --add-label and applying --remove-label; add a labels response field to model.schema.json (beside `keep`/`add`) and use it in the GUIDE's fake paragraph. Then replay each effect step's example against the fake: write, read back, compare with the outcome's check.
2. **compiler, high.** 56 generated routes are dropped, 40 of them with `ApplyRoles sends revise`. A trace of the compiler shows why: these routes give ApplyRoles an outcome that its state does not allow, mostly the first one, readyForAgent (e.g. verify-claim-failed: ...triageSettled > triageRoleDue > readyForAgent with state=needs-triage). The check rightly refuses it. Never tested as a result: prRead, claimFailed, detailMissing, shaped, roundAnswered, humanSettled, wontfixSettled, picked, three drafts' success. The writer is told to add examples, which cannot help.
   Fix: formalize3/compiler/routes.ts and simulate.ts: when an agent outcome's check reads vars.*, choose the outcome whose check holds on the simulated data, and extend the route from there. When a replay breaks on such a step, retry with the sibling outcomes before dropping it. Report it as a compiler limit, not as a missing example.
3. **compiler, high.** The default stand-in rows fail their own checks. defaultRow inserts `Round {{visit}} of ...` directly under the first `## ` heading, so Recommend's `## Recommendation\s+Category:` and ListAttention's `## Unlabeled\s+Count:` no longer match. Any path without its own rows ends in `stopped`. My four probe paths all did until I removed the line.
   Fix: formalize3/compiler/artifacts.ts `marked` (line 217) / `defaultRow` (line 260): append the line at the end of the file, and run every default row through its outcome's check at compile time.
4. **compiler, medium.** The phase DraftComment (source step 5, "Apply the outcome") was dissolved: `it shares 3 cell(s) inside while 11 cross it`. The root has 36 direct children: 22 working states or phases and 14 generated `*Stopped` leaves. The drafting agents see only the root in "Where this state sits", not their stage.
   Fix: formalize3/compiler/chart.ts prunePhases: keep a phase that quotes a numbered stage of the source and whose alternatives all write one result cell (comment.md); do not count optional reads. Generate one Stopped leaf per composite instead of one per agent.
5. **writer-guide, medium.** ApplyNeedsInfo is a copy of ApplyRoles for one value of state (same brief, reads, writes, tier), and NameRoles exists only to choose between them. ApplyRoles already sends one event per state.
   Fix: formalize3/writer/GUIDE.md: one effect on one resource is one agent step with an outcome per result; do not split it by the value it writes. Add a check in compiler/completeness.ts for two agent steps whose briefs are the same.
6. **writer-guide, low.** Two events join two facts (check.sh flags both): EnterTriage.notApplied "found the item changed meanwhile and left it", Settle.wontfixSettled "settled on wontfix and said why". The finding reaches RESULT.md but is not sent to the writer.
   Fix: formalize3/compiler/findings.ts: send the "joins two facts" lines to the writer; GUIDE.md already states the rule.
7. **compiler, low.** The real-agent path carries sampled filler: Direct's optional field is answered "Direction 1". The Verify agent commented on it ("recorded only as 'Direction 1', which gives no specific instruction"). The real path also pins only its end, and the override paths keep the request "Let's look at #42", which asks for no move.
   Fix: formalize3/compiler/routes.ts: leave an optional text field without an example blank in the real path, and take an override route's request from the outcome that sends it.
8. **compiler, low.** RESULT.md says of the reference docs "No fake: the agents' outputs record what would be sent", but fixtures/triage-docs/ holds fakes of both documents and the paths use them.
   Fix: formalize3/compiler/compile.ts (about line 779): name the files of a role whose fake has `files` only.
9. **scenario, low.** expectations.md lists ends but only hints at loops ("needs-info loop") and does not name the grilling loop, so C2's denominator is open to reading.
   Fix: expectations.md: list the loops to be run (reporter replied and re-triaged; grilling of two rounds or more).

There are no `FRICTION:` lines to quote: `LOG.md` is written by the driver from its metrics.
