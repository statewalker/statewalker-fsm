# Evaluation: s6-to-tickets-skill, r1 (Formalize3)

**Total 22 / 24. C9: fail** (ended `stopped`, expected `ticketsPublished`; the generated fake tracker is at fault, not the agent). Everything was rerun on two fresh copies with a frozen copy of the scripts. There is no session log, so there are no `FRICTION:` lines to quote.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate: ok; build: ok` and `valid: ToTickets` on both copies, no warning. |
| C2 | 3 | 26 of 26 scripted paths PASS on each copy. Every expected end and loop has a passing path (see "Expectations"). |
| C3 | 2 | Every stage, decision and person is in the chart. One point lost: `WriteFiles` stops when other tickets stand in the folder, a rule the source does not have and which is not listed as an assumption; and several source rules have no row in `MAPPING.md` (finding 3). |
| C4 | 3 | The quiz is an `asks`; the setup, source, exploration and tracker decisions are CEL tables; drafting, fetching, exploring and publishing are agents with stand-ins and tools; no vendor model. One real composite. Small faults: the no-op state `EndStopped`, and no reasoning in `MAPPING.md` for publishing in one agent call rather than per ticket. |
| C5 | 2 | Descriptions are imperatives. Weak: outcomes saying "is known" (`CheckSetup`, `FindSource`, `CheckExplored`); `EndStopped`'s "The run ends as stopped" and its event "The decision read what the step before found."; `Breakdown`'s outcome "tickets holds the breakdown the user approved" is false on `cancelled` and `stopped` (finding 5). |
| C6 | 3 | Only CEL event tables. Agent checks are bounded (`rounds.max` 3, then `checkFailed`); the one unbounded loop has a person in it. Probe: five rounds of changes reached a sixth draft and `ticketsPublished`, so `rounds` does not cut the quiz short. `routes: ok`, `cases: ok (15 table leaves, 10315 cases)`. One check is too loose (finding 4). |
| C7 | 3 | The 26 traces (end, steps, visits, children, files, variables) are equal between the copies after normalising ids, times and paths. No children in either. |
| C8 | 3 | 2 `Compile`, 1 `Check`, 268 s of machine time, $1.306, 2 agent calls, 1 question round, no dead end. Checks the writer ran inside its own `Model` call are not in the log. |
| C9 | fail | `FAIL real-as-given (expected ticketsPublished, got stopped)` |

## Expectations

| Expectation | Result |
| --- | --- |
| Gather, explore, draft, quiz, publish | Met. `reference`, `conversation`, `codebaseNotes` and `repo` are start parameters. |
| The quiz is a person's loop, with feedback reaching the draft | Met. `changesAsked` sets `feedback`, which `Draft` reads (`quiz-changes-asked`). Declining gives `cancelled` with nothing published. |
| Drafting output, wide refactors included | Met in the chart: `kind` and `refactor` on each ticket, with expand, migrate and contract order in `Draft`'s check. **Not tested**: no path, stand-in or case holds an `expand`, `migrate` or `contract` ticket. |
| Tracker branch | Met. Local paths `.scratch/<slug>/issues/<NN>-<slug>.md` and the text are composed by code in `ChooseTracker`; a real tracker is an agent with `gh`. |
| Dependency order | Met: `t.blockedBy.all(b, b >= 1 && b < t.number)`. The choice of one agent call is not reasoned in `MAPPING.md`. |
| A cycle is caught | Met. `draft-check-failed` returns 1 blocked by 2 and 2 blocked by 1, three times, and ends `stopped`; `fetch-revised` sends a refused draft back once. |
| The parent issue is never closed or changed | Met in the prompt ("Do NOT close or modify the parent issue otherwise"). In the real run the only writes to #12 were sub-issue links, which the source asks for. |
| Ends: published, declined, cycle, agent failing | Met, plus `setupMissing`. |

## Hierarchy and context (C4)

`Breakdown` (Draft, Quiz) is a real phase, with an outcome and the outputs `tickets`, `feature` and `notice` its leaves write. From `agent.Draft.1.json`, path `as-given`:

> ## Where this state sits
> - Process ToTickets — Break a plan, spec or conversation into tracer-bullet tickets with their blocking edges, and publish them to the configured tracker once the user approves them. Expected outcome: published lists every approved ticket with where it was published; else nothing was approved, or notice says what stopped the run.
> - Inside ToTickets › Breakdown — Draft the tickets and quiz the user on them, drafting again until the user approves. Expected outcome: tickets holds the breakdown the user approved, and feature its name.

The other agents sit at the root and get the first line only, which is enough for them.

| Agent state | Tier / effort | Fit |
| --- | --- | --- |
| Fetch | small / low | yes: fetch and copy |
| Explore | normal / medium | yes |
| Draft | big / high | yes: design |
| PublishIssues | normal / medium | yes |
| WriteFiles | small / low | yes: copies text word for word |

## C9: what happened

Route: `… issueRead, codeExplored, ticketsDrafted, approved, realTracker, trackerDown, stopped`.

- `source.md` has the full body and dana's comment. `codebase.md` has its four headings, the glossary terms and the ADR.
- Draft made four good tickets: 1 prefactor, 2 slice, 3 blocked by 1 and 2, 4 blocked by 3.
- PublishIssues created #41 to #44 in order, linked each to #12 and set the right edges (`world/.server/log.jsonl`), then read them back. The fake gave fixed answers:
  - `issues/42/dependencies/blocked_by` always shows #41 once any edge is set; #41, #43 and #44 always show `[]`;
  - `issues/12/sub_issues` always shows only #41 and #42.
- The agent sent the missing links again, saw the same, and returned `trackerDown` with an accurate notice naming every ticket. That is right behaviour on what it saw.

So the process holds, but the fixture works only for the model's own two-ticket example. `WriteFiles` was not run by a real agent.

## The path checks

Each path pins its route, visits and final variables, and check.sh printed no `AMBIGUOUS` line. Three weaknesses:

- The local branch is proved only by the agent's word. In `write-files-revised` the run ends `ticketsPublished` and no ticket file exists in `world/repo`; the path checks `published`, not files.
- On `tickets-published` and `quiz-changes-asked`, `parentIssue` is `""` and `published[].parent` is `"12"`: the path pins a wrong result as right.
- Wide refactors have no path.

## What the model could not express

- The one declared departure: that a ticket is a complete vertical slice, fits one context window, uses the glossary and holds no file paths. Fair; the user judges it.
- Not declared: the ticket files are written in `repo`, outside the run, so no rule sees whether they exist.
- Not declared: a fake cannot keep a list. `sets` is a fixed flag and `keep` overwrites one text, so "#43 is blocked by #41 and #42" cannot be read back as sent.

Nothing the source asks for is missing from the library.

## Findings

1. **compiler, high: the fake's read-backs do not reflect what was written, and C9 fails on it.** `fake-unread` in `compiler/completeness.ts` is satisfied because some answer is gated on the flag `edges`, though that answer is fixed. The guide's rule ("A read-back shows the value the write sent, never one fixed value") is not checked and, for lists, cannot be followed.
2. **compiler, medium: a local publication is never tested by its files.** Stand-ins write no file in `repo` and paths check none.
3. **writer, medium: rules are left out of `MAPPING.md` and one is added silently.** No row for "Do NOT close or modify any parent issue", expand–contract as a rule, the two templates, "Any prefactoring should be done first" or the glossary and ADR rule as work asked of a prompt. `WriteFiles`' stop on an occupied folder is not under Assumptions.
4. **writer, low: `PublishIssues`' check ignores a parent when `parentIssue` is empty**, so a ticket filed under an unrelated issue passes. The stand-ins do exactly that.
5. **compiler, low: weak generated texts.** `EndStopped` is a state that only forwards; its outcome and event say nothing. `compiler/routes.ts` describes forward routes as going back ("`PublishIssues` sends `trackerDown` back to `EndStopped` once").
6. **compiler, low: a check's branches with no example go untested.** The expand, migrate, contract and integrate rules in `Draft`'s check are never exercised with such a ticket.

## Top three changes

1. `formalize3/compiler/artifacts.ts` and `formalize3/model.schema.json`: let a response append to a kept list under a name holding `{{1}}`, with captured values, and show it as JSON; then have `formalize3/compiler/completeness.ts` report a read-back that is fixed while the write it follows takes an argument. Fixes C9.
2. `formalize3/writer/GUIDE.md` and `formalize3/compiler/docs.ts`: every "do", "do not", template and list rule of the source gets a `MAPPING.md` row naming the prompt or check that carries it, and any stop the source does not name is an assumption. Raises C3.
3. `formalize3/compiler/model.ts` and `formalize3/compiler/completeness.ts`: when agent outcomes lead to one end, reuse the end's own description in the forwarding step, and report outcomes of the form "is known" and phase outcomes that do not hold on every exit. The guide's own decision example uses "is known", against `SKILL.md` step 2; change it too. Raises C5.
