# RESULT: code-review skill → CodeReview (+ StandardsReview, SpecReview)

## Scripted paths (`logs/check/summary.txt`)

```
PASS       argument (reported)
PASS       ask-fixed-point (reported)
PASS       ask-spec-declined (reported)
PASS       ask-spec (reported)
PASS       bad-ref (badRef)
PASS       empty-diff (emptyDiff)
PASS       findspec-bound (checkFailed)
PASS       fixed-point-declined (cancelled)
PASS       issue (reported)
PASS       no-spec (reported)
PASS       repo-missing (failed)
PASS       resolve-bound (checkFailed)
PASS       review-bound (childFailed)
PASS       standards-bound (checkFailed)
PASS       tracker-declined (reported)
PASS       tracker-missing (reported)
```

16/16 PASS, no AMBIGUOUS, no `MAPPING.md lacks` line.

## Real agent (`logs/check/summary-claude-real-ask-spec.txt`)

```
PASS       real-ask-spec (reported)
  agent    agent.Review.1.json: claude
  agent    agent.Review.1.json: claude
  agent    agent.FindSpec.1.json: claude
  agent    agent.FindSpec.2.json: claude
  agent    agent.FindSpec.3.json: claude
  agent    agent.FindStandards.1.json: claude
  agent    agent.Resolve.1.json: claude
```

Path `real-ask-spec` (repo `plain`, fixed point `main`, tracker given, no spec path): ended `reported`, as expected, through all five agent states (`Resolve`, `FindSpec` ×3, `FindStandards`, both `Review`s).
- The loop taken is the person-driven spec loop: `FindSpec` found nothing (the plain repo's commits reference no issue, no spec under `docs/`, `specs/`, `.scratch/`): `specSource: none`; the user answered `docs/nowhere.md`: `none` again; then `notes/discount.md`: `specSource: answer`, `specFrom: notes/discount.md`. The agent-checked loops (`revise`) were not taken: every check passed on the first try (no honest input breaks them; their loops are the stand-ins', listed below).
- review.md held `## Standards` (CONTRIBUTING.md's JSDoc rule as `[hard]`, `possible Duplicated Code`, `possible Mysterious Name` as `[judgement]`; it also flagged the commit messages against CONTRIBUTING.md's "reference the issue" rule, which the stand-in does not), `## Spec` (`[missing] "Reject codes above 50%."`, a `[wrong]` on float rounding, two `[creep]`), and the `Summary:` line per axis. It did not flag `possible Middle Man` for src/index.js (the stand-in for `plain` does): a judgement call.
- First real run (`logs/06-check-real.txt`): PASS, but the Summary line ended `..` because `worst` came with a final period. Fixed in both Review prompts and in `Aggregate` (strips it); rerun (`logs/09-check-real.txt`): PASS, line clean. The first run's log is `logs/check/real-ask-spec.prev.txt`.
- Nothing of the fakes' mechanics leaked into the forms (`spec#1`, `spec#2` messages are the chart's and the handler's).

## Counts

- `validate` run by hand: 3 (`logs/01`, `02`, `07`); every one of the 6 `check.sh` runs validates again.
- `check.sh` runs: 6: all paths 3× (`03` 15/16, `04` 16/16, `08` 16/16), real path dry run 1× (`05`), real agent 2× (`06`, `09`).

## Outside resources and their fakes

