# Evaluation: s6-to-tickets-skill, f1 (Formalize3)

**Total 21 / 24. C9 pass.** Every check was rerun on fresh copies with a frozen copy of the scripts. `process.fsm.json` below is `processes/ToTickets/process.fsm.json`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate processes` and `validate --strict`: `valid: ToTickets`, no warning. `check.sh`: `validate: ok; build: ok`. |
| C2 | 3 | All 20 scripted paths `PASS`, on both copies. Published locally (`published`) and on a tracker (`publish-issues-revised`), declined (`cancelled`), quiz loop (`quiz-changes-asked`), a cyclic draft sent back (`fetch-revised`: ticket 1 blocked by 2 and 2 by 1, trace `Draft -revise-> Draft`), agent failing (`failed`, `check-failed`). |
| C3 | 2 | Every stage and decision of the source is in the chart; the three assumed ends are the owner's answers. One point off: the missing-setup check misses its most likely case. `triageLabels` and `trackerDoc` have non-empty defaults (`process.json:28`, `:33`), so a caller who omits them passes `Setup` (probe 1). |
| C4 | 3 | The quiz is an `asks` with the source's three questions; data decisions are CEL tables; agents have a prompt, a stand-in and their tools; feedback reaches the next draft. The parallel structure is optional here and not used. See "Hierarchy" and "Agent states". |
| C5 | 2 | Descriptions are imperative and events name one fact. Three decisions' outcomes cannot be false: `process.fsm.json:377` "A reference is known to be passed or not", `:533` "known to be explored already or not", `:1153` "known to be local files or a real issue tracker". `Breakdown`'s outcome also names `quizVerdict`, which is not one of its outputs. |
| C6 | 2 | No hand-written triggers; every agent loop is bounded at 3 calls; prompts ask to look for earlier effects first. One point off: two rules accept wrong answers that their own message or brief excludes (probes 2 to 4). |
| C7 | 3 | After removing ids and the copy's folder, the end, route, visits, children (`{}` on all 20) and variables of the two copies are byte-identical, and so are the `reference.md` and `codebase.md` files. |
| C8 | 3 | `LOG.md`: 2 `Compile` (validate attempts), 1 `Check`, no `Fix`, no dead end. 296 s of machine time without the expert's wait, $1.315, 2 agent calls, 1 question round. |
| C9 | pass | `check.sh <copy> claude real-published`: `PASS real-published (published)`. It runs only `Draft` and `PublishFiles`. |

## Expectations

| Expectation | Result |
| --- | --- |
| Gather, explore optionally, draft, quiz, publish | met |
| The quiz loops; feedback reaches the draft; declining publishes nothing | met: `feedback` and the previous `tickets` are in the prompt of `agent.Draft.2.json`; `cancelled` leaves from `Quiz` |
| Drafting gives tickets and the wide-refactor sequence | met: a `kind` per ticket, and the expand–contract text is in the brief. The check on it is partial (probes 2 and 3) |
| The tracker is a branch; local file names in dependency order | met: `Tracker` leads to `PublishFiles` or `PublishIssues`; the `.scratch/<slug>/issues/<NN>-` prefix and `.md` are checked |
| Blockers first | met: `blockedBy` holds only smaller numbers. The plain loop is inside one agent call, and `MAPPING.md` does not give a reason for it |
| A cycle is caught | met |
| The parent issue is never changed | met: both publishing briefs forbid it. No path runs with a parent on a tracker |
| Ends | met |
| Outside resources are inputs, agents list their tools | met |

## Hierarchy (C4)

`Breakdown` is a real phase and a loop: a description, an outcome and declared outputs (`tickets`, `featureSlug`) that `Draft` writes. It is the only composite: the other eight states sit at the root, including the source's stages 1 and 2 (gather, explore) and 5 (`Tracker`, `PublishFiles`, `PublishIssues`). The publishing agents therefore get the root's context only, which is enough for them.

`agent.Draft.2.json`, path `quiz-changes-asked`:

> ## Where this state sits
>
> - Process ToTickets — Break a plan, spec or conversation into tracer-bullet tickets, each declaring its blocking edges, and publish them to the configured tracker once the user approves. Expected outcome: published lists every approved ticket with its identifier on the tracker and its blocking edges; else the run stopped before that, and tickets a failed publication had already created stay on the tracker.
> - Inside ToTickets › Breakdown — Draft the tickets and quiz the user on them, redrafting until the user approves the breakdown. Expected outcome: tickets holds the breakdown and quizVerdict what the user decided on it.

The context comes from the ancestors, not from hand-written text.

## Agent states

| state | tier | effort | verdict |
| --- | --- | --- | --- |
| `ToTickets/Fetch` | small | low | fits: a copy |
| `ToTickets/Explore` | normal | medium | fits: reading and judging code |
| `ToTickets/Breakdown/Draft` | big | high | fits: design |
| `ToTickets/PublishFiles` | small | low | fits: a mechanical write from data |
| `ToTickets/PublishIssues` | normal | medium | fits: an outside system, in order, with real identifiers |

No vendor's `agent.model` is set.

## Real agent (C9)

`Draft` returned four tickets: a prefactor, then three slices. The blocking edges are correct (2 on 1; 3 and 4 on 2), the glossary's words are used and amounts are in whole cents as ADR 1 asks. There are no file paths or code. `PublishFiles` wrote one file per ticket, `01-…md` to `04-…md`, in the source's template with `**Status:** ready-for-agent`, and changed nothing else in the repository (`git status`: only `.scratch/`).

`check.sh` says `not run by a real agent here: Explore Fetch PublishIssues`. The model's own examples (reference `42`, tracker `issues`, no notes) lead through all three, but the compiler chose a path with an empty reference, the local tracker and given notes. So the fake `gh`, native blocking links and sub-issues have not been tried.

## The path checks

`check.sh` prints no `AMBIGUOUS` line, and each path pins its route or its visits. Weak points:

- `quiz-changes-asked` plays the same two tickets on all three drafts, although the user asks to split ticket 2. It proves that `feedback` is stored, not that a redraft changes anything.
- `publish-issues-revised` pins `parentIssue: ""` while its stand-in publishes with parent `42`, and it passes (probe 4). The model's example contradicts the route it is played on.
- No path goes from `Fetch` to `PublishIssues`, so no path checks a non-empty parent there.
- `parentIssue`, `featureSlug` and `quizVerdict` are nearly the same on every published path and tell little.
- `setup-missing` and `setup-setup-missing-arm-1` test the same arm (`tracker == "none"`).
- `MAPPING.md` and `RESULT.md` say `Explore` sends `explored` "back to `Draft`": it is a forward move.

## Probes (scratch copies)

1. `setup-missing` with tracker `local` and `triageLabels` and `trackerDoc` omitted: the run does not stop; it reaches the quiz.
2. A contract ticket blocked by one of two migrate batches: expected `revise`, got `drafted`. The rule uses `exists` (`process.fsm.json:968`); the source and the brief say "every migrate batch".
3. An `integrate` ticket blocked by nothing: expected `revise`, got `drafted`. No rule covers this kind.
4. Published records with parent `42` when `parentIssue` is empty: expected `revise`, got `published`. The message (`:1515`) says "parent exactly parentIssue".

A cycle probe was refused, as it should be.

## What the model could not express

The model declares no departures. What the library lacks, or states without saying so:

- The published files and issues are checked only through the agent's own record. No rule can see the repository or the tracker. RESULT.md does not say this.
- When a publishing agent ends `failed` or `checkFailed` after creating some tickets, the user gets no `notice`. The owner had answered: "tell the user what was refused and which tickets are already published". The compiler raised this (`agent-failure` in `logs/findings.json`) but it was never asked.
- An approval given with "too coarse" or "edges not correct" is accepted, and those answers are dropped.

## Findings

1. **compiler, high.** An open owner question was silently dropped. `questionsOf` (`formalize3/compiler/findings.ts:142-147`) skips a generated question when the writer asks about the same source words. `agent-failure` carries the words of its first step ("fetch it and read its full body and comments"), which `reference-missing` also quotes. Fix: compare the rule or the step as well as the words, and never skip `agent-failure` for that reason.
2. **compiler, high.** The real-agent path avoids three of the five agent states. No covering route both starts from the example parameters and follows first outcomes, so `compile.ts` falls back to the shortest one. Fix: `compiler/routes.ts`: always add the route the example parameters lead to. It would also cover the parent issue.
3. **writer guide, high.** Rules are weaker than their messages, and one `counterExample` per check leaves the other clauses untested. Fix: `writer/GUIDE.md`: "every" is `.all`, never `.exists`; each clause of the message has its own counter-example. `model.schema.json` and `compiler/simulate.ts`: accept a list of `counterExamples` and evaluate each.
4. **compiler, medium.** A default hides a "not provided" branch. Fix: `compiler/completeness.ts`: report a decision branch testing a parameter for emptiness when that parameter has a non-empty default.
5. **compiler, medium.** Outcomes that are always true passed. The rule `outcome-always` is not in the run's commit (da402ce3) and is in the working copy, where it reports four outcomes of this model. Keep it.
6. **compiler, medium.** A redraft plays the same rows as the first draft. Fix: `compiler/artifacts.ts`: let the model give a second example for a step entered again, and check that it differs.
7. **compiler, low.** Wrong "back to" labels. Fix: `compiler/routes.ts:698`: compare with reachability, not with the breadth-first order.
