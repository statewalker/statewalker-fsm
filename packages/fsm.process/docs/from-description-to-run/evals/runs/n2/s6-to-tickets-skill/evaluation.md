# Evaluation: s6-to-tickets-skill, n2 (Formalize3)

Total **22 / 24**. C9: **pass**. Everything below was rerun on fresh copies with a frozen copy of the skill's scripts.

| id | score | evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate` and `cli validate --strict`: `valid: ToTickets`, no warning. `cli build --home <tmp>` succeeds (exit 0). |
| C2 | 3 | `check.sh`: 28 of 28 scripted paths `PASS` on both copies. Every end and loop of `expectations.md` has a path (table below). |
| C3 | 3 | Every step of the source is in the chart in order; the slicing rules, the expand–contract sequence, both templates and the three quiz questions are carried. The added steps (`AskSource`, `TakeStock`, `Remainder`, `Stopped`) come from the expert's answers or are marked `(engine)`/`(assumed)`. |
| C4 | 3 | The user's steps are `asks`; data decisions are rules; agents declare the tools they need. The plain ordered publication (no child per ticket) is allowed by the expectations. Two small tier remarks below. |
| C5 | 2 | Descriptions are imperatives and events name one fact. Two gaps: a run that published everything can end `partlyPublished`, against that end's own description; and some criteria are said to be proven by a check that does not test them. |
| C6 | 3 | Rules are CEL and their writes are plain sets. Agent retries stop at 3 calls (`rounds.max: 3`); the unbounded loops (`AskSource`, `Quiz`) go through a person. No imports beyond the generated stand-in player. |
| C7 | 3 | Copies `a` and `b`: all 28 `*.trace.json` are the same; instance counts (1 each) and `.md` files are the same in every path. |
| C8 | 2 | 4 `Compile`, 3 `Check`, 711 s of machine time, $4.571, 11 agent calls, 2 question rounds, no dead end (`LOG.md`). More than 3 compiles gives 2. |

## Expectations

| expectation | result |
| --- | --- |
| Gather, explore if needed, draft, quiz, publish | `as-given` takes all five; `published` skips exploring because notes were given |
| Quiz loop, feedback reaches the next draft | `quiz-changes-asked`: `Draft` calls 2 and 3 receive `changes` = `changes 1`, then `changes 1\nchanges 1`. Also seen with real agents (below) |
| Declining publishes nothing | `cancelled`: ends after `Quiz`, no publishing state visited |
| Ticket list and wide-refactor sequence | in `Draft`'s outputs and its check; no delivered path plays a wide refactor (finding 4) |
| Branch on the tracker, local file names | `Where`; `WriteFiles` checks each path as `.scratch/<feature>/issues/<NN>-<slug>.md` |
| Blockers first | `Draft`'s check: `t.blockedBy.all(b, b >= 1 && b < t.number)`; the publishers go in number order |
| A blocking cycle is caught | `gather-revised` (ticket 1 blocked by 2, 2 by 1: sent back, then repaired) and `draft-stopped` (refused three times, ends `workStopped`) |
| The parent is never closed or changed | the prompt forbids it, no state does it; `RESULT.md` honestly lists it as unproven |
| An agent failing | `gather-failed`, `explore-failed`, `draft-failed`, `create-issues-failed`, `write-files-failed`, `take-stock-failed` |

## C4: hierarchy, tiers, context

`Material`, `Breakdown` and `Publish` are real phases with a description, an outcome and declared outputs that their leaves write. `Explored`, `Explore` and `ExploreStopped` stand at the root, so the source's step 2 has no phase.

| agent state | tier | effort | fit |
| --- | --- | --- | --- |
| `Material/Gather` | normal | medium | acceptable; mostly a fetch and a copy, so small and low could do |
| `Explore` | normal | medium | yes |
| `Breakdown/Draft` | big | high | yes: this is the design step |
| `Publish/CreateIssues` | normal | medium | yes: follows a tracker guide, with retries and links |
| `Publish/WriteFiles` | normal | medium | generous: fills a fixed template at a fixed path |
| `Publish/TakeStock` | small | low | yes: a lookup with clear rules |

No state lacks a tier or an effort, and none names a vendor's model. The chart states each one; in the model, the four normal and medium ones come from the role.

"Where this state sits", from the C9 run's `agent.Draft.1.json`:

> - Process ToTickets — Break a plan, spec or issue into tracer-bullet tickets the user approves, and publish them to the configured tracker. Expected outcome: published holds each approved ticket's identifier when all are out; partial.md, stopped.md or setupNotice says what is missing otherwise.
> - Inside ToTickets › Breakdown — Draft the tickets and quiz the user on them until they approve. Expected outcome: tickets holds the breakdown the user approved, and feature its slug.

This is generated from the ancestors, not hand-written.

## C5: the two gaps

1. **Everything published, reported as a partial failure.** `stockTaken` always leads to `Remainder`. I gave `TakeStock`'s stand-in both tickets as published in a scratch copy: the run ended `partlyPublished`, and `partial.md` listed both tickets (#21, #22) under "Published" with an empty "Not published". The end says "Publishing stopped before every ticket was confirmed", which is then false. The last review found this (`RESULT.md:103`) and it was left open.
2. **Proof claimed that is not there.** `MAPPING.md:145` says "The material has the request, its full body and its comments." is proven by "a check on what Gather returns". That check only tests that the three headings exist and that `parentIssue` fits the event. Likewise the publishers' checks compare the agent's own records with the tickets; nothing reads the tracker or the files.

Smaller: `Material`'s and `Breakdown`'s outcomes are false on their failure exits. Six of the 19 leaves (`GatherStopped`, `ExploreStopped`, …) only record that another state gave no result.

## The path checks

- No `AMBIGUOUS` line. Each path pins its route, visits, forms, files and variables.
- Three pairs with the same end differ in `visits` only: `as-given`/`explore-revised`, `published`/`gather-revised`, `take-stock-stock-taken`/`take-stock-revised`. That is the retry they are there to show, so they are not vacuous.
- `quiz-changes-asked` is weak: all three drafts are identical and the requested change is `changes 1`, so `quiz#1`, `quiz#2` and `quiz#3` pin the same text. Only `vars.changes` and the visits show the loop.
- One pair of 49 is unproved by any path: `Material/AskSource:reask`.

