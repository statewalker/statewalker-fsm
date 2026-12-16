# RESULT: s4 code-review skill → CodeReview process library

Library: `processes/CodeReview` (root), `processes/StandardsReview`, `processes/SpecReview` (children, one per axis, spawned in parallel by `CodeReview/Review`). Mapping: `MAPPING.md`.

## check.sh (scripted stand-ins), `logs/check/summary.txt`

```
PASS       ask-fixed-point (reported)
PASS       ask-spec-none (reported)
PASS       ask-spec-path (reported)
PASS       ask-spec-repeat (reported)
PASS       bad-ref (badRef)
PASS       decline-fixed-point (cancelled)
PASS       decline-spec (cancelled)
PASS       docs-spec-no-tracker (reported)
PASS       empty-diff (emptyDiff)
PASS       find-spec-failed (reported)
PASS       issue-spec (reported)
PASS       spec-review-failed (reported)
```

12/12 PASS, no AMBIGUOUS, no VACUOUS.

| Path | What it covers |
| --- | --- |
| issue-spec | fixed point given, spec from issue #12 through the tracker doc (source order 1), both axes |
| docs-spec-no-tracker | no tracker: notice "/setup-matt-pocock-skills" in review.md; spec from `docs/specs/rate-limit.md` (order 3) |
| ask-fixed-point | no fixed point: the form asks, the answer is used |
| decline-fixed-point | fixed-point form declined → `cancelled` |
| bad-ref | fixed point does not resolve → `badRef` |
| empty-diff | empty diff → `emptyDiff` |
| ask-spec-path | nothing found → the user names a path → found (loop once) |
| ask-spec-repeat | the loop repeated with unchanged data (same bad path twice), then a good path |
| ask-spec-none | the user says there is no spec → Spec axis skipped, "no spec available" |
| decline-spec | spec form declined → `cancelled` |
| spec-review-failed | the named spec is empty → SpecReview's agent fails → its section says the review failed; the run still reports |
| find-spec-failed | the tracker doc named cannot be read → FindSpec fails → the user is asked where the spec is |

Untested: `FindSpec:timedOut` (10 m leaf timeout, routed to AskSpec, like `failed`); `Review:childFailed` (each child routes its agent's `failed` to its publish step, so a child cannot fail in practice); `Pin`/`FindStandards` `failed` (left unrouted: an unreadable repository fails the run).

## Real agent (step 5b), `logs/check/summary-claude.txt`

```
PASS       real-ask-spec-path (reported)
```

Path `paths/real-ask-spec-path.json`: `repo-nospec`, fixed point `main`, tracker given; no spec in commits or docs, so the user names `notes/export.md`. Run twice with `claude` (`logs/07-check-claude.txt` before, `logs/10-check-claude.txt` after the searchNote fix); both ended `reported` on the same route as the stand-ins: `Pin:pinned → FindSpec:notFound → AskSpec:pathGiven → FindSpec:found → FindStandards → Review → Report`. The real agent did not find `notes/export.md` on its own (it is not under docs/, specs/, .scratch/), as the prompt says.

What the files showed (copies in `real-output/run1`, `real-output/run2`, since `.home/` is not committed):
- `spec.md`: `notes/export.md` verbatim.
- `review.md`: `## Standards` with hard violations citing `CODING_STANDARDS.md` by rule ("at most three parameters": `toCsv` has four; "no abbreviations": `o`, `sep`, `nl`, `hdr`), and a judgement call "possible Speculative Generality" (the unused `hdr`), noting the repo standard overrides Mysterious Name; `## Spec` with (a) missing "The first row holds the column names." and "Amounts are written with two decimals.", (b) scope creep (configurable separator), (c) escaping; each quoted. The last line gives findings per axis and the worst within each, with no cross-axis winner. This meets the outcomes in MAPPING.md.
- Where the real agent differed from the stand-ins: more findings (3–4 per axis, stand-ins 1–2), and the Spec agent added a one-line preamble ("Spec source: … Diff reviewed: …") above the (a) section; the stand-ins write fixed, shorter reports. Its `worst` lines end with a period; the Report trims only the one at the very end of the summary line.

## Runs it took

- `validate`: 4 explicit runs (`logs/01`, `02`, `03`, `08`), first with only P1, then valid on every run.
- `check.sh`: 6 runs: 4 scripted (`logs/04`: 11/12 + 1 VACUOUS, `05`: 12/12, `06`: 12/12, `09`: 12/12), 2 with the real agent (`07`, `10`: PASS).

## Outside resources and their fakes

| Resource | Parameter | Fake |
| --- | --- | --- |
| git repository under review | `repo` | `fixtures/setup.sh` builds `repo` (branch `feature/rate-limit`, `main`, tag `checkpoint`, a commit "Closes #12", `CONTRIBUTING.md`, `docs/specs/rate-limit.md`) and `repo-nospec` (branch `feature/csv-export`, `CODING_STANDARDS.md`, `notes/export.md`, empty `notes/empty.md`), from `processes/CodeReview/scripted/fake.json`, which the stand-ins read too |
| issue tracker + its workflow doc | `tracker` | `fixtures/tracker/TRACKER.md`, `fixtures/tracker/issues/12.md` (same JSON) |
| a spec path the user passed | `specPath` | files in the fake repos |
| `/setup-matt-pocock-skills` (another skill) | none | named in the notice only, not run |

## Where the source was ambiguous, and what I decided

- **"tell the user to run /setup-matt-pocock-skills"**: written as the first line of `review.md` (an output), since no state that waits for a person is always visited.
- **"A bad ref or empty diff should fail here"**: two ends of their own, `badRef` and `emptyDiff`, rather than asking again for a fixed point.
- **"If nothing is found, ask the user where the spec is"**: a loop: a named path goes back to the spec search (FindSpec) with that path; unbounded, since a person drives it. A declined form → `cancelled` (the source names no end for a user who does not answer).
- **"a spec file … matching the branch name or feature"**: the agent decides the match; the stand-in matches the last segment of the branch name.
- **The tracker doc provided but unreadable**: the source says nothing; FindSpec fails and the user is asked where the spec is (same as nothing found).
- **A sub-agent that fails**: the source says nothing; its axis is still reported, as "The <axis> review failed: no report.", and the summary says "review failed" for it; the other axis is unaffected (the separation the source insists on).
- **"Under 400 words"**: in the prompts; not checked by code.
- **"Do not merge or rerank"**: Report copies each child's report verbatim under its heading; the summary names the worst finding per axis from each child's own `worst` output, never across axes.
- **"Why two axes"**: explanation only, out of scope.
