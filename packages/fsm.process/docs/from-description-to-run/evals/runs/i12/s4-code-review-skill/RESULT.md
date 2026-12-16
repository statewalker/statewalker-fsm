# RESULT — code-review skill as `CodeReview`

Library: `processes/CodeReview` (root), `processes/StandardsReview`, `processes/SpecReview` (children spawned in parallel by `CodeReview/Reviews`). Mapping: `MAPPING.md`.

## check.sh (scripted stand-ins) — `logs/check/summary.txt`

```
PASS       ask-fixed-point (reported)
PASS       cancelled (cancelled)
PASS       empty-diff (emptyDiff)
PASS       full-issue (reported)
PASS       missing-repo (failed)
PASS       no-spec (reported)
PASS       review-agent-failed (childFailed)
PASS       rough (reported)
PASS       spec-asked (reported)
PASS       spec-bound (childFailed)
PASS       spec-declined (reported)
PASS       spec-file (reported)
PASS       standards-bound (childFailed)
PASS       standards-lost (checkFailed)
PASS       tracker-asked (reported)
PASS       unresolved (unresolved)
```

16/16 PASS, no AMBIGUOUS.

| Path | End | What it shows |
|---|---|---|
| full-issue | reported | spec from issue #12 through the tracker doc; both reviews; review.md with ## Standards, ## Spec, summary line |
| tracker-asked | reported | no trackerDoc → AskTracker (notice "/setup-matt-pocock-skills") answered → issue found |
| ask-fixed-point | reported | no fixedPoint → AskFixedPoint; spec from the `specPath` argument |
| spec-file | reported | spec file `specs/dark-mode.md` matching the branch; CODING_STANDARDS.md on the list |
| spec-asked | reported | nothing found → AskSpec: blank path twice (`unclear`), the same wrong path twice (`design/nope.md does not exist`), then a good path |
| no-spec | reported | AskTracker declined → search without tracker → AskSpec "none" → Spec skipped, noted in review.md |
| spec-declined | reported | AskSpec declined → Spec skipped, "the user declined to say" |
| rough | reported | wrong once, then fixed: FindStandards (nested `src/CODING_STANDARDS.md` missed), Standards report (a smell as hard violation), Spec report (misquote) |
| cancelled | cancelled | AskFixedPoint declined |
| unresolved | unresolved | fixed point does not resolve ("fail here") |
| empty-diff | emptyDiff | `HEAD` as fixed point: empty diff ("fail here") |
| standards-lost | checkFailed | FindStandards misses `packages/api/CONTRIBUTING.md` 3 times (bound) |
| standards-bound | childFailed | Standards report breaks the form 3 times → GiveUp → childFailed |
| spec-bound | childFailed | Spec report misquotes 3 times → GiveUp → childFailed |
| review-agent-failed | childFailed | Standards reviewer leaves report.md unwritten → failed → childFailed |
| missing-repo | failed | `repo` names no repository → Pin fails |

## Real agent — `logs/check/summary-claude-real-issue.txt`

```
PASS       real-issue (reported)
  agent    agent.Review.1.json: claude
  agent    agent.Review.1.json: claude
  agent    agent.FindSpec.1.json: claude
  agent    agent.FindStandards.1.json: claude
  agent    agent.Pin.1.json: claude
```

Path `real-issue` (repo `issue`, fixed point `main`, tracker doc given): ended `reported`, first try, about 2 minutes, all 5 agent states run by `claude`, no loop taken (every check passed on the first draft; the stand-in paths test the loops).
What the files showed, against MAPPING.md:
- `Pin`: real SHA `d46209ac…` of main, `git diff main...HEAD`, 2 commits, 3 files.
- `FindSpec`: read the full commit messages, found `Closes #12`, read the tracker doc and fetched `issues/12.md` into spec.md; `specSource: issue #12`.
- `FindStandards`: `CONTRIBUTING.md`, `docs/style.md`; `requiredPresent: [CONTRIBUTING.md]`.
- Standards report: 4 hard violations each citing the rule verbatim (default export, `doIt` name per docs/style.md, missing JSDoc ×2), 3 judgement calls (`possible breach of docs/style.md`, `possible Speculative Generality`, `possible Primitive Obsession`). The `doIt` Mysterious Name went to hard violations citing docs/style.md: correct by "the repo overrides". It skipped Prettier formatting (tooling enforced).
- Spec report: missing Retry-After, blocked attempts not logged, `GET /debug` as scope creep, the limiter counting blocked attempts (looks wrong); every quote is a line of issue #12.
- review.md: both sections verbatim, summary per axis (Standards 7, worst: default-exported `doIt`; Spec 4, worst: `/debug` route). The fake repository was left unchanged (`git status` empty).
- No fake mechanics leaked into what the person sees.

