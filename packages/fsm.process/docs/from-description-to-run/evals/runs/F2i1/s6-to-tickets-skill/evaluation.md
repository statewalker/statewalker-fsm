# Evaluation: F2i1, s6-to-tickets-skill

Evaluator with a fresh context. Every result below was rerun on copies under
`/tmp/claude-0/s/243640987280/scratchpad/eval/F2i1/eval/s6-to-tickets-skill/` (`a`, `b`, `s`). The skill's scripts were frozen to `…/scripts` and run with `FSM_CLI=/home/user/statewalker-fsm/packages/fsm.process/scripts/cli.mjs` and `CHECK_JOBS=1`. The session's `logs/check` and `.home` were moved aside in each copy, so every run used a fresh home.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate processes` → `valid: TicketFile, ToTickets`, and `validate --strict` gives the same. `cli build processes --home …` printed both digests. `check.sh a`: `validate: ok; build: ok`, `routes: ok (… ToTickets 43 pairs, 18 covering routes)`, `cases: ok (16 table leaves, 3865 cases …)`. `check.sh --static --paths s`: `static: ok, 6 warning(s)` (4 READ BEFORE WRITE, 2 UNCHANGED OUTPUT; they come from the analysis, not from validate, and RESULT.md explains each one). |
| C2 | 3 | Every end and loop in the expectations is run by a passing path; see "C2 coverage" below. Rerun results: 14 of 15 scripted paths PASS on both copies. `gen-failed-3` FAILs with the right end, `ended (failed)`, on the wrong route (`route Draft:drafted: not found after CheckExplored`). That comes from a generator bug, not from the chart: the branch it targets, `CheckBreakdown:faulty`, is taken by `stuck-breakdown` (PASS). The suite still exits 1. |
| C3 | 3 | Each source stage maps to a state: gather (`Gather`: `CheckReference`, `FetchReference`, `UseConversation`), optional exploration (`CheckExplored`, `ExploreCode`), drafting (`Draft`, `CheckBreakdown`), the quiz (`Quiz` with the three questions as fields), and publishing (`ChooseTracker` → `PublishFiles`/`TicketFile` or `PublishIssues/CreateIssues`). The prerequisite sentence is `Configure` → `unconfigured` with a `notice`. Three states the source does not name are owner answers recorded in `questions-1.json` (owner 1 and 5): `AskReference`, `DecideFaulty`, `DecideResume`. "Work the frontier" is marked out of scope with a reason (MAPPING.md, "Sentences carried elsewhere"). One departure is declared: local files go to the run's shared data. `check.sh --mapping` → `MAPPING.md: ok`. Nothing is invented and nothing is dropped. |
| C4 | 2 | The primitives are right. People are `asks`: `AskReference`, `Quiz`, `DecideFaulty`, `DecideResume`. Data decisions are table rules: `Configure`, `CheckReference`, `CheckExplored`, `ChooseTracker`. One child per ticket comes from `PublishFiles.spawn.forEach vars.tickets` with key `"ticket-"+number`. Each agent state has a prompt, stand-ins and tools: `FetchReference` has Read/Write/Bash/WebFetch, `ExploreCode` has Write, `CreateIssues` has Bash, and `Draft` has Read with variable outputs. The gaps are in the hierarchy, listed below. |
| C5 | 3 | Descriptions are imperatives ("Check the breakdown against the slicing rules and list every fault."). Outcomes are checkable ("faults.md lists each fault … under Faults:"). Each event names one fact ("The check found faults for the third time in a row."). `Gather`'s and `PublishIssues`' outcomes are produced by their children (MAPPING.md, Goals). |
| C6 | 2 | The leaves are tables only, with no trigger code. `scripted/index.ts` imports only the stand-in player. Spawn keys are fixed (`"ticket-" + string(item.number)`). Every loop with no person in it is bounded: `Draft`/`ExploreCode`/`FetchReference` have `rounds.max 3`, `CreateIssues` has `rounds.max 2`, and the `CheckBreakdown`→`Draft` loop stops at `stuck` after 3 tries. The fault: `CheckBreakdown` keeps a hand counter, `"tries": "has(vars.tries) ? int(vars.tries) + 1 : 1"` (process.fsm.json, `CheckBreakdown.events[faulty].set`). That is the increment the rubric rules out; `state.visits` or a `rounds` bound would do the same job. |
| C7 | 3 | `check.sh a` and `check.sh b` give the same PASS/FAIL lines. For all 15 paths the route, visits and end lines match (`same <path>` for every path). The `.scratch` trees of `local-files` and `wide-refactor` are identical (`diff -r` clean). The child counts match (`TicketFile` 2 and 4). |
| C8 | 2 | LOG.md: no direct validate runs (all 16 were inside `check.sh`), 18 check.sh runs, 23 min wall (`logs/metrics.json` `wallSec` 1373, $13.18, 0 sub-agents, 3 restarts). There were dead ends: restart 2 took back part of restart 1 ("parameters read by `params.*` alone no longer declared as inputs"), and one path waited the whole 300 s ("`happy-issues` NOT ENDED: `context` missing, 300 s waited"). |
| C9 | pass | Rerun with `check.sh a claude real-issues` (stdin kept open): `PASS real-issues (published)`, 5 claude calls (FetchReference, ExploreCode, Draft ×2, CreateIssues). The route matched the path, including the person's loop: `… Quiz -changesAsked-> Draft -drafted-> CheckBreakdown -sliced-> Quiz -approved-> … CreateIssues -published->`. The fake tracker log (`a/.home/real-issues/world/.server/log.jsonl`) shows #13–#17 created blockers first, with native blocks matching (`#15` by `#13`,`#14`; `#16` by `#14`; `#17` by `#15`). Each is a sub-issue of #12 with `ready-for-agent`, and there is no `edit`/`comment`/`close` on #12. The user's feedback ("remove an article") reached the second draft as ticket #17. My rerun gave 5 tickets where the session's gave 4: the agent's output varies, and the checks held both times. |