| resource | fake |
| --- | --- |
| the repository under review (`repo`) | `fixtures/repos/{issue,plain,specfile,legacy}`, built by `fixtures/setup.sh` (`.server/build.cjs`) from `processes/CodeReview/scripted/repos.json`: `main` (tag `v1.0`) + branch `feature/discount` with two commits, fixed names and dates (fixed SHAs). `issue`: commit says `Closes #12`, CODING_STANDARDS.md + CONTRIBUTING.md. `plain`: CONTRIBUTING.md only, `notes/discount.md`, empty `notes/empty.md`. `specfile`: CODING_STANDARDS.md, `docs/specs/discount.md`. `legacy`: CONTRIBUTING.md + docs/style.md, no spec. The child stand-ins keep their own copies of the judgments (`scripted/reviews.json`), keyed `<repo> <fixed point>`. |
| the issue tracker (`trackerDoc`) | `fixtures/tracker/README.md` (says issue #n is `issues/<n>.md` beside it), issues written by setup.sh from repos.json (`#12`). |
| a spec at a path (`specPath`, the user's answer) | files inside the fake repositories. |

## Ambiguities and decisions

- **Tracker not provided** ("tell the user to run `/setup-matt-pocock-skills`"): read as people.md's notice for a value a later step needs: a decision `Tracker`, then a form with the notice as message asking for the tracker doc's path. Only the issue alternative of step 2 uses it, so a decline goes on without it (`trackerStatus: skipped`), not to an end. Paths `tracker-missing`, `tracker-declined`.
- **The user declines to give a fixed point**: no source end hands the work on, nothing outside changed: a new `cancelled` end (people.md). Path `fixed-point-declined`.
- **A bad ref or an empty diff** "should fail here": two domain ends `badRef`, `emptyDiff` (failures in the story, not `failed`), reached before any child spawns. Paths `bad-ref`, `empty-diff`.
- **The user declines the spec form**: the work can do without a spec, so it goes on as with "there isn't one", `specStatus: declined`, and review.md says so. Path `ask-spec-declined`.
- **The user's spec path is not found**: back to `FindSpec`, which reads `specAnswer`; found nothing again → asked again, naming the path tried (unbounded: the user can answer `none` or decline). Path `ask-spec`.
- **Order "issue, then a path the user passed"**: kept as written, even though a passed argument usually wins; path `issue` vs `argument`.
- **Repo overrides the baseline**: the more specific (and the source says so) wins: the fakes `issue`/`specfile` endorse index.js re-export modules, so `possible Middle Man` is suppressed there and reported in `plain` (paths `issue` `!Middle Man`, `argument`, `no-spec`).
- **"Distinguish hard violations from judgement calls"** and **"total findings per axis"**: made checkable by a fixed form (`- [hard]`/`- [judgement]`, `possible <Smell>`; `- [missing|partial|creep|wrong] "<spec line>"`) and the returned `findingCount`, `worst`. "Under 400 words" stays in the prompts only (a soft rule).
- **"verbatim or lightly cleaned"**: pasted verbatim; the children's reports may hold no `#`/`##` heading (they are pasted under `##`).
- **Sender of `unusable`** (blank fixed point or spec path): the user's answer read by the trigger, `(assumed)` in the Cast.
- **"in the foreground"**: the source's runtime (its sub-agent tool blocks); `out of scope`, the join waits.
- **Agent time limits**: `agent.timeout` (slow means failed), so no `timedOut` route; `failed` is routed in each agent state's parent, then to the root end. Path `repo-missing` (Resolve's stand-in throws on a missing repository).
- **"Start every sub-agent with a fresh context window"**: each axis is a child process; its agent gets only its parameters.
- **A failed review**: `childFailed` to the root end (an engine failure, no domain wording); the sibling is cancelled at a timing-dependent moment, so `review-bound` pins only the failing child.

## Checks and their paths

| check | wrong-once path | bound path |
| --- | --- | --- |
| `Resolve` (sha 40 hex, files listed on ok) | untested (no honest input) | `resolve-bound` (stand-in quirk: `issue v1.0` returns a short sha) |
| `FindSpec` (spec.md non-empty, source in the list) | untested | `findspec-bound` (stand-in quirk: takes the empty `notes/empty.md` for the spec) |
| `FindStandards` (mandatory files listed) | `argument` (and every `plain` path: misses CONTRIBUTING.md once) | `standards-bound` (`legacy`: misses it every time) |
| `StandardsReview/Review` (tags, smell = judgement, count, no heading) | `ask-fixed-point` (`specfile main`: wrong count once) | `review-bound` (`specfile HEAD~1`: untagged line every time → `CheckFailed` → `childFailed`) |
| `SpecReview/Review` (tags, quoted spec line, count) | `ask-fixed-point` (an unquoted creep line once) | untested: shares the shape of the Standards bound |

These loops are taken by the stand-ins on keyed inputs (agents.md: "a rule no honest input breaks"); none is tested by the real agent.
