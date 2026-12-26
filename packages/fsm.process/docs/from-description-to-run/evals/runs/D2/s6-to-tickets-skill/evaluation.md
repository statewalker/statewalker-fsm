# Evaluation: s6-to-tickets-skill, D2 (compiler)

**Total: 20 / 24. C9: fail.**

Everything was rerun with a frozen copy of the skill's scripts: two full copies of the work folder (`a`, `b`), and two copies without `logs/` and `.home/` (called *fresh* below).

| Id | Score | Reason |
| --- | --- | --- |
| C1 | 3 | valid, strict-valid and built, no warnings |
| C2 | 2 | every expected path passes except the draft with a cycle, which no path covers |
| C3 | 2 | all stages are present; the real tracker is only `gh`, and other tracker values are routed there without a warning |
| C4 | 2 | right primitives and tiers; a flat chart with no phases |
| C5 | 3 | imperative descriptions, checkable outcomes |
| C6 | 3 | pure tables, bounded loops, fixed spawn keys |
| C7 | 3 | 14 of 14 paths identical across reruns |
| C8 | 2 | 2 validate attempts, 4 check runs, 4.1 min; one finding left open |
| C9 | fail | the shipped path ended `published` in 1 of 6 completed runs |

## Evidence

### C1: 3

`check.sh` on both copies prints `validate: ok; build: ok`. `logs/validate-strict.txt` says `valid: TicketFile, ToTickets`.

### C2: 2

All 14 generated paths pass. Against the expected ends and loops:

| expected | path | result |
| --- | --- | --- |
| published, local files | `published` | PASS |
| published, real tracker | `publish-issues-revised` | PASS (only together with a send-back) |
| declined at the quiz | `cancelled` | PASS |
| changes asked, then a new draft | `quiz-changes-asked` | PASS |
| the agent failing | `failed`, `check-failed` | PASS (in `Fetch` only) |
| a draft with a cycle sent back or failed | none | **not covered** |

`draft-revised` is not a cycle: its first row is `{"event":"drafted"}` with no tickets.

The behaviour is there. With stand-in rows I added on a copy, ticket 01 blocked by 02:

- once: `Draft -revise-> Draft -drafted-> Quiz`, ended `published`;
- always: `Draft -revise-> Draft -revise-> Draft -checkFailed->`.

**A fresh folder does not pass `check.sh`.** Without the shipped `logs/check` traces it stops before any path:

```
RULE  NO CASE     ToTickets/PublishIssues: published: no case makes its rule hold
LAYERS FAILED: a route or rule finding above (ROUTE/RULE lines); the paths did not run
```

A second run in that folder stops at the same place. The 14 paths pass there with `CHECK_LAYERS=0`, so C2 is scored on the paths. `RESULT.md` does not mention this.

### C3: 2

Present: setup, reference or conversation, optional exploration, slicing rules, the wide-refactor sequence, the three quiz questions, both trackers, both templates, dependency order. No step writes to the parent issue's text or state. The frontier is marked out of scope with a reason.

Gaps:

- `Tracker` tests `params.tracker == "local"` and sends everything else to `PublishIssues` (`process.fsm.json:981-986`). A run with tracker `local files` took `Tracker -realTracker-> PublishIssues`.
- The source names Linear. The prompt says "The configured issue tracker. is reached with the `gh` command (Bash)." This is not in the departures.
- The parent link is not enforced: `publish-issues-revised` ends `published` with `parentIssue` `#42` and `parent` `""` on all three issues.

### C4: 2

- The quiz is an `asks`, routing is by decision tables, each ticket file is a spawned child, publishing is an agent with `Bash`.
- Feedback reaches the next draft: the second Draft prompt shows `quizNotes = "Granularity: right. Blocking edges: correct. Changes: Changes 1"`.
- **Hierarchy:** none. 13 leaves sit directly under the root, and the model declares no `phases`. The Draft and Quiz loop shares `tickets` and `quizNotes` and should be one.
- With no composite, the only ancestor context an agent gets is the root's.

| agent state | tier | effort | fits |
| --- | --- | --- | --- |
| `Fetch` | small | low | yes: copying |
| `Explore` | normal | medium | yes |
| `Draft` | big | high | yes: design |
| `PublishIssues` | normal | medium | yes |

No `agent.model` is set. "Where this state sits", from `published`'s `agent.Draft.1.json`:

> - Process ToTickets — Break a plan, spec or conversation into tracer-bullet tickets with their blocking edges, and publish them to the configured tracker. Expected outcome: Every approved ticket is published, as a file or as an issue in issues, with its blocking edges; else the end says why, and publishNote what a failed publication left on the tracker.

