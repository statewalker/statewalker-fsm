# Evaluation: s6-to-tickets-skill, f3 (Formalize3)

**Total 22 / 24. C9: pass.** Everything was rerun on fresh copies with a frozen copy of the skill's scripts. No old log was reused.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate --strict processes` prints `valid: ToTickets`, no warning. `cli build` exits 0. |
| C2 | 3 | 28 of 28 scripted paths PASS, twice. Every expected end is covered: published (local and tracker), cancelled at the quiz, a cyclic draft sent back (`gather-revised`) and failed (`draft-check-failed`), the agent failing in each agent state. Weak checks are listed below. |
| C3 | 3 | Every stage, decision and wait of the source is in the chart. The one departure (contract and migrate batches) leaves the rule in the prompt, but its reason is wrong: see finding 3. |
| C4 | 2 | Primitives, composite, tools and tiers fit. The local publish end rests only on the agent's word: no file is ever looked at. |
| C5 | 2 | `Gather` declares `sourceNotFound` twice, with two different facts. `Explored`'s outcome states one of its two answers as the fact. |
| C6 | 3 | No hand code. Tables are pure and send one event; agent loops stop at 3 calls. One dead rule in `Gather` (counted under C5). |
| C7 | 3 | 28 homes compared: same ends, routes, instance counts (1 each) and hashes of the run's `.md` files. |
| C8 | 3 | 2 `Compile`, 1 `Check`, no dead end. 302 s of machine time without the expert's wait, $1.384, 2 writer calls, 1 question round (4 answers). |
| C9 | pass | `real-as-given` with `claude` ended `published`; `WriteTickets` was not on that path. |

## Expectations

| Expectation | Result |
| --- | --- |
| Gather, explore, draft, quiz, publish | Yes. Reference and plan are start parameters; exploration is skipped when `codebaseNotes` is given. |
| The quiz is a person's loop, feedback reaches the next draft, a decline publishes nothing | Yes. `agent.Draft.2.json` holds `feedback` and "How the previous visit ended: Split ticket 1…". `cancelled` ends before `Tracker`. The paths do not prove the feedback part (finding 1). |
| Draft outputs, wide refactor | Yes. Ticket `kind` covers prefactor, expand, migrate, contract, integrate. |
| Publishing branches on the tracker | Yes: `WriteTickets` or `CreateIssues`. |
| Dependency order | Yes. Numbers run from 1, a blocker's number is lower, the prompt creates issues in that order. |
| A cycle is caught | Yes. `b < t.number` in `Draft`'s rule; the stand-in's 1↔2 cycle is refused. |
| The parent is not closed or changed | Yes. "Do NOT close or modify any parent issue". The real run's only calls on #12 read it or add sub-issues, which the source asks for. |
| Outside resources are start inputs, tools listed | Yes: `reference`, `projectDir`, `trackerGuide`. |

## Agent states

| State | Tier, effort | Fits |
| --- | --- | --- |
| `Gather` | normal, medium (from the role) | Yes: fetch, judge what the source is |
| `Explore` | normal, medium (from the role) | Yes |
| `Draft` | big, high | Yes: design |
| `WriteTickets` | small, low | Yes: copying into a template |
| `CreateIssues` | normal, medium (from the role) | Yes: several tracker operations |

No `agent.model` is set.

## Hierarchy

One composite, `Breakdown`: draft and quiz in a loop. It is a real phase with a description, an outcome and declared outputs its leaves write (`tickets`, `featureSlug`, `stopNote`, `userVerdict`). Nothing reads `userVerdict`. The other states sit flat under the root. `agent.Draft.1.json` of `quiz-changes-asked`:

> ## Where this state sits
> - Process ToTickets — Break a plan, spec or conversation into tracer-bullet tickets, each declaring the tickets that block it, and publish them to the configured tracker. Expected outcome: published records every approved ticket with its place in the tracker and its blocking edges when the run ends published; […]
> - Inside ToTickets › Breakdown — Draft the tickets and revise them with the user until the user approves the breakdown. Expected outcome: tickets holds the breakdown the user approved, and userVerdict the user's verdict.

The context is generated from the ancestors, not written by hand.

## Real agent (C9)

Route: Gather, Explore, Draft, Quiz, CreateIssues, each accepted on its first call. What the agents left matches the outcomes:

