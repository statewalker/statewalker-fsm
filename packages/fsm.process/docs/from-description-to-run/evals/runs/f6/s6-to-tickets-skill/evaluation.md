# Evaluation: s6-to-tickets-skill, f6 (Formalize3)

Total: **23 / 24**. C9: **pass**.

Everything below was rerun with a frozen copy of the skill's scripts, on fresh copies of the work folder.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate` prints `valid: TicketFile, ToTickets` with no warning. `check.sh` prints `validate: ok; build: ok`. |
| C2 | 3 | 21 of 21 scripted paths pass on both copies, with no `AMBIGUOUS` line. Every expected end and loop has a path: published to local files and to a real tracker, declined, changes asked twice, a cycle refused, an agent failing. `check.sh` lists one step no path takes: `WriteFiles:childFailed`. |
| C3 | 3 | Every stage and decision of the source is in the chart, and MAPPING.md matches it. Nothing is invented: failure ends are marked `(assumed)` or `(engine)`. One declared departure matters to the user: local files go to the run's shared folder, not to the repository's `.scratch/`, and no step says so to the user. |
| C4 | 3 | The quiz is a form, tracker routing is a decision, local files are one `TicketFile` child per ticket, and agents have the tools they need. `Breakdown` is a real phase. Minor: `Gather` takes its tier from the role, and the publishing steps are flat at the root. |
| C5 | 2 | The writer's descriptions are imperatives, and its outcomes name cells. Five compiler-made states carry text that states no checkable fact: "What holds after Gather ended with failed is recorded." `Where`'s outcome is garbled: "Whether the configured tracker is local files is known: only when tracker is local." |
| C6 | 3 | No hand-written trigger code. The layer check passes 14 rule tables over 10,207 cases. Agent retries stop at 3, and the only other loop passes a person. Spawn keys are fixed (`ticket-file-<n>-v<visit>`). A probe with four rounds of changes and then one malformed draft still ended `published`, so user rounds do not use up the retries. The draft check has gaps (finding 1). |
| C7 | 3 | Copies `a` and `b`: for all 21 paths the end, route, visits, child count, files and variables are the same, once run ids, timestamps and folder names are normalised. |
| C8 | 3 | `LOG.md`: 2 compiles, 1 check, 1 question round, no dead end; 315 s machine time without the expert's wait, $1.352. The writer's own `check.mjs` runs inside the 263 s `Model` call are not logged, so they are not counted. |

## Expectations

| Expectation | Result |
| --- | --- |
| Gather, explore, draft, quiz, publish | met |
| Quiz loop: feedback reaches the next draft, declining publishes nothing | met. With `feedback` removed from `Draft`'s inputs, `quiz-changes-asked` fails: "Draft (visit 2) was not given what the run made: feedback is missing" |
| Tickets with title, blockers, delivery, criteria; wide-refactor sequence | met in the prompt, the `kind` field and part of the check. No path plays a wide refactor |
| Tracker branch: a file per ticket, or an agent on a real tracker | met; local files are under the shared folder (declared) |
| Dependency order | met: `blockedBy` may hold only lower numbers |
| A cycle is caught | met: `check-failed` plays a two-ticket cycle, refused three times, and ends `checkFailed` |
| Parent issue never closed or changed | met: the prompt forbids it, and the real run only read #42 and added sub-issue links |
| Ends | met; also `setupMissing`, `sourceNotFound`, `publishStopped` |
| Resources are start inputs, agents list their tools | met |

## Hierarchy and agents

`Breakdown` (`Draft`, `Quiz`) has a description, an outcome and outputs (`tickets`, `featureSlug`) that `Draft` writes. The other 12 states sit at the root. Five of them are compiler-made (`GatherFailed`, `GatherCheckFailed`, `PublishFailed`, `PublishCheckFailed`, `EndSourceNotFound`). `Where`, `WriteFiles`, `Publish` and its two failure states would make a natural publishing phase.

| Agent state | Tier, effort | Fit |
| --- | --- | --- |
| `Gather` | normal, medium (from the role) | Slightly high: it fetches and copies, so small and low would probably do |
| `Explore` | normal, medium (from the role) | Fits |
| `Draft` | big, high (its own) | Fits: this is the design step |
| `Publish` | normal, medium (from the role) | Fits: it changes an outside system and must recover from a partial attempt |

No state has a vendor's `agent.model`.

From the second `Draft` call of `quiz-changes-asked`:

> ## Where this state sits
>
> - Process ToTickets — Break a plan, a spec or a conversation into tracer-bullet tickets with their blocking edges, and publish them to the configured tracker once the user approves. Expected outcome: published lists every approved ticket with its place on the tracker and its blockers; else notice says what stopped the run, or the user left the quiz and nothing was published.
> - Inside ToTickets › Breakdown — Draft the tickets and quiz the user on them, revising until the user approves. Expected outcome: tickets holds the breakdown the user approved, with its blocking edges.

That context comes from the ancestors, not from text repeated in the prompt. The same prompt carries `tickets` and `feedback` as inputs.

## Real agent (C9)

`check.sh <copy> claude real-as-given` prints `PASS real-as-given (published)`. All four agent states ran once, with no send-back.

- `Gather` copied issue #42 and its comment.
- `Explore` reported the code, the glossary, ADR 0001 and one prefactoring chance, and left the repository unchanged.
- `Draft` made three tickets: a prefactor first, then two slices, in a chain.
- `Publish` created #43, #44 and #45 with the label, native blocking links and sub-issue links, then read them back.

One tracker read matched no canned answer in the fake (`gh api …/issues/43/dependencies/blocked_by --jq …`); the agent repeated it without `--jq` and went on. The real run did not cover the change loop or the local-file branch.

## The path checks

The scripted paths pin routes, visits, files, variables and children, and stand-ins refuse a call whose inputs were lost. Weak ones:

- `real-as-given` checks only the end.
- `quiz-changes-asked` answers "Split creating the link from the read-only page" twice, and gets the same two tickets back each time.
- `gather-gathered-arm-2` uses the invented parent issue `none-other`, a value no tracker gives.

## What the model could not express

Declared departures:

- Local files go to the run's shared folder, not to the repository.
- Local files are written at the same time; their numbers carry the order.
- When the publishing agent itself fails, the notice lists tickets to look for, not which were published.

Not declared:

- The full wide-refactor shape is asked for in the prompt but only partly checked.
- When exploration fails, the run goes on (a stated assumption) but the user is not told at the quiz.
- An answer that only corrects blocking edges, or only says "too coarse", is asked again until `changes` is filled in.

## Findings

1. **skill, high.** `Draft`'s check accepts wrong wide refactors. My probes published an `expand` with no `migrate` or `contract`, a `contract` alone, and an `integrate` ticket with no blockers. The source requires the last to be blocked by every batch.
   Fix: in `formalize3/writer/GUIDE.md` (agent, `check`), ask for each rule the brief states about a list to be in the check, in both directions, with a `counterExample` for each special shape.
2. **skill, medium.** A revised draft identical to the refused one is accepted. `Gather` and `Explore` have a "must change" test (`sentGather`, `sentExplore`); `Draft`, the only step a person sends back, has none because it returns variables, not files.
   Fix: in `formalize3/compiler/chart.ts` (the `sent<Agent>` cells, about line 308), extend the test to returned variables. In `formalize3/compiler/routes.ts`, make the second stand-in answer differ.
3. **skill, medium.** Compiler-made states have empty outcomes, which costs the point in C5.
   Fix: in `formalize3/compiler/model.ts` (`settleFailures`, about line 909, and the end states, about line 795), build the text from the cells set, for example "notice says why Gather stopped."
4. **skill, medium.** Local tickets never reach the repository, and the user is not told where they are.
   Fix: let a write step name a folder given by a parameter (`formalize3/model.schema.json`, `formalize3/compiler/chart.ts`), or require the end to report the real location.
5. **skill, low.** `real-as-given` checks only its end.
   Fix: in `formalize3/compiler/compile.ts`, give the generated real path a route and visit check that does not depend on the agent's wording.
6. **skill, low.** The compiler invents values such as `none-other` for a string cell.
   Fix: in `formalize3/compiler/routes.ts` (about line 648), use the cell's or parameter's example first.
7. **skill, low.** The tier check fires only when four steps inherit a `big` role, so `Gather` was not questioned.
   Fix: in `formalize3/compiler/completeness.ts` (`tier-by-role`, about line 270), also ask when a fetch-and-copy step inherits `normal`.

There are no `FRICTION:` lines to quote: this pipeline does not write them.

## Top three changes to Formalize3

1. `formalize3/compiler/model.ts`: write real outcomes for the compiler-made states. This is the change that would have raised the score (C5).
2. `formalize3/writer/GUIDE.md`: every rule the brief states about a list goes into the check, with a counter-example.
3. `formalize3/model.schema.json` and `formalize3/compiler/chart.ts`: let code write files into a folder given as a parameter, which removes the main departure.

Changes 2 and 3 fix real gaps, but no point was taken for them here.