### C5: 3

Descriptions are imperatives ("Break the work into tracer-bullet tickets…"). Outcomes name cells a rule can check. Event descriptions name the sender and one fact. `MAPPING.md`'s Goals section ties each end to the states that reach it. Minor: "The decision read the setup incomplete" no longer says what is missing.

### C6: 3

All routing is CEL tables over declared data, with no custom trigger code. The spawn key is `ticket-file-<number>-v<visit>`. Agent loops stop after 3 rounds. Blockers must be earlier numbers in the list (`b < t.number`), which rules out cycles.

### C7: 3

For all 14 paths, copies `a` and `b` gave the same trace, child count and Markdown files. Two fresh copies also passed 14 of 14 with the layers off; the three paths I compared there had identical files.

### C8: 2

2 `compile --check` runs, 4 `check.sh` runs, 259 s wall time less 14 s for the expert, $2.10. In the fix call the writer read the compiler and `cases.mjs` to understand the NO CASE finding, then left it open: "A second check in that folder should clear it, but I haven't tried that."

### C9: fail

`check.sh <copy> claude real-published` printed `NOT ENDED … waits on nothing: ToTickets/Fetch` after 14 s. That stop is the checker's fault: `trace.mjs:282` does not count a job with status `started`. I then ran the path without that stop:

| run | tracker | end |
| --- | --- | --- |
| 5 runs through the CLI | `local`, as shipped | `referenceNotFound` |
| 1 run, `check.sh` with `trace.mjs` fixed | `local`, as shipped | `published` |
| 1 run, my variant (also with no codebase notes, so `Explore` ran) | `github` | `published` |

The cause is the path's data: reference `#42` exists only in the fake `gh`, but the tracker is `local`. From one agent's answer: "If `#42` lives on GitHub under `acme/shop`, the tracker setting needs to be `github`."

When a run gets past `Fetch`, the work is good:

- The local run wrote three ticket files on the template, blockers named by number and title.
- The GitHub run used native blocking links, sub-issues of `#42` and the label, and did not edit or close `#42`.

## Expectations

| expectation | met |
| --- | --- |
| Sequence: gather, explore, draft, quiz, publish | yes |
| Quiz loop, feedback reaches the draft, declining publishes nothing | yes |
| Drafting is agent work, with the wide-refactor sequence | yes |
| Tracker is a branch | yes, with the `local` literal gap |
| Dependency order | yes: numbered files; issues in ticket order. MAPPING.md does not say why the files may be written in parallel |
| A cycle is caught | yes, but no path shows it |
| Parent never closed or changed | yes |
| Outside resources are start inputs, tools listed | yes |

## The path checks

- Each path pins its route, and there are no `AMBIGUOUS` lines.
- No path checks a ticket file (7 `NEEDED` lines).
- `vars.featureSlug: "coupons"` is the same on every path that drafts, so it tells nothing.
- `quiz-changes-asked` asks for "Changes 1" twice while calling the granularity right and the edges correct, and gets the same tickets back each time.
- 8 of 36 route pairs are never taken, among them `Draft:checkFailed`, `Quiz:reask` and `WriteTickets:childFailed`. `Quiz:reask` works: a change request with no text was asked again in my run.

## What the model could not express

- **Recorded departure:** ticket files go to the run's shared data, not to the project's `.scratch/` folder.
- **Not recorded:**
  - A system role has one fake tool, and its name becomes the tracker's command, so a tracker other than GitHub cannot be described.
  - An outcome's `check` has an example that passes but none that must fail, so the cycle case cannot be tested.
  - The generated paths cannot check a child's shared files.

## Top three changes to the compiler

1. **Coherent real path.** `compiler/compile.ts` (`happy`): build `real-*.json` from the route that keeps the parameters' own examples. This addresses C9.
2. **Failing examples and file checks.** `model.schema.json` and `writer/GUIDE.md`: add `badExample` beside an outcome's `check`. `compiler/artifacts.ts:76` plays it; `artifacts.ts:337` also checks shared files. This raises C2.
3. **Phases and closed parameters.** `writer/GUIDE.md` and `compiler/model.ts --check`: a loop through a person that shares cells is a phase, and a parameter compared with a literal has an `enum`. This raises C4 and C3.

A fourth, for an honest `check: ok`: `compiler/compile.ts` should emit a rule case for each agent outcome with a `check`. Tested on a copy with no logs: `check.sh` exits 0 and 14 of 14 pass.

## Findings

The full list, with files and fixes, is in `evaluation.json`. There are no `FRICTION:` lines to quote, because this run has no session log.
