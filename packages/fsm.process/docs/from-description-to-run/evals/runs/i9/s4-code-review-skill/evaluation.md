# Evaluation: i9 / s4-code-review-skill

Evaluator rerun, 2026-12-16, with a frozen copy of the skill's scripts (`<scratch>/eval-i9/s4-code-review-skill/scripts`) and `FSM_CLI=packages/fsm.process/scripts/cli.mjs`, on two copies `a` and `b` of the work folder (their `logs/check` and `.home` removed first).

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh a`: `validate: ok; build: ok`; `logs/check/validate.txt`: `valid: CodeReview, SpecReview, StandardsReview`, no warning line. |
| C2 | 3 | `check.sh a` and `check.sh b`: 17/17 `PASS`, no `AMBIGUOUS` line. Every end and loop in `expectations.md` has a path: report written (`issue-spec`, `spec-argument`, `spec-file`), bad fixed point (`bad-ref`, `fixedpoint-declined`), empty diff (`empty-diff`), no spec → Spec skipped (`ask-spec-none`: `children.SpecReview: 0`, `review.md` has "no spec available"), asking for the spec as a loop until given or declined (`ask-spec-path`, `ask-spec-bad-path-twice`, `ask-spec-blank-twice-declined`). Extra: `tracker-asked`, `tracker-declined` (`notConfigured`), `fixedpoint-asked`, `pin-failed` (`failed`), `standards-wordy-once`, `spec-wordy-once`, `standards-bound` (`childFailed`). |
| C3 | 3 | MAPPING.md rows 1–22 cover every step of the source in order (tracker notice, pin with `rev-parse` + non-empty diff, spec search in the source's order with the ask, standards search with the CONTRIBUTING/CODING_STANDARDS must, smell baseline pasted verbatim in `StandardsReview/prompts/ReviewStandards.md`, two parallel reviews, two headings, one-line summary with no cross-axis winner). Rows 23–24 (rationale, when-to-use) are out of scope with a reason. Additions are marked `(engine)`: `findings`/`worst` (needed for the summary's totals), the 400-word check loop and its `childFailed` end (see finding 3: a soft brief turned into a hard gate, directed by the skill), `notConfigured` (directed by patterns.md "A notice that does not stop the work"). No omission found. |
| C4 | 3 | Users are `asks` (`AskTracker`, `AskFixedPoint`, `AskSpec`); `CheckTracker`/`CheckFixedPoint` are trigger decisions on parameters; git work is agent states with `Bash` (`Pin`: `read_data, Bash`; `FindSpec`: `+Read, Write` for `spec.md`; reviewers `+Write`). `Review` spawns `StandardsReview` and `SpecReview` (fixed keys `standards-r<visit>`, `spec-r<visit>`), joins on `job:*`; real run: both child logs start at 11:08:32.836/.837 (concurrent). Children publish to shared `reviews/<axis>.md/.json`, read by `Aggregate`. Spec skip is a branch in `Review`'s handler (one spawn when no spec). The repository is the start parameter `repo`, used by every prompt (`git -C <repo>`) and stand-in. |
| C5 | 3 | Descriptions imperative ("Pin the fixed point…", "List every file…"), outcomes checkable ("pinStatus is ok, badRef or emptyDiff; when ok, commits lists…"); MAPPING.md "Goals" maps each root fact to a child and each child process's outcome to `Review*`+`Publish*`. Minor: `Pin.failed`/`FindSpec.failed` descriptions join two conditions with "or" (both are "the output breaks the outcome"). |
| C6 | 3 | Triggers read only watched keys (e.g. `Pin` watches and reads `var:pinStatus`, `var:commits`, `var:fixedPoint`); one event per evaluation; handlers set values (`pending`, `summary`, `published`) and write shared files only when the content changed (`put` in `standards-review.ts`); spawn keys fixed per visit; the only agent loop with no person (`revise`) is bounded at 3 (`tries`, `standards-bound` reaches it); only `@statewalker/fsm.process/triggers` imported. |
| C7 | 3 | Every trace in `a/logs/check/*.trace.json` equals `b`'s once the copy's folder is replaced (`diff` of 17 traces: all `same`): same ends, routes, visits, children and files. |
| C8 | 3 | LOG.md: 3 validate runs by hand (P1 only, then 3×P2+2×A2, then valid), 2 `check.sh` runs (17/17 first time; real path PASS), 13 min wall time (10:52:08–11:05:10), no dead end. |
| C9 | pass | `check.sh a claude real-issue-spec`: `PASS real-issue-spec (reported)`. See below. |

Total C1–C8: **24 / 24**.

## C9: the real agent

Rerun on copy `a`: ended `reported` on the same route as `issue-spec`. Against the outcomes:

- `Pin`: `pinStatus: "ok"`, `commits: "d61c31e Add login form (closes #12)"` (the real `git log --oneline`).
- `FindSpec`: `spec.md` is issue #12 (fetched through the fake tracker doc), `specSource: issue`.
- `FindStandards`: `standards: "CONTRIBUTING.md\ndocs/style.md"`: CONTRIBUTING.md listed (the source's must), the spec under `docs/specs/` not listed.
- `ReviewStandards` (292 words): 5 hard violations each citing file + rule, 2 smells labelled "Possible …", Prettier-enforced formatting skipped, a "Not flagged" note; no spec findings.
- `ReviewSpec` (278 words): missing/partial, wrong, scope creep, each quoting the spec line; no standards findings.
- `review.md`: `## Standards`, `## Spec` verbatim, unmerged; last line `Standards: 7 findings, worst: …; Spec: 5 findings, worst: …`.

As in the session's run, the word-limit loop was not entered (both reports under 400 words), so only the stand-in paths test it.

## Expectations

- Sequence (pin, fail early on bad ref/empty diff, find spec with ask, standards, two parallel reviews, side-by-side): met (chart transitions; `bad-ref`/`empty-diff` pin `!FindSpec`, `!Review`, children 0).
- Parallel children, each an agent with its own prompt, smell baseline reaching the Standards child: met (`ReviewStandards.md` holds all 12 smells and both binding rules).
- Spec skip is a branch: met (parent spawns one child; `ask-spec-none` pins `SpecReview: 0`).
- Aggregation keeps two sections: met (`Aggregate` handler, real `review.md`).
- Reading git declared: met (`Bash` in the agents' tools).
- Ends report / bad fixed point / empty diff / no spec / spec ask loop: all present and tested.
- Repository as a start input used by prompts and stand-ins: met (`repo`, required).

## Path checks

Each path pins what makes it distinct: `bad-ref` vs `fixedpoint-declined` by `pinError` (`badRef`/`withdrawn`); the `reported` paths by `specSource`, visits of `AskTracker`/`AskFixedPoint`/`AskSpec`/`ReviewSpec`, children counts and form messages (`spec#2: "notes/nope.md does not exist"`, `tracker: "/setup-matt-pocock-skills"`). No `AMBIGUOUS` line. Vacuous bits:

- `ask-spec-none` route has `"!Aggregate:failed"`: `Aggregate` has no `failed` event, so the check can never fail.
- `pin-failed` `children.StandardsReview: 0` and `bad-ref`/`empty-diff` `!review.md` hold for every early end; harmless, as each path's end is distinct.
- The stand-ins' word counts (`word419` padding) are the only exercise of the 400-word loop.

## Findings

1. **skill, medium**: a soft length brief became a hard gate with a failure end. FRICTION: "the 400-word limit is a check a real reviewer of a 9-line diff will not break, so the review loop is driven only by the stand-in". `reference/code.md` (line 121, "The trigger checks every fact of the outcome … or `failed`") and `reference/patterns.md` line 41 make every outcome fact a send-back loop that fails at the bound, so a long but correct review discards both axes' reports (`standards-bound` → `childFailed`, no `review.md`), which the source never does. Fix: in `patterns.md` (loop with no person), say that a brief's soft constraint the source gives no consequence for (word limits, tone) is either left to the prompt or, when checked, accepted at the bound (`accept` with the last version) rather than failing the run; only facts a later step reads may fail.
2. **skill, medium**: fakes keyed by a path parameter. FRICTION: "Here the variant *is* the repository … the only parameter naming it is the path `repo`. … the stand-ins key on the last segment of `repo`". `reference/testing.md` line 32 forbids choosing the fake's variant "by the spelling of a path", and `code.md` line 120 allows it only for the missing-resource case. Fix: in `testing.md`, add that when the outside resource is itself the variant (a repository whose HEAD is the case), the stand-in keys on the case folder of that path parameter (`$FIXTURES/repos/<case>`), built from the same JSON by `setup.sh`; this is the real agent's own input, not a test setting.
3. **skill, low**: stand-ins narrowed to what the inputs show. FRICTION: "the stand-in only sees `commits` (`git log --oneline`, subjects only). A `Closes #12` in a commit body is invisible to it. Did: moved the reference into the subject". The stand-in already imports `repo.json` (with full messages) and could read bodies from it as the real agent reads `git log`. Fix: in `code.md` (stand-in bullets, line 103), say that a stand-in reads what the real agent reads from the outside resource from the fake's JSON (full commit messages, files), so fixtures need not be bent to fit the inputs.
4. **skill, low**: the decline rule does not choose among several non-success ends. FRICTION: "the source has three (`notConfigured`, `badRef`, `emptyDiff`), and 'with two, the one that hands the work on' does not decide". Fix: `patterns.md` line 10: "with several, the one at the step the form stands for (a declined fixed point is the pin's failure end)".
5. **skill, low**: A2 missing from `reference/chart.md` "Validator findings" (FRICTION: "A2 … is not in the list of findings"). Fix: add "A2 (a trigger assigns a variable an agent state declares as its output: normalise it in a later handler)".
6. **engine, low**: `check.sh`/`trace.mjs` accept a route entry naming an event the state does not declare (`"!Aggregate:failed"` in `ask-spec-none`), a check that always passes. Fix: `trace.mjs check` reports `mismatch: Aggregate has no event failed` for route/visit entries naming unknown states or events.