**Total: 21 / 24.**

## C2 coverage (run by a path vs proved only statically)

- `published`: `gen-published`, `happy-issues`, `resume-halted`, `local-files` (local tracker), `wide-refactor` (expand–contract, 4 children, contract blocked by both migrates) — run.
- Declined at the quiz → `cancelled`: `gen-cancelled-1` — run.
- A draft with a back-edge or cycle sent back: `stuck-breakdown` (`CheckBreakdown:faulty` ×2, `stuck`, `DecideFaulty:cancelled`; the form shows "Ticket 1 is blocked by a ticket that does not come before it") — run. Any cycle needs at least one edge to a ticket that does not come before it, so the rule in `CheckBreakdown` catches every cycle.
- The agent fails → `failed`: `gen-failed-1`, `-2`, `-4` — run.
- The quiz loop, from `changesAsked` back to a new draft and then approved: `local-files`, `real-issues` — run. `local-files` pins that the feedback reaches the next draft (`forms: "breakdown#2": "removes it"`).
- `unconfigured`: `unconfigured` — run. `publishingStopped`: `gen-publishingStopped` — run. The halt-and-resume loop: `resume-halted`, `gen-published` — run.
- **Proved only by the static layers** (`unproved … 13 of 43 pairs`): `DecideFaulty:retry`, `CreateIssues:failed`/`unverified` → `DecideResume`, `FetchReference:incomplete`/`revise`/`failed`, `ExploreCode:revise`/`failed`, and every form's `reask`. None of these is in the expectations' list of ends.

## C4: hierarchy and agents