## C9: real agent

- `check.sh a claude real-as-given`: `PASS real-as-given (published)` in 95 s, with `Gather`, `Explore`, `Draft` and `CreateIssues` run by Claude, one call each. `material.md` has the issue's body and maria's comment. `code.md` has the glossary, the ADR and a real defect (`addItem` returns every Shopper's Cart). `Draft` made four tickets, the prefactoring first. The fake tracker's log shows four `issue create`, four sub-issue links to #12 and the native blocking edges 22←21, 23←22, 24←21 and 24←22. No call closes or edits #12.
- An extra run of mine, on local files with one round of changes ("merge listing and restoring", "label them needs-triage"): `PASS (published)` in 117 s. The second draft had three tickets instead of four, and three files were written under `.scratch/saved-carts/issues/`, in the source's template, with `**Status:** needs-triage`.
- `TakeStock` was not run by a real agent.
- In the first run the agent put its issue bodies in `/tmp/ticket-bodies/`, a fixed folder outside the run. Two runs at once would overwrite each other's.

## What the model could not express

- `RESULT.md` lists no departure, and I found none that is missing.
- What the library lacks: a success route when the stock take finds every ticket out; a check of the tracker or the files that does not rest on the agent's word; proof that the parent issue is untouched; a refusal in `Setup` when the tracker is remote and `trackerGuide` is empty.

## Findings

There are no `FRICTION:` lines: this session has no log of the skill's kind. `skill` here means Formalize3.

1. **skill, high.** A complete publication can end `partlyPublished` (C5, gap 1). Fix: `formalize3/writer/GUIDE.md`: a step that looks up what an interrupted effect achieved has one outcome for "all of it is there", routed to the successful end, and one for "some is missing". Have `compiler/completeness.ts` report a lookup step after a failure whose only outcome leads to a non-success end.
2. **skill, medium.** `RESULT.md:100-102` lists three findings as open that the final model has repaired: `Draft` sets a `label` cell, `Quiz` shows it and both publishers use it. My local run published with `needs-triage`. Fix: `formalize3/compiler/review.ts` (line 209): recheck open findings against the final model, or print the round each was raised in.
3. **skill, medium.** Acceptance proofs are overstated (C5, gap 2). Fix: `formalize3/compiler/acceptance.ts`, `proofOf`: do not print "a check on what … returns" for every outcome with a `check`; say "headings only" or "the agent's own record" where that is all it tests, and list those in `RESULT.md`.
4. **skill, medium.** The wide-refactor rules are never exercised: no path and no row of `processes/cases.json` holds an `expand`, `migrate` or `contract` ticket. I tried four drafts in a scratch copy and the rule was right on all four (a full sequence accepted; a missing contract, a contract missing a batch, and a late prefactoring refused). Fix: `formalize3/model.schema.json` and `compiler/simulate.ts`: allow several `examples` and `counterExamples` per outcome and write each to `cases.json`.
5. **skill, low.** The quiz loop replays the same draft. Fix: `formalize3/compiler/simulate.ts`: let an outcome give a second-round example, and use realistic text for a change request.
6. **skill, low.** `CreateIssues` is not told where to put body files. Fix: `formalize3/compiler/artifacts.ts`: add to prompts with `Bash` that scratch files go in the agent's own working directory.
7. **skill, low.** `Setup` accepts a remote tracker without a `trackerGuide`. Fix: `formalize3/writer/GUIDE.md`: a setup decision tests every parameter the later agents need to reach the system.
8. **skill, low.** One `<State>Stopped` leaf per agent state adds six bookkeeping states. Fix: `formalize3/compiler/model.ts` (about line 1064): set the reason in the failing state's rule, if the engine allows it.

## Top three changes to the compiler, its schema or the guide

1. `formalize3/writer/GUIDE.md` and `compiler/completeness.ts`: the "all of it is there" outcome after an interrupted effect (finding 1). Would raise C5.
2. `formalize3/compiler/acceptance.ts`: say what a check really tests (finding 3). Would raise C5.
3. `formalize3/writer/GUIDE.md`: one more line on bounds. The fourth compile, which cost the C8 point, followed a second round of review fixes. Four of the 15 findings sent to the writer were about `TakeStock`, the step added in the first fix, and three of those were the same missing `triageLabels` input: a step added in a fix must read every input its sibling steps read for the same act.
