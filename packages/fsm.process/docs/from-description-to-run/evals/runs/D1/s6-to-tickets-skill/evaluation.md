# Evaluation: D1 (alternative D, the compiler), s6-to-tickets-skill

**Total 18 / 24. C9: fail.**

The chart is sound, but the pipeline delivered it **unverified**. `check.sh` stops at the rule layer, so no generated path ran during the session. Both blocking findings come from the compiler. With the layers off, all 10 paths pass on two fresh copies. The generated real-agent path fails because it gives the agent no plan to break down.

Everything was rerun with a frozen copy of the skill's scripts, on fresh copies of this folder.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `valid: TicketFile, ToTickets`, no warnings; `validate: ok; build: ok` on both copies. |
| C2 | 1 | The standard `check.sh` exits 1 on both copies: `LAYERS FAILED … the paths did not run`. With `CHECK_LAYERS=0`, 10 of 10 pass. Of the six expected cases, four are covered: published to local files, published to a tracker, the quiz loop, and the agent failing. **Missing:** declining at the quiz (`cancelled.json` declines `askReference` instead) and a draft with a cycle (`check-failed.json` fails in `Fetch`). |
| C3 | 2 | Every stage, decision and loop is in the chart, and MAPPING.md matches it. One gap: the local tickets go to the run's shared data, never to the project's `.scratch/` (a declared departure). `AskReference` and `publishStopped` come from the owner's answers, so they are not inventions. |
| C4 | 2 | People are `asks`, routing is triggers, files are one child per ticket, and tiers fit. Three gaps: `Explore` and `Draft` work on a repository without `Read`; the generated outside-system text is wrong for the state it is in; and the chart is flat, although `Draft` and `Quiz` share `tickets` and `feedback`. |
| C5 | 3 | Descriptions are imperatives, outcomes name the cells that hold the result, and each event is one fact with its sender. There are no composites to judge. |
| C6 | 3 | Tables only, with no trigger code. The spawn key is fixed (`ticket-file-01-v1`) and agent loops stop after 3 rounds. The two rule-layer findings are not faults in the rules (see below). |
| C7 | 3 | All 10 paths match across the two copies: end, route, visits, variables, instance count and shared files. |
| C8 | 1 | 5 validate attempts and 4 check runs in 255 s of machine time. That is the 2 band, lowered because the writer used all its check runs, one of them on a broken edit, and stopped unverified. |

## The two findings that blocked the run

- **`Setup: setupNeeded` NO CASE.** The model gives the example (`tracker: ""`, `triageLabels: ""`), but `compile.ts` drops any example that names a parameter.
- **`WriteTickets` GAP.** The compiler writes `c.status == "done" && c.end in ["written"]`, and the rule layer also tries a done child with an empty end. `TicketFile` has only the end `written`, so that case cannot happen.

On a copy I added the case and removed the `c.end` test. The full `check.sh`, layers on, then exits 0 with all 10 paths passing.

## Expectations

| Expectation | Result |
| --- | --- |
| Gather, explore if needed, draft, quiz, publish | Met |
| Quiz loop; feedback reaches the next draft | Met: visit 3 of `Draft` receives `feedback = "Granularity: right. Blocking edges: correct. Changes: Changes 1"` |
| Declining publishes nothing | Met in the chart; no session path tests it. My added path ends `cancelled`. |
| Tickets and the wide-refactor sequence | Met: `kind` covers expand, migrate, contract and integrate. The check asks a contract ticket for only one migrate blocker, not every one. |
| Branch on the tracker | Met |
| Dependency order | Met: tickets may only be blocked by earlier numbers. Files are written at the same time, with the reason declared. |
| A cycle is caught | Met in the chart; no session path tests it. My added paths end `published` after a corrected draft, and `checkFailed` after three bad ones. |
| Parent never changed | Met: the prompt forbids it, and no step edits it |

## Agent states

| State | Tier / effort | Fit |
| --- | --- | --- |
| `Fetch` | small / low | Yes: copying |
| `Explore` | normal / medium | Yes: reading and summarising |
| `Draft` | big / high | Yes: design |
| `Publish` | normal / medium | Yes: ordered commands against rules |

No state names a vendor's model. "Where this state sits", from `Draft` in `quiz-changes-asked`:

> - Process ToTickets — Break a plan, spec or conversation into tracer-bullet tickets the user approves, and publish them to the configured tracker. Expected outcome: Every approved ticket has its file under .scratch/, or its issue in published; or publishing stopped partway and unpublished lists the rest; or nothing was published, because the tracker is not set up or the user stopped.

It is one level deep, because the chart is flat.

## C9: fail

`real-published` expected `published` and got `failed`: `the agent produced none of its declared outputs (all optional): event, tickets, featureSlug`. The path passes no `conversation` and no `reference`. The agent wrote "The conversation is empty, so I'll check the repository for the spec", had `Read` refused four times (`Read is disabled for this session`), and returned nothing.

Control runs of mine, not scored:

- **Same path with a one-sentence `conversation`:** ends `published`, with two well-formed ticket files in dependency order.
- **GitHub issue 42:** `Fetch`, `Explore` and `Draft` worked. `Publish` ended `publishStopped`, because the fake `gh` returned issue 101 for two different tickets. The agent reported this accurately. This needed a patched checker (see the first skill finding).

## The path checks

- Paths pin `route`, and `visits` where a step can repeat, so each is distinct. No `AMBIGUOUS` line was printed.
- **No path checks a ticket file.** The checker lists 8 crossings that no path checks, 7 of them the parameters of `TicketFile`. A wrong file body would pass.
- `quiz-changes-asked` does not check `feedback`, the value the loop exists to carry.
- `publish-published` pins filler on a successful run: `unpublished: ["Unpublished 1", …]` and `publishProblem: "Publish problem 1"`.
- `featureSlug` is the same on every path that sets it, so checking it tells nothing.

## What the model could not express

Declared departures:

- Local files go to the run's shared data, not the repository.
- They are written at the same time, not blockers first.
- The compiler makes no rule case from parameters. This is a compiler gap, not a limit of the model.

Undeclared:

- Nothing stops a run that has neither a conversation nor a reference; it goes on to `Draft`.
- Approving while answering `edges: wrong` or typing changes discards those answers.
- If `Publish` fails outright, issues already created are not reported.

## Top three changes to the compiler

1. **`compiler/compile.ts` and `compiler/chart.ts`: remove the two false findings.** Emit rule cases for examples that name parameters (`compile.ts`, the `cases` loop), and leave out `c.end in […]` when the join lists every end the child has (`chart.ts:147`). Tested on a copy: `check.sh` exits 0.
2. **`compiler/artifacts.ts`, `generatePaths`: give the agents real input.** Fill each parameter an agent reads from its `example`. The model has one for `conversation`, and it is never used.
3. **`compiler/routes.ts`, `coveringRoutes`: cover every decline and every agent check.** It skips a form's decline when another form's decline reaches the same end, and gives one `checkFailed` route for the whole process. Add a rejected-then-corrected route per agent state with a `check`.

## Other findings

- **skill, high:** `scripts/trace.mjs:282` counts jobs `pending`, `blocked` or `running`, but the engine marks a running agent job `started` (`src/core/job-records.ts:49`). `check.sh` therefore kills a real agent that logs nothing for 6 seconds: `NOT ENDED … waits on nothing: ToTickets/Draft`, twice in two runs. With `started` added, the run reached its end.
- **skill, medium:** `scripts/cases.mjs:236` always adds an empty end to a done child's cases, which causes the false GAP.
- **compiler, medium:** `artifacts.ts:101` (`promptOf`) adds "When it cannot be reached, write nothing and return no event" to every `Bash` state. This contradicts `Fetch`'s `unreadable` and `Publish`'s `publishStopped`, and stops `Explore` over a tracker it does not need. The sentence is also ungrammatical: "The configured issue tracker and the project repository the agent works in. is reached with…".
- **compiler, medium:** `chart.ts:269` (`toolsOf`) gives `Read` only for declared file cells. Add it when a state has `Grep` or `Glob`.
- **compiler, medium:** `model.schema.json` allows only fixed fake responses, so every `gh issue create` returns the same URL unless its title matches a pattern. Add a counter such as `{{n}}`.

The logs contain no `FRICTION:` lines. The nearest is the writer's closing message: "`check: ok` may be out of reach without a compiler change."