- Composites: only `Gather` and `PublishIssues` are composites. Each has a description and an outcome. `Gather` declares `outputs` (`source.md`, `parent`) that its leaves write. `PublishIssues` declares only `cells` (`published`, `problem`) and no `outputs`, so its result is not declared as flowing up. The root's other 11 states are flat. The session designed the groups `Understand` (CheckExplored, ExploreCode) and `Slice` (Draft, CheckBreakdown, DecideFaulty) and then inlined them because `splice` could not replace one state with a group (LOG.md FRICTION "splicing a group"). A phase `Slice`, with the outcome "tickets checked", is missing from the chart.
- Context from the ancestors. The prompt of the session's `Draft` (resume-halted, `agent.Draft.1.json`) begins:

  > ## Where this state sits
  >
  > - Process ToTickets — Break a plan, spec or conversation into tracer-bullet tickets and publish them to the configured tracker. Expected outcome: Every ticket of the breakdown the user approved is published with its blocking edges; …

  `CreateIssues` also gets "Inside ToTickets › PublishIssues — Publish one issue per approved ticket to the issue tracker, blockers first. Expected outcome: … the parent issue is neither closed nor modified." Its inputs (`tickets`, `parent`, `published`, `trackerDoc`, `nativeBlocking`, `readyLabel`) arrive as declared variables, not as text written by hand.
- Agent tiers. The root sets `normal/medium` as the default.

| state | tier | effort | fit |
| --- | --- | --- | --- |
| `FetchReference` | small | low | yes: copy a reference verbatim |
| `ExploreCode` | normal | medium | yes: read a codebase and summarise it under fixed headings |
| `Draft` | big | high | yes: design the breakdown |
| `CreateIssues` | normal | medium | acceptable: tool calls to a fixed recipe; `small/medium` would also fit |

  No state names a vendor's `agent.model`.
- The path checks:
  - Each hand path pins what makes it distinct. `resume-halted` pins `visits CreateIssues 2` and the halted form. `wide-refactor` pins the contract file's blockers. `unconfigured` pins `vars.notice`. `real-issues` pins the tracker log, including `!"op":"close"` and `!"op":"edit"`.
  - One check tells nothing: `AMBIGUOUS gen-cancelled-2: its checks also pass on gen-cancelled-3`. The generated path checks only a route, so it does not rule out an extra pass through the loop.
  - `paths-needed` reports `var feature (Draft → PublishFiles)` as checked by no path. The file names in `local-files` do pin it in effect, but only through the file's path.

## Expectations