- `context.md` holds the request, the issue's body and dana's comment. `codebase.md` has the four headings and notes that no "packed" status exists.
- `Draft` made three tickets. The third is blocked by 1 and 2, because it needs that missing status.
- `CreateIssues` made #101 to #103 in order, each with `ready-for-agent`, then two native blocking links on #103 and three sub-issues of #12.
- The prompt tells the agent to look up what is already there. The fake answered none of its lookups (`issue list`, `GET …/sub_issues`: `"matched": null`), so that instruction is untested.

## The path checks

- **Feedback loop: vacuous.** I removed `feedback` from the quiz message and from `Draft`'s inputs in a copy. `quiz-changes-asked` and `quiz-changes-asked-asked-again` still pass. Their form check is `"quiz#2": ["change"]`, which matches "A Buyer **change**s the gift note" in a ticket. All three drafts of the stand-in are also identical.
- **Local files: not checked.** After `published`, the project has no `.scratch/` folder: the stand-in writes no file, and no path checks one.
- **Duplicates.** `setup-missing` and `setup-not-configured-arm-1` take the same arm. `arm-2` has the same checks; only its parameters differ. `check.sh` prints no `AMBIGUOUS` line, because it skips paths that took the same route.
- **Same on every path with that data:** the `context.md` heading, `sourceIssue`, `featureSlug`. They tell nothing apart.
- **Good:** routes and visits pin each failure path, and the cyclic draft is a real counter-example.

## What the model could not express

- **Declared:** a contract ticket blocked by *every* migrate batch. This can be expressed. Batches belong together when they share an expand blocker; that rule, added to `Draft` in a copy, refuses a contract that misses a batch, and every other `Draft` case still passes.
- **Not declared:** an `integrate` ticket blocked by the batches. The rule asks only for some blocker, while its message says "an integrate by the batches". A probe blocked by the expand alone was accepted.
- **Not declared:** one file per ticket written by code. `write` has a fixed list of files and no `forEach`, so an agent copies data the run already holds, against the guide's own rule ("never a copy-only agent").
- **Not declared:** two outcomes of a step leading to one end. The compiler gives both the end's name, so "the tracker did not answer" and "no such reference" become one event.
- **Lost on failure:** `stopped.md` says only that the answers "did not pass the step's check". A repeated cycle is not named, though the owner's answer asks for "which step failed and why".

## Top three changes to the compiler, schema or guide

1. **`compiler/simulate.ts`** (the `forms` checks, about line 275): use only the variables the message reads, and check a multi-line value by its lines instead of skipping it. In **`compiler/artifacts.ts`**, make the stand-in's redraft differ from the first and pin it. This makes the loop paths prove what they claim.
2. **`model.schema.json`** (`fileWrite`) and **`compiler/chart.ts`**: add `forEach` to a write, so code renders one file per item. Where files must land outside the run, let the stand-in write them and the path check them. This would raise C4.
3. **`compiler/model.ts`** (`normalizeEvents`, about line 763): when two outcomes of a step go to one end, merge them into one outcome with one description, or report it to the writer. This removes the duplicate event, the duplicate `enum` value and the dead rule, and would raise C5.

## Findings

There is no session of the skill here, so there are no `FRICTION:` lines to quote. Compiler and guide findings are filed under `skill`, with the file to change.

1. **skill, high:** the feedback-loop paths pass with the feedback removed. Fix: change 1 above.
2. **skill, high:** the local publish end is accepted with no file written. Fix: change 2 above.
3. **skill, medium:** a wrong "cannot express" departure was accepted, and the weaker `integrate` rule was not declared. Fix: in `writer/GUIDE.md`, drop "a rule over a whole collection" from the departures' examples, since `all`, `exists` and `filter` express it, and show one.
4. **skill, medium:** two outcomes merged under one event name. Fix: change 3 above.
5. **skill, medium:** the reason for the last refusal is lost at `checkFailed`. Fix: `compiler/chart.ts`, hand the last refusal's message to the next step.
6. **skill, low:** the fake answers no lookup. Fix: `writer/GUIDE.md`, ask for a list response wherever a step creates something.
7. **engine, low:** `scripts/trace.mjs ambiguous` skips paths with the same route, so exact duplicates go unreported. Fix: print them as `DUPLICATE`.