## Attempts

- `validate` run by hand: 2 (logs/01-validate.txt: P1 only after step 2; logs/02-validate.txt: valid, no warnings). check.sh also validates on each run.
- `check.sh`: 3 (logs/03-check.txt: 15/16, one wrong expectation in a path file; logs/04-check.txt: 16/16; logs/05-run-real.txt: real agent PASS).

## Outside resources and fakes

| Resource | Parameter | Fake |
|---|---|---|
| the git repository under review | `repo` | `fixtures/repos/<case>` built by `fixtures/setup.sh` → `build.mjs` from `processes/CodeReview/scripted/repos.json` (9 cases: issue, argument, file, none, rough, lost, messy, misquote, broken; `missing` is not built) |
| the issue tracker | via the doc | `fixtures/docs/issues/12.md` (from the same JSON) |
| "the tracker doc" the skill expects to be provided | `trackerDoc` | `fixtures/docs/issue-tracker.md`: issue `#n` is `issues/<n>.md` beside it |
| `/setup-matt-pocock-skills` | — | not run; only named in AskTracker's form message and notice |
| a spec passed as an argument | `specPath` | `notes/csv-plan.md` in the `argument` case |

The child stand-ins key their wrong cases on the repository's last path segment (`scripted/cases.json` in each child).

## Ambiguities in the source and what I decided

1. **Fixed point and spec path as arguments**: the skill's "words it starts with are `request`" → I used structured parameters `fixedPoint` and `specPath` (the caller knows them).
2. **"A bad ref or empty diff should fail here"** → two ends, `unresolved` and `emptyDiff`, no retry and no question.
3. **Decline of the fixed-point form** → new end `cancelled` (every later step needs it).
4. **"The issue tracker should have been provided to you. If not, tell the user to run /setup-matt-pocock-skills."** → a notice plus a form asking for the doc right before the spec search. A decline goes on without the tracker, because only alternative 1 of the search uses it.
5. **Decline of "where is the spec?"** → go on without the Spec axis (`specStatus: declined`), noted in review.md. A `cancelled` end was the other choice.
6. **A spec path the user gives when asked** → back to `FindSpec` as a 4th place to look (`user <path>`). A wrong path comes back to the form with "<path> does not exist in the repository". The loop has no bound because a person drives it.
7. **"cite the standard (file + the rule)", "quote the spec line"** → a fixed report form in each prompt, checked by the child's trigger. 3 attempts, then the child fails and the root ends `childFailed`. The source does not say what happens when one axis cannot report. I chose failure over a half report.
8. **"Under 400 words", "skip anything tooling enforces"** → prompt only (soft rules).
9. **Scope creep finding's quote** → the Spec prompt asks for "the spec line whose scope the behaviour goes beyond".
10. **"verbatim or lightly cleaned"** → verbatim, copied by code (`Aggregate`). No agent touches both reports, so nothing can be merged or reranked.
11. **Summary line** → `Summary: Standards: N findings (worst: …). Spec: M findings (worst: …)`, or `Spec: skipped, no spec available`. The count is the reviewer's `findings`, which the trigger checks against the bullets. "1 findings" is not grammatical; I left it.
12. **"in the foreground"** → out of scope (the source's runtime).

## Untested or tested only with stand-ins

- `Pin` returning a malformed SHA, and `FindSpec` returning a `specSource` outside the allowed forms (or `found` without spec.md), go to `failed` at once. No honest input causes either, so neither is tested; the `failed` end is tested through `missing-repo`.
- `timedOut` of Pin, FindSpec, FindStandards (root end `timedOut`) and of each child's Review (→ GiveUp → childFailed): untested.
- `failed` of FindSpec and FindStandards: same root end as Pin's `failed`; one path (missing-repo).
- Every loop and branch other than `real-issue`'s ran only with stand-ins: AskSpec, AskTracker, AskFixedPoint, the three bounded checks.
