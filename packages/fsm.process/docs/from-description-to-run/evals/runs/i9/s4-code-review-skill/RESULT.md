# RESULT: code-review skill → CodeReview

Library: `processes/CodeReview` (root), `processes/StandardsReview` and `processes/SpecReview` (spawned together by `Review`). Mapping: `MAPPING.md`.

## Scripted run (`check.sh <work>`, logs/check/summary.txt)

```
PASS       ask-spec-bad-path-twice (reported)
PASS       ask-spec-blank-twice-declined (reported)
PASS       ask-spec-none (reported)
PASS       ask-spec-path (reported)
PASS       bad-ref (badRef)
PASS       empty-diff (emptyDiff)
PASS       fixedpoint-asked (reported)
PASS       fixedpoint-declined (badRef)
PASS       issue-spec (reported)
PASS       pin-failed (failed)
PASS       spec-argument (reported)
PASS       spec-file (reported)
PASS       spec-wordy-once (reported)
PASS       standards-bound (childFailed)
PASS       standards-wordy-once (reported)
PASS       tracker-asked (reported)
PASS       tracker-declined (notConfigured)
```

17/17 PASS, no AMBIGUOUS line, on the first full run.

## Real agent (`check.sh <work> claude real-issue-spec`, logs/check/summary-claude.txt)

```
PASS       real-issue-spec (reported)
```

Path `real-issue-spec` (repository `repos/login`, fixed point `main`, tracker given): ended `reported`, same route as the scripted `issue-spec`, 5 agent states (Pin, FindSpec, FindStandards, ReviewStandards, ReviewSpec), about 4 minutes.

What the real agents wrote, checked against MAPPING.md's outcomes:
- `Pin`: `pinStatus: ok`, `commits` = the real `git log --oneline` line (`ebc690f Add login form (closes #12)`).
- `FindSpec`: followed the tracker doc to `issues/12.md` (`specSource: issue`); `spec.md` is the issue's text; `searched` names the reference and the file.
- `FindStandards`: `CONTRIBUTING.md`, `docs/style.md`. CONTRIBUTING.md is on the list (the source's must); the spec under `docs/specs/` and the README were correctly left out (no leak of the fake's spec into the standards).
- `ReviewStandards` (308 words): 5 hard violations each citing file + rule, 3 smells labelled "Possible …" as judgement calls, Prettier-enforced formatting explicitly skipped, no spec findings.
- `ReviewSpec` (283 words): (a) missing lockout, partial form, message not from `src/messages.ts`; (b) unrequested validation rules; (c) `check` accepts any credentials; each quotes the spec line. No standards findings.
- `review.md`: `## Standards` and `## Spec` verbatim, unmerged, last line `Standards: 8 findings, worst: …; Spec: 5 findings, worst: …` (no cross-axis winner).
- Where the real agent went another way than the stand-in: none in routing. It found more (8/5 findings vs the stand-in's 3/1). It took no loop: both reports were under 400 words at once, so the word-limit loop is tested only by the stand-in paths (`standards-wordy-once`, `spec-wordy-once`, `standards-bound`).
- One overlap to note: the Spec report's finding 3 (string not in `src/messages.ts`) matches a Standards finding. Here that is correct, because issue #12 itself requires it. It is not one axis leaking into the other.

## Counts

- `validate`: 3 runs by hand (logs/01–03), plus one inside each `check.sh` run. Errors: P1 only (step 2), then 3× P2 + 2× A2 (step 4), then valid.
- `check.sh`: 2 runs (1 scripted, all paths; 1 real agent, one path).

## Outside resources and their fakes

| Resource | Parameter | Fake |
| --- | --- | --- |
| The repository under review (its HEAD) | `repo` | `fixtures/repos/<case>`: 7 git repos (`login`, `export`, `theme`, `empty`, `audit`, `limiter`, `cache`) built by `fixtures/setup.sh` → `fixtures/build.mjs` from `processes/CodeReview/scripted/repo.json` (the stand-ins import the same JSON) |
| The issue tracker + its doc ("the workflow in the tracker doc") | `tracker` (path of the doc) | `fixtures/tracker/TRACKER.md` (issues are `issues/<n>.md`) + issues 12–15 |
| A spec path passed as an argument | `specPath` | `notes/theme.md` in every repo |
| A spec file under docs/ matching the branch | — | `docs/specs/csv-export.md` (branch `feature/csv-export`) |
| `/setup-matt-pocock-skills` | — | named in the `AskTracker` form only (out of run) |

## Ambiguities and decisions

- **Tracker not provided**: the tracker is needed later (fetching issues), so per patterns.md it is a start parameter `tracker`; when it is missing, a form shows the notice "run /setup-matt-pocock-skills" and asks for the path. Its decline ends at `notConfigured` (named after the source's condition).
- **Fixed point not given**: asked (`AskFixedPoint`), asked again on a blank answer. A decline goes to `badRef` with `pinError: "withdrawn"`. The source has three non-success ends and the decline rule does not pick one (see LOG.md, FRICTION).
- **"A bad ref or empty diff should fail here"**: two ends, `badRef` and `emptyDiff`, before any sub-agent starts. They are not the engine's `failed`, so a broken agent and a bad ref stay apart.
- **"ask the user where the spec is"**: `AskSpec` gives a path (back to `FindSpec`, which tries it as the "argument" source, so a path that does not exist is reported and asked again) or `none`. A decline is read as "there isn't one" (`specAnswer: "declined"`). Either way the Spec sub-agent is skipped and `review.md` says "no spec available".
- **"Spawn both sub-agents in parallel … in the foreground … fresh context window"**: two child processes spawned by one leaf that waits for both. Each child is a separate agent run.
- **"Under 400 words"**: checked by the child triggers. Over the limit sends the report back to the agent, at most 3 tries (a loop with no person), then `failed`, which fails the child and gives `childFailed` at the root. The source says nothing about a failed sub-agent, so the run stops there and writes no half report.
- **Totals per axis**: each sub-agent returns `findings` (a count) and `worst` (one line), which the aggregate's summary line needs. Not named by the source, marked (engine) in MAPPING.md.
- **Smell baseline "pasted in full"**: verbatim in `StandardsReview/prompts/ReviewStandards.md`, the only place the sub-agent sees it.

## Untested

- `timedOut` of every agent state (routed to its own root end, like `failed`): no path, as testing.md allows.
- `FindSpec` and `FindStandards` failing: the stand-ins and real agents fail only on an unreadable repository, and `Pin` fails first in that case (path `pin-failed` covers the `failed` end). Their output checks (specSource outside the list, an absolute path in standards) fail at once and have no honest input that breaks them, so no wrong-once path.
- `Pin`'s check (an unknown `pinStatus`, or `ok` with no commits): no honest input breaks it.
- `SpecReview` reaching its bound: same code as `StandardsReview`'s, which `standards-bound` tests. Its wrong-once case is `spec-wordy-once`.
- An issue reference only in a commit body: the stand-in sees only `--oneline` subjects (LOG.md, FRICTION). The real prompt reads the full messages.
- "CODING_STANDARDS.md / CONTRIBUTING.md must be on the list": no trigger can check it. It was checked by reading the real run (above).
