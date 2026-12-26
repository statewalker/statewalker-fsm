# RESULT: triage skill → `Triage`

One process, no children, no process code: 20 table leaves, 8 of them agent states. Nothing was committed.

## Checks

- Last full `check.sh` (`logs/check/summary.txt`, copy in `logs/09-check.txt`): `validate: ok; build: ok`, `routes: ok`, `cases: ok`, `dataflow: ok`, 27 paths of 27 `PASS`. `proof` reads 6/12 ends, not 12/12: contested below.
- `check.sh --mapping`: `MAPPING.md: ok`.
- Real agent: `logs/check/summary-claude-real-triage.txt` (`PASS real-triage (readyForAgent)`), `logs/check/summary-claude-real-attention.txt` (`PASS real-attention (withdrawn)`).
- Sequence diagram: `logs/check/sequence.md`.
- `validate` runs: 3. `check.sh` runs: 10 (3 `--static`, 3 full, 1 dry run, 2 with the real agent, 1 `--mapping`).

## Ends and loops

| end or loop | shown by |
| --- | --- |
| `readyForAgent` | `smoke` (full triage), `own-move` (direct move, no brief), `real-triage` |
| `needsInfo` | `own-needsInfo` (picked from the overview, claim insufficient) |
| `needsTriage` | `own-needsTriage` (after a role conflict), `gen-needsTriage-*` |
| `readyForHuman` | `own-readyForHuman` (unusual change) |
| `alreadyImplemented` | `own-alreadyImplemented` |
| `rejected` | `own-rejected` (an enhancement, with its knowledge-base file). A rejected bug has no path: its stand-in row only |
| `listed` | `own-listed` (a query), `gen-listed-*` |
| `unmatched`, `unconfigured` | `gen-unmatched-*`, `walk-unconfigured` |
| `withdrawn` | `own-withdrawn`, `gen-withdrawn-*`, `real-attention`. Declining `Direct` is run only by the real path; the same rule shape is run at `Decide` |
| `checkFailed` | `own-partial` (comment posted, label refused), `gen-checkFailed` (at `Draft`). From the other agent states by the route proof only: the engine sends it |
| `failed` | `proof.md` only: the engine sends it, every agent state routes it |
| loops: reassess, a grilling round, `Assess` sent back | `smoke` |
| loops: a wrong answer asked again | `own-needsInfo` (`Pick`), `own-needsTriage`, `own-alreadyImplemented`, `own-move` |
| loop: another state chosen | `own-readyForHuman` |

`smoke.json` is the session's own: the generated one covered only a direct move, this one takes the full triage. The `own-*` paths are hand-written because the generator could not build those ends (`LOG.md`).

## Real agent

`real-triage` ("Let's look at #42", with label strings that differ from the canonical names) took the main chain: `Assess`, `Verify`, `Grill` twice, `Draft`, `Apply`, ending on `readyForAgent` as expected.

- The assessment reproduced the bug, said where it had looked, and pointed out the undecided question of French spreadsheets.
- The grilling asked three questions with options, took the answers in, updated `GLOSSARY.md` and added `docs/adr/0002-export-quoting.md`. Neither named skill was available; it said so and worked from the prompt.
- The fake tracker's log holds exactly one comment, starting with the disclaimer, and one label change: `triage` removed, `bug` and `ready-for-agent` added, `area:export` left alone. The path file does not check this log; it was read by hand.
- Different from the stand-ins: no check sent anything back, and `Verify` also tried double quotes and line breaks.
- The brief names the new ADR, which so far exists only in the maintainer's checkout, uncommitted. An agent working from another clone would not find it: the source does not say who commits grilling changes.

`real-attention` showed five items in the right buckets, oldest first, with #33's conflicting labels pointed out and the collaborator's pull request #52 left out, then found #37 already implemented in `src/list.js` and recommended `wontfix`. It stops by a decline before any change.

Not run by a real agent: a direct move, a rejected enhancement's knowledge-base file, triage notes, closing an item, a pull request's verification.

## Owner's answers

| question | answer | where |
| --- | --- | --- |
| which changes are unusual | those the "State transitions" paragraph does not list, except a direct move of an unlabeled item; a full triage of an unlabeled item counts as its evaluation | `Gate`, two cases in `cases.json` |
| who decides after the verification | the maintainer, shown the report | `Decide` |

Two sentences deciding one case differently ("normally goes to `needs-triage` first", "trust them and apply the role directly"): the second wins, as answered.

## Assumptions

| the source says | chosen | why |
| --- | --- | --- |
| "Interpret the request and act", with four examples | the four kinds; one item per run; the rest ends on `unmatched` | nothing says how to treat anything else |
| "flag transitions that look unusual" for `needs-info` | leaving it is usual only once the reporter replied; a direct move then only to `needs-triage` | the paragraph's own rule |
| "Confirm what you're about to do" | a form the maintainer answers, before the unusual-change question | "confirm, then act" |
| grilling "if needed" | the maintainer asks for it, and may stop it | follows the owner's second answer |
| "Wait for direction" | the maintainer may also apply an outcome at once, skipping the verification | an already implemented request goes to step 5; they may override at any time |
| the maintainer declines a form | `withdrawn`, a new end changing nothing on the tracker | the source names none |
| a reporter's reply | not waited for: `needsInfo` ends the run, the reply starts a new one | the reply brings the item back to be triaged again |
| an item with both category roles | treated as having none: the maintainer chooses | only state conflicts are described |
| direct move to `ready-for-human`, `needs-info`, `wontfix` | the comment of step 5 is written | only `ready-for-agent` makes it a question |

## Outside resources and their fakes

| resource | parameter | fake |
| --- | --- | --- |
| the issue tracker, by `gh` | `repo`, `labels` | `fixtures/bin/gh`, `fixtures/.server/` |
| the project's checkout | `folder` | `fixtures/repos/widgets` |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md, the issue-tracker config | `docs` | `fixtures/docs/` (short versions written for this run, not the originals) |

Narrowed: the tracker is GitHub only. The fake `gh` has no `pr checkout`, and the fake checkout is no git repository.

## Departures

None that changes a route. A failed `Apply` ends on `checkFailed` with what the tracker holds in `applied.md`, `labelsNow` and `commentUrl`, but without `status`: a table's `onExhausted` sets no variable.

## Contested findings

- `proof: 6/12 ends`, "no route to it walks with the data … breaks at Apply:applied", for `needsTriage`, `needsInfo`, `readyForAgent`, `readyForHuman`, `alreadyImplemented`, `rejected`: a limit of the walker. It evaluates a stand-in row without the row's `when` values, so a row of `Apply`, whose rule compares the record with `target` and `category`, sends no event. Each of the six ends is reached by a run that passes.
- `unproved: 23 of 79 pairs no path's trace takes`: mostly the engine's `failed`, `revise` and `checkFailed`; the others are listed above.
