# RESULT — code-review skill as an FSM process library

Library: `processes/CodeReview` (root), `processes/StandardsReview`, `processes/SpecReview` (the two sub-agents, spawned at once by `CodeReview/Review`; the Spec one only when a spec was found). Mapping and goals: `MAPPING.md`.

## check.sh (all scripted paths) — `logs/check/summary.txt`

```
PASS       ask-fixed-point (reported)
PASS       ask-spec-loop (reported)
PASS       ask-spec-path (reported)
PASS       bad-ref (badRef)
PASS       empty-diff (emptyDiff)
PASS       file-spec (reported)
PASS       fixed-point-declined (cancelled)
PASS       issue-spec (reported)
PASS       no-spec (reported)
PASS       pin-bound (checkFailed)
PASS       repo-missing (failed)
PASS       reviewer-failed (childFailed)
PASS       spec-bound (checkFailed)
PASS       spec-declined (reported)
PASS       specreview-bound (checkFailed)
PASS       std-bound (checkFailed)
PASS       stdreview-bound (checkFailed)
PASS       tracker-declined (reported)
PASS       tracker-missing (reported)
PASS       wrong-once (reported)
```

20/20 PASS, no AMBIGUOUS line.

## Real agent — `logs/check/summary-claude-real-issue-spec.txt`

```
PASS       real-issue-spec (reported)
  agent    agent.ReviewStandards.1.json: claude
  agent    agent.ReviewSpec.1.json: claude
  agent    agent.FindSpec.1.json: claude
  agent    agent.FindStandards.1.json: claude
  agent    agent.Pin.1.json: claude
```

