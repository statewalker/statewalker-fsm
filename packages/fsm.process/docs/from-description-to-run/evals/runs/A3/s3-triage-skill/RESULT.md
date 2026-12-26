# RESULT: the triage skill as the process `Triage`

One root process, 26 leaves (10 agent states, 9 forms, 7 tables of data only), no code. It interprets the maintainer's request, then shows the three buckets, answers a question, triages one item, or applies a state by quick override.

## Checks

Final `check.sh` (`logs/09-check-final.txt`, `logs/check/summary.txt`): validate, build, routes and data flow ok; one rule finding and `proof: 8/15 ends`, both contested below; all 23 scripted paths PASS. 34 of the 94 transitions were taken by no scripted run; the ones the check lists are agent failures, send-backs and `checkFailed`. The two real paths PASS (`logs/06-check-claude.txt`).

- `validate --strict` run by hand: 1 (`logs/01-validate.txt`); each `check.sh` that builds runs it again.
- `check.sh` runs: 8 (the list is in `LOG.md`).
- Sequence diagram: `logs/check/sequence.md`.

## Ends and loops

"scripted" is a run with stand-ins; "real" a run with the claude agent on the fake tracker.

| end | shown by |
| --- | --- |
| `readyForAgent` | `smoke`, `own-override-brief` (scripted); `real-triage-42` (real) |
| `readyForHuman` | `own-readyForHuman` (scripted; a pull request picked from the buckets) |
| `needsInfo` | `own-needsInfo` (scripted; a resumed item) |
| `needsTriage` | `own-needsTriage` (scripted) |
| `closedImplemented` | `own-closedImplemented` (scripted) |
| `closedRejected` | `own-closedRejected` (scripted); `real-reject-7` (real) |
| `incomplete` | `own-incomplete` (scripted; a tracker refusing the labels) |
| `unconfigured` | `walk-unconfigured` (scripted) |
| `listed`, `nothingWaiting`, `answered`, `unmatched`, `cancelled` | `gen-*` (scripted) |
| `checkFailed`, `failed` | `logs/check/proof.md` only: the engine sends them, and each agent state routes them to the end |

| loop | shown by |
| --- | --- |
| a round of questions (`Grill`, `AnswerRound`) | `smoke`, `real-triage-42` |
| more grilling (`Decide`) | `smoke` passes `Decide` twice; a second `grill` choice is proved by the routes only |
| another state for an unusual move | `own-needsTriage` (with a re-ask) |
| the comment sent back on an override | `own-closedRejected` |
| agent output sent back (`revise`) | `own-incomplete` for `Apply`; the other states by the routes only |

Not run by a real agent: `Collect` and `AnswerQuestion` (both only read the tracker), pull requests, and the `needs-info` and `ready-for-human` comments.

## Real agent (step 5b)

`logs/check/summary-claude-real-triage-42.txt` holds both runs.

- `real-triage-42` ended on `readyForAgent`, as expected. The agent reproduced the bug in a clone (9, 10 and 11 units), asked four questions in one round, wrote a new term "Bulk line" into `GLOSSARY.md`, and posted one brief holding every settled point. The fake's log has one comment, one label change and no closing. The second visit of `Grill` came from the maintainer's answers, with `enough` true. No check sent an agent back.
- `real-reject-7` ended on `closedRejected`, as expected: `#7` was added to the existing `.out-of-scope/spreadsheet-export.md`, linked from the comment, then the issue was closed as "not planned".
- Against the stand-ins: the same routes, richer texts. The grilling and domain-modeling skills were not available, so the prompt's fallback was used.
- **A gap the real runs showed:** `Grill` and `Apply` change files in the checkout and commit nothing, since the source says nothing about committing. The comment on #7 links to a file version on GitHub that lacks the new entry until the maintainer pushes it. The brief on #42 says itself that the glossary edit is uncommitted.

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the issue tracker | `repo`, `labels` | `fixtures/bin/gh` with `fixtures/.server/`: 9 items covering unlabeled, triaged, needs-info with and without a reply, conflicting states, an external and an internal pull request |
| the codebase, glossary, ADRs, `.out-of-scope/` | `repoDir` | `fixtures/repos/cart` |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md (linked, not given) | `briefGuide`, `outOfScopeGuide` | `fixtures/docs/`, written from what the source says of them |
| grilling, domain-modeling (skills it calls) | `skillsDir` | none |

The stand-in for a tracker refusing labels keys on a repository `acme/readonly`, which the fake `gh` does not have: that case was never tried with a real agent.

## Assumptions

No question was put to the owner: each open point had a reading the source favours.

| the source says | chosen | why |
| --- | --- | --- |
| "flag transitions that look unusual" | unusual is a move outside the listed transitions; staying in place is usual | the source lists the usual ones |
| "an unlabeled issue normally goes to `needs-triage` first" | an item being evaluated counts as `needs-triage`; a quick override of an unlabeled one is flagged | the evaluation is that stage |
| "Move #42 to ready-for-agent" is "trust them", and unusual moves are asked about | flag first, then confirm the plan: two forms on that route | both sentences bind |
| redundancy found is "an already-implemented `wontfix`" | it fixes the recommendation; the maintainer still directs | "Wait for direction" |
| "Wait for direction" | verify, or any state at once | "The maintainer can override at any time" |
| "Grill (if needed)" | the maintainer decides, after seeing the verification | they run the triage |
| a quick override to `wontfix` without a reason | the maintainer is asked implemented or rejected | the comment depends on why |
| a quick override to other states | writes the comment step 5 asks for, shown before posting | "role changes, comment, close" |
| exactly one category role | without one, the agent judges it from the text; the maintainer sees it before anything changes | nobody else sets it on an override |
| the reporter's reply returns the item to triage | the run ends on `needsInfo`; a later run picks the item up | bucket 3 finds it |
| "`needs-triage`: optional comment if there's partial progress" | progress is a verification made or a point established | both are lost otherwise |
| no triage work in the request, or no such item | end `unmatched` | the source is silent |
| declining a form that decides | end `cancelled`, nothing changed on the tracker | the source is silent |
| `## Agent Brief` as the brief's heading | checked by a rule | taken from the fake guide: **review it against the real AGENT-BRIEF.md** |
| who is external | a pull request from a fork, a parameter default | the tracker config was not given |
| roles | "triage agent" for the skill's agent | the source names only the maintainer and the reporter |

**Narrowing:** the source says "issue tracker"; the prompts work with GitHub through `gh` only.

**Agent checks end on `checkFailed`** after two or three rounds; `Apply` re-reads the item once and then ends on `incomplete`.

## Departures

- "Questions must be specific and actionable": no table can judge it. `Compose`'s prompt asks for it, and the rule only checks that the questions exist and stand in the comment.
- That the buckets are complete cannot be checked from the run's data: the rule checks each listed item, not the missing ones.

## Contested findings

- `RULE SET FAILS Triage/Evaluate/Grill: shaped`: the cases give `resolved` and `docs` the value `""`. Both are always lists: `Gather` sets them on the only route in.
- `proof: … ends`: six domain ends and `incomplete` are marked "no route to it walks with the data". The walker's routes pair `Interpret:named` with `Route:stateGiven`, which `mode` forbids. All seven ends were reached by runs (table above).
- SKILL.md step 5 and testing.md, "write no path files by hand": seven `own-*` paths were written and `smoke.json` was taken over, because no generator reaches those ends.
- D5 on a composite of the ten closing states: accepted, not contested. The root is flat there, with 18 direct states.
