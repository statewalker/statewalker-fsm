# RESULT: code-review skill as an FSM process library

Library: `processes/CodeReview` (root), `processes/StandardsReview`, `processes/SpecReview` (children,
spawned together by `CodeReview/Review`). Mapping and goals: `MAPPING.md`. Paths: `paths/` (see
`paths/README.md`). Fixture repository: `fixtures/make-repo.sh` → `.home/fixture-repo`.

## check.sh output (scripted stand-ins, last run: logs/08-check.txt)

```
validate: ok; build: ok
PASS       01-spec-from-issue (reported)
PASS       02-ask-fixed-point-loop (reported)
PASS       03-ask-fixed-point-repeat (reported)
PASS       04-spec-asked-loop (reported)
PASS       05-spec-asked-repeat (reported)
PASS       06-spec-path-empty-repeat (reported)
PASS       07-no-spec-no-tracker (reported)
PASS       08-bad-ref (badRef)
PASS       09-empty-diff (emptyDiff)
PASS       10-cancel-fixed-point (cancelled)
PASS       11-cancel-spec (cancelled)
PASS       12-repo-unreadable (failed)
PASS       13-spec-review-failed (childFailed)
```

The self-loops (`AskFixedPoint` → `AskFixedPoint`, `AskSpec` → `AskSpec`) do not show twice in
`route.mjs`'s route (it ignores a state that is both left and entered in one step); their visits are in
`logs/check/<path>.txt` as form ids: 02 `AskFixedPoint/1..2`, 03 `AskFixedPoint/1..3`,
06 `AskSpec/1..3`, 04 `AskSpec/1..2`, 05 `AskSpec/1..3`.

## Real agent (`check.sh <work> claude`, path 01 only)

Run from a one-path copy of the work folder (`.home/claude-work`, since `check.sh` has no path filter),
against the fixture repository: `PASS 01-spec-from-issue (reported)`, about 1 minute
(`logs/09-check-claude.txt`, `logs/09-check-claude-01-spec-from-issue.txt`). The agents resolved
`main`, fetched the spec from issue #12 through `TRACKER.md`, listed `CONTRIBUTING.md` and
`docs/CODING_STANDARDS.md`, and the two child agents reported 5 + 5 findings (`logs/09-claude-report.md`).
The first real run (`logs/06-…`) showed nested headings and a doubled period; `Aggregate` was fixed and
the run repeated.

## Runs it took

- `validate`: 4 standalone (logs/01, 02, 03, 07) — 1 with only P1 (charts), 1 P3 error, 2 valid.
- `check.sh`: 5 (3 scripted on all 13 paths: logs/04, 05, 08; 2 real-agent on path 01: logs/06, 09).

## Outside resources and how a run gets them

| Resource | How |
| --- | --- |
| The git repository under review | start parameter `repo` (path); agent states run git in it with `Bash`/`Read` |
| The fixed point | start parameter `fixedPoint`, else the `fixedPoint` form |
| A spec path passed as an argument | start parameter `specPath` |
| The issue tracker doc | start parameter `tracker` (path in the repo or text); `FindSpec` follows it; when missing the report starts with the `/setup-matt-pocock-skills` notice |
| Sub-agents with a fresh context | child processes, each agent in its own empty folder, given `repo`, `diffCommand`, `commits` and `standards` or `spec` as parameters |
| Presenting the result | root output `report.md` and variable `summary` |

## Where the source was ambiguous, and what was decided

1. **"The issue tracker should have been provided … If not, tell the user to run `/setup-matt-pocock-skills`."**
   No stop is stated. Decided: `tracker` is optional; without it issue lookup is skipped and the report
   starts with the notice (path 07).
2. **"A bad ref or empty diff should fail here."** Two named ends `badRef` and `emptyDiff`, not a
   re-ask of the fixed point (the source says fail, not ask again).
3. **"If they didn't specify one, ask for it."** Asked until the answer is a ref (no spaces); a decline
   ends the run `cancelled` (the source is silent on declining).
4. **"ask the user where the spec is"**: the answer is a path in the repository, read by an agent
   (`ReadSpec`); an unreadable path asks again with the reason; "path" with no path asks again; a decline
   ends `cancelled`.
5. **Spec order 2 "A path the user passed as an argument"** is the start parameter `specPath`; the search
   order (issues, then the path, then docs/specs/.scratch) is in `FindSpec`'s prompt.
6. **A failing sub-agent**: the source is silent. Decided: the root ends `childFailed` rather than
   reporting one axis as if the review were complete (path 13: a spec with no requirement).
7. **An unreadable repository**: every agent state routes `failed` to a root `failed` end (path 12).
8. **"in the foreground, and aggregate the reports they return"**: the children publish to the shared data
   (`reviews/<axis>.md`, `.json` with count and worst issue); `Aggregate` (code) lays them out under
   `## Standards` / `## Spec`, never merged or reranked, demoting the children's own headings
   ("lightly cleaned"), and writes the one-line summary from each axis's count and worst issue.
9. **"Skip anything tooling enforces"** needs to know what tooling enforces: `FindStandards` notes it in
   `standards.md`; the Standards agent reads the files itself.
