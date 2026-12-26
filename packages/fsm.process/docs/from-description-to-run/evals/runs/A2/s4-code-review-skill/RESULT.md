# RESULT: code-review skill as an FSM process library

Two processes: `CodeReview` (root, nine leaves) and `AxisReview` (a child per axis, four leaves). Tables only, no process code. It validates strictly, builds, every end is proved, ten scripted paths pass, and the real-agent run ended on `reviewed`.

## Checks (`logs/check/summary.txt`)

```text
validate: ok; build: ok          (terminal, logs/06-check.txt)
routes: ok (AxisReview 11 pairs, 6 covering routes; CodeReview 29 pairs, 12 covering routes)
cases: ok (13 table leaves, 7519 cases, 13 from cases.json)
dataflow: ok
proof: AxisReview 3/3 ends; CodeReview 9/9 ends
PASS gen-axisLost-1, gen-axisLost-2, gen-axisLost-3 (axisLost), gen-emptyDiff, gen-unresolved,
     no-spec, smoke, spec-named (reviewed), walk-cancelled, walk-unconfigured
```

- Validate runs: 2. The first counts as step 2's (missing prompts, and one D5 fixed by ungrouping).
- `check.sh` runs: 6 (`--mapping` 1, `--static` 1, full 2, scripted dry run 1, real 1).
- Sequence diagram: `logs/check/sequence.md`.

## Ends

| end | shown by |
| --- | --- |
| `reviewed` | `smoke`, `no-spec`, `spec-named`, `real-coupons` (real agent) |
| `unconfigured` (no tracker) | `walk-unconfigured` |
| `cancelled` (no fixed point) | `walk-cancelled` |
| `unresolved` (bad ref) | `gen-unresolved` |
| `emptyDiff` | `gen-emptyDiff` |
| `axisLost` (a reviewer's report never passed its check) | `gen-axisLost-1`, `-2`, `-3` |
| `checkFailed` | `proof.md` only: the engine sends it after three failed checks. The same mechanism runs inside the child in `gen-axisLost-*` |
| `failed`, `childFailed` | `proof.md` only: sent by the engine when an agent cannot work; each is routed straight out. No stand-in row fails, so no run shows them |

## Loops

| loop | shown by |
| --- | --- |
| `FindSpec` → `AskSpec` → `FindSpec`, twice, the first place unreadable | `spec-named` |
| `AskSpec` asked again ("here" with no place) | `no-spec` |
| `AskPoint` asked again (blank) | rule cases only: the engine's re-ask, the same as `AskSpec`'s |
| `revise` on `StandardsReview` (a smell called hard) and `FindStandards` (CONTRIBUTING.md left off) | the stand-ins' first visits in `smoke`, `no-spec`, `spec-named` |
| `revise` on `SpecReview` | `gen-axisLost-1`, `-2` |
| `revise` on `PinPoint`, `FindSpec` | rule cases only |

## Paths not left as generated

- `no-spec` and `spec-named` are adapted from `gen-axisLost-3` and `gen-axisLost-2`: the generator took both spec loops only to `axisLost`, never to a finished review.
- The generator also added rows keyed by path name (`gen-…`) to both `scripted/standins.json`; they serve its own paths only.

## Real agent (`logs/check/summary-claude-real-coupons.txt`)

Path `paths/real-coupons.json`: the fixed point is asked ("main"), then the main chain through the repository and the tracker. The dry run passed, then the first real run ended on `reviewed`. PinPoint ran on claude-haiku-5-5; FindSpec, StandardsReview and SpecReview on claude-sonnet-5-6.

- **PinPoint**: `pinned`, one commit, two changed files.
- **FindSpec**: `#12` read from the commit's body, fetched through the tracker document; `spec.md` is identical to the issue.
- **FindStandards**: both files, `README.md` rightly left out.
- **StandardsReview**: 8 findings, 238 words. The planted breaches are found (decimal money, default export, `doIt`, missing tests); Duplicated Code and Speculative Generality are named as judgement calls with their hunks quoted.
- **SpecReview**: 4 findings, 175 words: no expiry, CSV export not asked for, the total 100 times too small, rounded to nearest and not down. Each quotes its spec line.
- **review.md**: both reports verbatim under their headings, then one summary line.

Differences from the stand-ins: no agent state was sent back, so the real run shows no `revise` loop. The run did not exercise a missing spec, a bad ref or an empty diff with a real agent.

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| git repository (read only) | `repo` | `fixtures/repos/shop`, built by `fixtures/setup.sh` from `.server/` (removed afterwards) |
| issue tracker | `trackerDoc` | `fixtures/tracker/issue-tracker.md`, a tracker of Markdown files, with issues 9 and 12 |
| spec path argument | `specPath` | none; stand-in rows and `cases.json` only |

The fake repository's own tests were not run: the session's permissions do not allow it.

## Owner's answers (`logs/owner-1.json`)

- **tracker-missing**: (a) the review stops, the user is told to run the setup → `unconfigured`, `notice.md`. The owner marked this a choice, not a fact of the text.
- **spec-answer-unusable**: (a) ask again until a place works or the user says there is none → `specNotFound` back to `AskSpec`.

## Assumptions

| source | chosen | why |
| --- | --- | --- |
| the skill runs in the user's repository | `repo` is a required start parameter | an agent works in an empty folder |
| "A bad ref or empty diff should fail here" | two ends, no second question | "fail"; the user's next act differs |
| "ask for it", the user declines | a new end, `cancelled` | the source names none |
| "ask the user where the spec is", the form is declined | no spec, go on | the review can do without one |
| tracker check or fixed point first | the tracker | it stands before "## Process" |
| when an agent's output keeps failing its check | three calls, then `checkFailed` (`axisLost` for a reviewer) | the source sets no bound |
| one reviewer fails | the review ends, no half report | the source reports the two side by side |
| scope creep has no spec line of its own | quote the line it goes beyond, or the nearest | "Quote the spec line for each finding" |
| the agent doing steps 1 to 3 | roles repository clerk, spec finder, standards finder | named by their acts |

## Two sentences deciding one case

- With no spec, step 2 has the Spec sub-agent report "no spec available"; step 4 skips it and notes it in the report. Step 4 wins: no child is spawned, `Aggregate` writes the note (`no-spec`).
- A documented standard against a baseline smell: the standard wins, as the source says (prompt only).

## Departures

None in the routes. Two demands are left to the prompts, since no table can judge them: that a report misses nothing, and that a smell the repository endorses is suppressed. "Under 400 words" is in the prompts and not checked, being a soft limit.

## Contested

- `RULE CASE FAILS` (3, `logs/check/shared-static.txt`): that pass ignores the `outputs` of a case; the skill's own rule layer takes the same cases and prints `cases: ok`.
- `DATA READ BEFORE WRITE` on `commits` (2, same file): `commits` is optional because `unresolved` leaves it out, but the `pinned` rule, the only way to its readers, requires it not empty.
- `not generated …` lines: limits of the generator. Of the ends and branches it names, `AskPoint:pointNamed` is run by `real-coupons`, `AskPoint:reask` by none; the others by `walk-*`, `gen-unresolved`, `smoke`.
- `AMBIGUOUS` (`smoke`, `gen-axisLost-1`): generated paths check only their route; `spec-named` and `no-spec` check files too.
