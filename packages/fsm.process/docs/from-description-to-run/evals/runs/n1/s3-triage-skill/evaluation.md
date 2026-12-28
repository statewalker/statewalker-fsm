# Evaluation: s3-triage-skill, n1 (Formalize3 compiler)

Total: **21 / 24**. C9: **pass**. Rerun on fresh copies `a` and `b`, one after the other, with a frozen copy of the skill's scripts. The real-agent path and five probe paths written by the evaluator ran on further copies.

The library is sound and a real-agent run did its work correctly. Points are lost on two source rules that one route skips (C3), on contract statements that nothing proves or that do not hold (C5), and on five compiles (C8).

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate --strict processes`: `valid: Triage`, no warning. `cli build` succeeds. `check.sh`: `validate: ok; build: ok` on both copies. |
| C2 | 3 | 112 of 112 scripted paths pass on both copies. The expected ends are all reached: `readyForAgent` (20 paths), `readyForHuman` (7), `closed` (5), `waitingOnReporter` (9). The needs-info return is `standing-stale-*`, the grilling loop `round-round-answered`. Not covered by the session: a PR, an item picked from the list, an item already implemented, and a reopened direction (see Paths). |
| C3 | 2 | Every stage, decision and person is in the chart, and the additions are marked `(engine)` or `(assumed)`. Two rules are skipped on one route each, both reproduced (see Fidelity). |
| C4 | 3 | People are `asks`, routing is CEL tables, agent work has prompts, stand-ins and tools. The tracker is reached by agents through `gh`, with a fake. Hierarchy and tiers are judged below. |
| C5 | 2 | Descriptions are imperatives and most outcomes are checkable. Four faults are listed below. |
| C6 | 3 | No hand-written trigger or handler: CEL tables only. `cases: ok (52 table leaves, 39133 cases)`. Agent retries stop at 3 calls. `Path` > `Verify` > `Path` ends because each `Verify` event that returns to `Path` sets `verification`. All other loops pass through a person. |
| C7 | 3 | The verdicts of `a` and `b` are the same, and all 112 traces are identical after run ids and folders are normalised (end, steps, visits, children, files, vars, forms). No path spawns children. |
| C8 | 2 | `LOG.md`: 5 `Compile` (validate attempts), 4 `Check` runs, 3 `Fix` visits, no dead end. Machine time 1323 s, 11 agent calls, $6.159, 2 question rounds. |
| C9 | pass | `check.sh c claude real-as-given`: `PASS real-as-given (readyForAgent)`. |

## Fidelity (C3)

1. **A state named on stopping a grilling skips the unusual-transition check.** The source says "flag transitions that look unusual and ask before proceeding". `Round.stateNamed` goes straight to `Comment` (`model.json:2758`, `:2798`), past `Transition` and `ConfirmUnusual`. Probe `probe-stop-unusual`: an item at `ready-for-agent`, grilled, then stopped with `wontfix`, ends `closed` by `… asking > stateNamed > closing > enhancementRejected > scopeDrafted > applied > closed`. No confirmation is asked. The stop also sets `closeReason` to `rejected` without asking why (`model.json:2764`). Both readers of the second review round reported the bypass, and it was left open.
2. **A grilling the maintainer asks for can be dropped in silence.** The owner's answer i5 says the maintainer "can tell it to skip or to grill". `Path.fleshable` (`model.json:2249`) holds only for the two ready states, or for needs-info with a confirmed claim. Probe `probe-grill-needs-triage`: `grilling: grill` with `needs-triage` ends `leftInTriage` with no round asked. The model's assumption covers this case, but the form does not tell the maintainer.
3. Smaller: `Interpret` keeps only the item and the state. The reason in "move #42 to wontfix, we will not support IE" is lost unless it is typed again at `ConfirmMove`. This comes from reading the model and the first review; it was not run.

The one departure (an override in the middle of an agent's work) and the two out-of-scope sentences are fair.

## Hierarchy, context and tiers (C4)

`Attention`, `Item`, `Direction`, `Grilling` and `Comment` are real phases. Each has a description, an outcome and declared outputs that its leaves write. "Where this state sits" from the C9 run, `agent.ReadItem.1.json`:

> - Process Triage — Take the maintainer's request on the issue tracker to its answer, or one issue or PR to the state the maintainer directs. Expected outcome: The item carries the state and category the maintainer directed, or the question asked is answered; else nothing further is applied.
> - Inside Triage › Item — Read the item and settle where it stands. Expected outcome: item.md holds the item, and stateRoles its one state role or none.
>   - variable `acceptedReport` = null — The last accepted value of report: the run keeps a refused answer's in report itself.
>   - variable `mode` = "look" — Whether the item is triaged or moved directly.

The context comes from the ancestors. `acceptedReport` is the compiler's own bookkeeping and is noise to an agent.

| Agent states | Tier, effort | Judgement |
| --- | --- | --- |
| `Interpret`, `Lookup`, `ListWaiting`, `MarkTriage` | small, low | fits: classification, queries, one label change |
| `ReadItem`, `Explore`, `Recommend`, `Verify`, `Judge` | normal, medium | fits: reading, searching, judging |
| `AgentBrief`, `HumanBrief`, `Notes`, `CloseNote`, `ScopeNote`, `PartialNote` | normal, medium | fits: writing against rules |
| `Apply` | normal, medium | fits: mostly mechanical, but it changes an outside system and must hold back |
| `Grill` | normal, medium | acceptable: it models the domain and edits ADRs, so big would also be fair |

No state names a vendor's model.

## Goals and events (C5)

- **A proof that proves nothing.** `Grilling`'s criterion "No open question would change the brief, or the maintainer stopped" is said to be proven by `Wish` (`model.json:841`). `MAPPING.md` prints "code works it out at Wish". `Wish` only tests `grillWish == "grill"`, before any question is asked.
- **`noChange` can say too little.** An unlabelled item gets `needs-triage` before the maintainer is asked. Declining at `Direct` then reports "No direction was given: no outcome was applied.", with no word of the label change. The first review left this open.
- `Round.stateNamed` and `Round.stopped` each join two facts, as `check.sh` says on every run.
- The goals of the 17 `…Stopped` states only repeat their outcomes.

## Paths

- `check.sh` prints no `AMBIGUOUS` line. `route`, `visits` and `vars` pin what each path is for.
- The `files` checks are weak: headings, and for comments the disclaimer line. The posted text is not told apart between outcomes.
- 13 pairs share one route. Most differ by a retry or an answer. `direct-directed-arm-1-unverified` and `verify-tracker-down` take the same route to the same end.
- 43 of the 112 paths end in `workStopped`, while four real branches have none. `logs/data.txt`: "no generated path sends picked (a path made for it stops: Direct sends reask, not directed) … pullRead … directionReopened … closesNow".
- The library does handle these four. The evaluator's probes `probe-pick-pr` (`readyForHuman`), `probe-implemented` (`closed`) and `probe-reopen` (`readyForHuman`) pass. This is a gap in the generated tests, not in the process.

## C9: the real agent

Route: `named > issueRead > consistent > stale > marked > explored > recommended > directed > usual > unverified > confirmed > fleshable > leftOpen > clearEnough > agentNext > briefed > applied > readyForAgent`. Nine agent states ran. No agent loop was taken, and eight states did not run: `CloseNote Grill HumanBrief ListWaiting Lookup Notes PartialNote ScopeNote`.

The files match the outcomes. `verification.md` reproduces the bug (5 for 15) with its code path. `comment.md` opens with the disclaimer and has testable acceptance criteria. The `gh` log shows one comment, then the labels `bug` and `ready-for-agent` added and `needs-triage` removed. The repository is unchanged.

Two faults showed:

- The `Direct` form contradicts itself: "Item #42, now needs-triage." is followed by "The issue has no labels yet". `item.md` is written before `MarkTriage` and is not refreshed.
- **The fake PR is already merged.** `git merge-base --is-ancestor format-price main` succeeds in the fixture, because `fixtures/setup.sh:18` runs `git checkout -B main` while on `format-price`. A real agent triaging PR #43 would find `formatPrice` on `main` and take it for already implemented.

## What the model could not express

- Declared: "The maintainer can override at any time" works at forms and through a new run, not while an agent works.
- Nothing in the process proves nine criteria (`RESULT.md`, "Acceptance criteria nothing proves"), among them that the claim was tried by running it and that the item carries one category. Code cannot read the tracker, so the agent's word stands.
- Beyond these, the evaluator found nothing the source asks that the library lacks. The faults above are in the model or the compiler.

## Findings

There are no `FRICTION:` lines: `LOG.md` is written by the driver. Reviews and `logs/data.txt` are quoted instead.

1. **skill, high** (`formalize3/compiler/completeness.ts`): a gate can be bypassed. Review 2: "A state named when stopping the grilling goes straight to Comment and Apply without passing the new unusual-transition check." `GUIDE.md:62` has the rule, but nothing checks it. Fix: when a decision guards a cell (`Transition` on `direction`), report every step that sets that cell and reaches an outside effect without passing the decision.
2. **skill, high** (`formalize3/compiler/artifacts.ts:1199`): a commit on `main` after a branch contains the branch. Fix: create a new branch from `main`, and return to an existing one with a plain `git checkout`. Correct the wording in `model.schema.json:308`, and report an open PR whose branch is already in `main`.
3. **skill, medium** (`formalize3/compiler/routes.ts`, `compile.ts:505`): four branches have no path. `Path.closesNow`'s example gives `existingAt: "src/total.js, total()"`, but `Explore`'s stand-in still returns `none`, so `Direct` asks again. Fix: carry a branch example's cells back to the stand-in of the agent step that writes them, and try another route when the first one stops.
4. **skill, medium** (`formalize3/compiler/acceptance.ts:56`): any step that is not an agent, a form or a spawn counts as proof. Fix: accept a decision as proof only when it reads a cell the criterion is about, and refuse one that runs before the work it is said to prove.
5. **skill, medium** (`formalize3/compiler/review.ts:156`): a medium finding that is not `simple` is never sent to the writer, even when it quotes the source. Fix: send those that carry a `source` quote.
6. **skill, low** (`formalize3/writer/GUIDE.md`): add that an answer the form offers must have an effect in every state it can be given with, or the form says it has none; and that a run which changed an outside system says so on every end.

## Top three changes

1. `formalize3/compiler/completeness.ts`: report routes that go round a gate (C3).
2. `formalize3/compiler/acceptance.ts`: refuse a proof by a step that does not read what the criterion is about (C5).
3. `formalize3/compiler/review.ts`: send medium findings that quote the source to the writer (C3, C5).

The fixture fix (finding 2) would not have raised this score, but it should come first for real-agent PR runs.