- Path `real-issue-spec` (repo case `issue`, fixed point `main`, tracker given): ended `reported`, in 43 s. Claude ran every agent state: Pin, FindSpec, FindStandards, StandardsReview/ReviewStandards, SpecReview/ReviewSpec.
- What its files show: Pin returned the right 40-hex SHA (`c5d69c2…`), `git diff main...HEAD` and the one commit. FindSpec found `#12` in the commit message and fetched it with the fake `tracker show 12` (the fake's log has two calls). It wrote the issue to `spec.md` and returned `specKind: issue`. FindStandards listed `CONTRIBUTING.md` and `docs/CODING_STANDARDS.md`. The Standards report had 5 findings, each tagged: 4 `[hard]`, each citing the standard's file and rule, and `[judgement] possible Duplicated Code` with the hunk quoted. The Spec report had 4 findings under the three headings, each quoting a spec line. One of them (header line only in `csvWithHeader`) is a real issue the stand-in does not model. `review.md` holds both reports side by side, verbatim, and the summary line.
- How it differed from the stand-in: it found more (5 and 4 findings against the stand-in's 3 and 2). The Standards report carries its own `## Hard violations` / `## Judgement calls` headings, so these sit at the same level as `## Standards` in `review.md`. The prompt does not forbid headings; the report is kept verbatim as the source asks.
- It took no loop: every output passed its check the first time. The loops (Pin, FindSpec and FindStandards retries, the ReviewStandards smell-tagged-hard check, the ReviewSpec quote check) are tested only by the stand-ins (`wrong-once`, `*-bound`).
- Only the stand-ins ran the other branches: spec found from a path or from a file, asking for the spec, no spec, the tracker missing.

## Runs it took

- validate: 2 own runs (`logs/01-validate.txt`: P1 + A3 only at step 2; `logs/02-validate.txt`: `valid`, no warnings). check.sh ran it again each time (4 more).
- check.sh: 4 runs. Two full scripted runs (`logs/03-check.txt`, `logs/06-check.txt`), both 20/20 PASS; the second came after fixing a repeated sentence in the AskSpec re-ask message. One scripted run of the real path (`logs/04-…`: FAIL only on the fake's tracker log, as expected). One real-agent run (`logs/05-…`: PASS).

## Outside resources and their fakes

| Resource | Parameter | Fake |
|---|---|---|
| The git repository under review | `repo` | `fixtures/repos/<case>`, built by `fixtures/setup.sh` from `processes/CodeReview/scripted/fake.json`, with fixed dates so the SHAs are fixed. Cases: `issue` (commit `Add CSV export (#12)`), `file` (branch `feature/rate-limit`, `specs/rate-limit.md`), `none` (no spec). Copies of `issue` for the stand-in cases: `smelly`, `pin-loop`, `spec-loop`, `std-loop`, `stdreview-loop`, `specreview-loop`, `review-crash`. Each case has `CONTRIBUTING.md` and `docs/CODING_STANDARDS.md`. |
| The issue tracker + its "tracker doc" | `tracker` (path to the doc) | `fixtures/docs/tracker.md` (says: `tracker show <n>`), `fixtures/bin/tracker` (prints `tracker/issues/<n>.md` and logs each call to `tracker/log.jsonl`) |
| A spec path the user passes | `specPath` | `fixtures/docs/tidy-spec.md` |
| `/setup-matt-pocock-skills` | — | named only in the AskTracker message (out of run) |

## Where the source was ambiguous, and what I decided

- **Where the tracker check goes.** It comes after Pin (the checks that fail without asking anyone come first), before the spec search. When the tracker doc is missing, the user is asked for it and the form's message tells them to run `/setup-matt-pocock-skills`. A decline goes on without the tracker: the tracker feeds only option 1 of the spec search (`tracker-declined`).
- **Bad ref / empty diff "should fail here".** These are two ends of their own (`badRef`, `emptyDiff`). The user is not asked again.
- **Declining to give a fixed point.** The review cannot go on without one, and no end of the source fits, so this goes to a new end `cancelled`.
- **The spec search order.** It is the source's order (issue refs, then the argument path, then docs/specs/.scratch). Option 4, asking the user, comes when none is found. A path the user then gives goes back to FindSpec as one more place to look. "There isn't one" skips the Spec sub-agent. A decline of that form is read the same way, with `specStatus: declined` in the report's note.
- **The order is not checked.** The trigger has no evidence of which places the agent looked first, so the order lives only in the prompt (untested).
- **"Verbatim or lightly cleaned".** Aggregate copies verbatim and does not merge or rerank. The finding count and the worst issue per axis come from each sub-agent's own outputs, so no one picks a winner across axes.
- **"Under 400 words" and "skip anything tooling enforces".** These are soft rules: they stay in the prompts and are not checked.
- **"Never a hard violation".** This is binding, so it is checked: no baseline smell may be tagged `[hard]`. The same goes for "Quote the spec line for each finding": every Spec finding must carry a quoted line.
- **A sub-agent whose report fails its check three times.** That child ends `checkFailed`, the join sends `checkFailed`, and the root ends there with `failedAxis`. The other axis's report is not presented.
- **A crashed sub-agent.** The root ends on `childFailed` (`reviewer-failed`).
- **Fresh context per sub-agent.** Each sub-agent is a child process instance with its own agent run. "In the foreground" is the source's runtime: out of scope.

## Declines

- `AskFixedPoint` decline → `cancelled` (`fixed-point-declined`).
- `AskTracker` decline → on without the tracker (`tracker-declined`).
- `AskSpec` decline → on without a spec (`spec-declined`).

## Untested or partly tested

- **Wrong-once paths.** There is no wrong-once path for Pin or FindSpec (capped at three wrong-once checks). Their bound paths `pin-bound` and `spec-bound` do pass through failed checks and send-backs. `wrong-once` covers FindStandards, ReviewStandards and ReviewSpec.
- **`timedOut` routes.** These are on Pin, FindSpec and FindStandards (to the root's end) and in each child (through `TimedOut*`, which sends `failed`, so the parent sees `childFailed`). No path runs them.
- **`failed` of FindSpec and FindStandards.** These go to the same root end as Pin's `failed`, which `repo-missing` covers. No honest input makes them fail once Pin has read the repository.
- **The real agent and the loops.** The real agent took none of the loops.
- **Answering the user.** A CLI run answers every form as `user`. The `user` role is the person who asked for the review.
