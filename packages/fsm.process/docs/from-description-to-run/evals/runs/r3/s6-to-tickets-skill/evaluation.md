# Evaluation: s6-to-tickets-skill, r3 (Formalize3 compiler)

Rerun on two fresh copies (`a`, `b`) with a frozen copy of the skill's scripts; the real agent, my probes and my mutations ran on further copies. `F` is `processes/ToTickets/process.fsm.json`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate processes`: `valid: ToTickets`, no warning. `check.sh`: `validate: ok; build: ok`. |
| C2 | 3 | `check.sh` exits 0 on both copies, 24 of 24 PASS, no `AMBIGUOUS` line. Every expected end and loop is covered (table below). |
| C3 | 3 | All five steps of the source, both tracker branches, the quiz loop and the setup check are in the chart and quoted in `MAPPING.md`. The frontier paragraph is out of scope with a fair reason (it says how published tickets are worked). Added ends (`noSource`, `notPublished`, `cancelled`) are marked assumed and were put to the expert. |
| C4 | 2 | The quiz is an `asks`, data decisions are event tables, agents have scripted stand-ins, and tiers fit. Two gaps: the prompts send every real tracker to `gh` although `tracker` accepts `linear` and `other` (finding 2), and the publishing region is not a phase (finding 8). |
| C5 | 2 | Descriptions are imperative and most outcomes name cells; `Breakdown`'s outcome (`tickets`, `quizVerdict`) is written by its children. But two compiler-made states state no fact (finding 6), and the root outcome does not hold when `Explore` or `DraftTickets` fails (finding 7). |
| C6 | 3 | CEL event tables only; no handler or trigger code, spawn or increment. Each agent loop is bounded (`rounds.max` 3); the unbounded loop has the user in it. Two checks are weaker than intended (findings 4 and 5). |
| C7 | 3 | All 24 `trace.json` files are equal after normalising times, run ids and folder names. One instance per run and the same file hashes on both copies. |
| C8 | 3 | 2 `Compile`, 1 `Check`, no repair round or dead end. 318 s machine time, 2 agent calls, $1.406 (`LOG.md`). |
| C9 | pass | `check.sh <copy> claude real-as-given`: `PASS real-as-given (published)`, one call per agent. |

**Total: 22 / 24**

## Expected paths