| expectation | met |
| --- | --- |
| Sequence: gather (reference fetched and read) → optional exploration → draft → quiz → publish | yes |
| The quiz is a loop the person drives; feedback reaches the next draft; a decline ends without publishing | yes (`Quiz`, `feedback` is an input of `Draft`, `cancelled`) |
| Drafting is agent work, with outputs: tickets (title, blockedBy, delivers, criteria) and the wide-refactor sequence | yes (`kind`/`refactor`; `CheckBreakdown` checks the expand/migrate/contract edges) |
| The tracker is a start input; local files go one per ticket at `.scratch/<slug>/issues/<NN>-<slug>.md`; a real tracker is reached by an agent with its tools | yes (local files go to the run's shared data, a declared departure) |
| Dependency order | yes (the numbering is checked in `CheckBreakdown`, and `CreateIssues` works in number order). Files are written by parallel children, which is fine because each file's name carries its order. |
| A blocking cycle is caught | yes (back-edge rule → `faulty`/`stuck`) |
| The parent issue is never changed | yes (prompt, and checked on `real-issues` against the tracker log) |
| Ends: published, declined; a cycle sent back; the agent failing | all run |
| Outside resources are start inputs, and agents list their tools | yes (`context`, `reference`, `repository`, `trackerKind`/`trackerDoc`) |

`node F2-fractal-skill/scripts/contract.mjs diff s` → `STUBS none`, `contracts: unchanged`. That only works when run from its place in the repository: a copied `contract.mjs` fails with `ERR_MODULE_NOT_FOUND … .claude/skills/fsm-process-from-description/scripts/static-engine.mjs`.

## Findings

1. **skill, high**: the path generator numbers a state's visits wrongly, so it leaves a failing generated path behind. The session's log has it: "FRICTION: **generated paths, attempt numbers.** When a step is solved by its second or later candidate, the walker restores its visit counter and writes later rows of that state one `attempt` too low, so the run takes another route." I reproduced it: `FAIL gen-failed-3 (route Draft:drafted: not found after CheckExplored …)`, and the run ended `failed` through `Draft -revise-> Draft -revise-> Draft -failed->`. Fix: in `.claude/skills/fsm-process-from-description/scripts/smoke.mjs`, at the backtrack points (around lines 340–380, where `mark.r` restores `rows` and `visits[key]` is read for `attempt`), save and restore `visits` together with `rows` and `answers` when a candidate is rejected. Add a `scripts/test` case in which a state's second candidate wins.
2. **skill, high**: F2's `reference/stub.md` does not say what a stub contract must declare, and that cost two of the three restarts. The log: "FRICTION: **a parameter's read depends on the siblings.** `$K` lists a start parameter as read only when two or more states declare it as an input … stub.md does not say to declare parameters or the outputs a rule tests: this cost restarts 1 and 2." Fix: say in `packages/fsm.process/docs/from-description-to-run/alternatives/F2-fractal-skill/reference/stub.md` that a stub declares as inputs only the data that crosses it (cells, files), never the parameters read through `params.*`, and that it declares as an output every file or variable its rule tests. Make `F2-fractal-skill/scripts/contract.mjs` count a parameter the same way whatever the siblings declare. Also make `contract.mjs` resolve the shared scripts from the repository root and not from its own directory, so a frozen copy runs.
3. **skill, medium**: `--paths` fixes every parameter of the first hand path, and this is not documented. Its reason for each refusal is the first candidate's, not what actually blocks. As a result, 15 targets were not generated, and `DecideFaulty:retry` and the `CreateIssues:failed/unverified → DecideResume:resume` loops are taken by no path. The log: "FRICTION: **generated paths, several parameters at once.** `--paths` takes every parameter of the first hand path (by file name) as fixed … Neither the skill nor testing.md says it; I read `smoke.mjs`." Fix: document this in `.claude/skills/fsm-process-from-description/reference/testing.md` and F2's `SKILL.md`, or let a path file mark itself as the base (`"base": true`). In `smoke.mjs`, vary combinations of the parameters a decision reads together, print the condition that blocks a target, and add `visits` or `!State` checks to generated paths so they are not AMBIGUOUS (`gen-cancelled-2`).
4. **engine, medium**: `check.sh` does not detect a path refused for a missing required start parameter: it waits the full `CHECK_LIMIT` (LOG.md: "`happy-issues` NOT ENDED: `context` missing, 300 s waited"). Fix: in `check.sh` or `trace.mjs`, check `params` against `process.json`'s `required` before starting the run, or treat the run's refusal as `REFUSED` at once.
5. **skill, low**: the decline recogniser accepts only `status == "declined"` and not the `in [...]` form its own examples use (FRICTION "declines"). Fix: accept `status in [...]` in `smoke.mjs`/`cases.mjs`.
6. **skill, low**: `splice` replaces one state with one state of the same key, so a part refined into a group needs hand edits. That is why `Understand` and `Slice` were flattened into the root (FRICTION "splicing a group"). Fix: let `F2-fractal-skill/scripts/contract.mjs splice` replace a stub with a group of states (or a composite), keeping the stub's routes.
7. **session, low**: `CheckBreakdown` counts with `tries + 1` and not with `state.visits`/`rounds`. `PublishIssues` declares no `outputs`. Fix: name both in the skill's shapes/tables reference as patterns to avoid.
8. **engine, low**: on a work folder whose `logs/check` is empty, the default `check.sh` printed `BRANCH ToTickets/Configure:unconfigured: no path takes this decision branch` and the same for `CheckExplored:unexplored`, although the paths `unconfigured` and `resume-halted` take them. The branch report reads old traces before the paths run. A second run printed `11 decision branches, 11 taken`. Fix: compute `branches` after the paths have run, or say that it uses the previous run's traces.