| expectation | path | result |
| --- | --- | --- |
| published, real tracker | `published`, `as-given` | PASS |
| published, local files | `publish-files-revised` | PASS (agent's record only; no ticket file is written by the stand-in) |
| changes asked, new draft, feedback carried | `quiz-changes-asked` | PASS; removing the feedback makes it fail |
| declined | `cancelled` | PASS |
| a cycle is sent back | `fetch-source-revised` (first draft has 01 and 02 blocking each other) | PASS |
| an agent fails | `failed`, `check-failed`, `publish-*-failed`, `fetch-source-failed` | PASS |

The parent issue: no step is told to write to it beyond linking sub-issues, which the source asks for. This is an instruction, not a check (declared departure).

## My probes (all pass)

- Four rounds of changes, then approval: the draft limit of 3 does not count the user's rounds.
- A cycle three times ends `checkFailed`; an unchanged redraft three times ends `checkFailed`.
- A contract not blocked by every migrate, an integrate not blocked by the contract, and an expand alone are each sent back.
- A reference with no earlier exploration ends `published`; a custom label ends `published`.
- Two probes pass that should not: a wrong parent (finding 4) and a vague notice (finding 5).

## Are the path checks real?

I changed one thing at a time in the chart and ran the unchanged paths.

| change | caught? |
| --- | --- |
| feedback not passed to the redraft | yes, both `quiz-changes-asked` paths |
| the lower-number rule on blockers removed | yes, `fetch-source-revised` |
| the quiz no longer shows the tickets | **no** |
| the label rule removed from `PublishIssues` | **no** |
| the whole wide-refactor rule removed from `DraftTickets` | **no** |

- Routes, visits and `$given` (what each agent must receive) make the paths distinct.
- `published` in `vars` is the stand-in's own answer; on `published` it pins a wrong parent.
- `feature`, `quizVerdict` and `feedback: ""` are the same on every published path and tell little.

## Hierarchy, tiers and prompts (C4)

`Breakdown` is the one composite and a real region: draft and quiz until approved. It has a description, an outcome and declared outputs its leaves write, and keeps `feedback` local.

| agent state | tier | effort | fit |
| --- | --- | --- | --- |
| `FetchSource` | small | low | copying: fits |
| `Explore` | normal | medium | fits |
| `DraftTickets` | big | high | design: fits |
| `PublishFiles` | small | low | a fixed template: fits |
| `PublishIssues` | normal | medium | several calls and edges: fits |

No `agent.model` is set. From `agent.DraftTickets.1.json` of `as-given`:

> ## Where this state sits
>
> - Process ToTickets — Break a plan, spec or conversation into tracer-bullet tickets with their blocking edges, and publish them to the configured tracker once the user approves. Expected outcome: published names each approved ticket's file or issue with its blocking edges; else notice says what is missing and which tickets a stopped publishing left on the tracker, or quizVerdict says the user dropped the breakdown.
> - Inside ToTickets › Breakdown — Draft the tickets and quiz the user on them, drafting again until the user approves. Expected outcome: tickets holds the breakdown and quizVerdict what the user decided on it.

The inputs follow with values and descriptions, so the context comes from the chart and not from repeated text.

## The real run (C9)

- `source.md` holds the issue's body and its comment.
- Three tickets: one prefactor, then two vertical slices with user-facing text and testable criteria, no file paths.
- The fake tracker's log shows issues 42 to 44 created in order, labelled `ready-for-agent`, linked as sub-issues of 41, with native edges 43 by 42 and 44 by 43. The agent read them back.
- `Explore` and `PublishFiles` were not run by a real agent.

## Findings

There are no `FRICTION:` lines to quote: `LOG.md` is written by the driver.

1. **skill, high.** The quiz form, the source's central step, is checked by no path. I replaced its message with 'Do you approve the breakdown?' (no tickets, edges or deliverables): validate, routes, cases and all 24 paths still passed. compiler/simulate.ts:315-326 collects shown values only from string and number variables, and `tickets` is a list, so no path file has a `forms` check.
   Fix: formalize3/compiler/simulate.ts (about line 315): also collect the string leaves of list and object variables (a title, a delivers text) that the rendered message contains, preferring values that differ between rounds.
2. **skill, medium.** The publishing prompts tie every real tracker to GitHub. `tracker` accepts linear and other (process.json:33), but PublishIssues.md:48 and FetchSource.md:23 always end 'Reach the tracker with the `gh` command', which is the fake's tool. A Linear run is told to use the wrong command.
   Fix: formalize3/compiler/artifacts.ts:140: word the fake's command as conditional ('when tracker is github'), or let a system role in formalize3/model.schema.json name its command per parameter value; formalize3/writer/GUIDE.md: a tracker enum may list only kinds the step can reach.
3. **skill, medium.** Rules on tickets and published records are not tested in both directions. With the whole wide-refactor rule removed from DraftTickets' check, or the label rule removed from PublishIssues' check, all layers and 24 paths still pass. Each outcome has one counterExample (a cycle; one missing issue). The rules themselves work in my probes.
   Fix: formalize3/model.schema.json and compiler/compile.ts: accept several counterExamples per outcome and write each to cases.json as a case the table must refuse; formalize3/writer/GUIDE.md:68: one counterExample per rule.
4. **skill, medium.** PublishIssues accepts a wrong parent. The check has `vars.parentIssue == "" || p.parent == vars.parentIssue`, so without a source issue any parent passes. The generated path `published` itself ends with parentIssue '' and both tickets under acme/shop#41, and its vars check pins that; my probe with acme/shop#7 also passed.
   Fix: Model: use `p.parent == vars.parentIssue`. formalize3/compiler/routes.ts or artifacts.ts: sample stand-in outputs from the path's own cells, not from the first outcome's example; report an example value that contradicts a cell of the path.
5. **skill, medium.** The notice checks are satisfied by chance digits: `outputs.notice.contains(t.id)` with ids like 01. My probe 'The tracker answered 401 on 2026-02-03.' was accepted for tickets 01 and 02, though the user learns nothing about what was published, which is what the expert asked for.
   Fix: formalize3/writer/GUIDE.md: extend the existing warning against `contains` to short ids; ask for a returned list {id, ref or empty, why} and compose the notice from it.
6. **skill, medium.** Compiler-made end states carry no fact: EndNoSource and EndNotPublished have 'End the run as noSource.' and the event 'The decision read what the step before found.' (process.fsm.json:1909-1926).
   Fix: formalize3/compiler/model.ts:812-822: use the end's own description as the event's fact, or route the outcomes straight to the end with an event alias instead of adding a state.
7. **skill, low.** When Explore or DraftTickets fails, the run ends failed or checkFailed with no notice, though the root outcome promises 'else notice says what is missing'. Exploration is optional in the source, yet its failure stops the run.
   Fix: formalize3/compiler/completeness.ts: report an agent step whose failed/checkFailed reaches an engine end while the process has a notice output and a `stops` rule that leaves the step out.
8. **skill, low.** Publishing (TrackerKind, two agents, two Stopped states, EndNotPublished) lies flat among 14 root children; only Breakdown is a phase.
   Fix: formalize3/writer/GUIDE.md: a branch with its agents and their stops is a phase with its own outcome and outputs.
9. **skill, low.** No path checks source.md where Explore reads it (check.sh: NEEDED ToTickets: file source.md (FetchSource -> Explore)): no path has a reference and no earlier exploration. My probe of that route passes.
   Fix: formalize3/compiler/routes.ts: choose one covering route per file crossing the paths-needed layer lists.

## What the model could not express

- Declared: whether a slice is complete, demoable and small enough (left to the brief and the user); that the parent issue stays untouched (an instruction only).
- Not declared: how to reach a tracker other than the fake's `gh`; that ticket files written in the project's repository exist (the run sees only the agent's record).
- Nothing else the source asks for is missing.

## Top three changes to Formalize3

1. `formalize3/compiler/artifacts.ts:140` (with `model.schema.json`): do not present the fake's command as the only way to the tracker (finding 2, C4).
2. `formalize3/compiler/model.ts:812-822`: give compiler-made end states a real fact, or drop them (finding 6, C5).
3. `formalize3/compiler/completeness.ts`: report agent failures that end the run without the notice the root promises (finding 7, C5).

Findings 1 and 3 cost no score, since the chart is right, but they matter most for trusting the generated checks.
