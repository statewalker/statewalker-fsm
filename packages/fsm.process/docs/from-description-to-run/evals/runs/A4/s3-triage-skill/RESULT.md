# RESULT: the triage skill as an FSM process

One process, `Triage` (`processes/Triage/`): 25 leaves in six phases, 11 of them agent states, 7 forms, no process code. The mapping is in `MAPPING.md`.

## Checks

The last scripted check (`logs/09-check-final.txt`, `logs/check/summary-some.txt`): `validate: ok; build: ok`, `routes: ok`, 5 rule findings and 2 data-flow findings (all contested below), `proof: Triage 5/12 ends` (contested below), and `PASS` for the smoke path and the 11 `own-*` paths. `MAPPING.md: ok`.

**Not done as the skill asks**: `check.sh <work>` without path names never finished. Its path generators gave no result (stopped after 10 minutes in `static.mjs`; the shared generator after about half a minute and again after 2.5 minutes), so there is no `gen-*` or `walk-*` path and no full `summary.txt`: that file is what an interrupted check left. The final check names its paths, which skips the generators.

## Ends and loops

| end or loop | shown by |
| --- | --- |
| `readyForAgent` | `smoke` (list, pick, evaluation, grilling, brief); `own-moveSilent` (a direct move, no brief); the real path |
| `readyForHuman` | `own-readyForHuman` (a pull request) |
| `needsInfo` | `own-needsInfo` (earlier notes, an answered reporter, a claim lacking detail, a grilling stopped) |
| `needsTriage` | `own-needsTriage` (partial progress recorded) |
| `wontfix` | `own-wontfixRejected` (conflicting roles, a prior rejection, an unusual transition held back once, then confirmed); `own-wontfixImplemented` (no knowledge base entry) |
| `shown` | `own-shown` |
| `unchanged` | `own-unchanged` (a direct move rejected at its confirmation) |
| `unmatched` | `own-unmatched` (no such item) |
| `unconfigured` | `own-unconfigured` |
| `partlyApplied` | `own-partlyApplied` (a locked conversation) |
| `checkFailed`, `failed` | `logs/check/proof.md` only: sent by the engine after the bounded rounds or a crashed call; no run needed to know the route |
| loop `Decide` → `Grill` → `Answer` → `Grill` → `Decide` | `smoke`, the real path |
| loop `Confirm` → `Decide` | `own-wontfixRejected` |
| loop `revise` | `smoke` (`Gather` sent back once) |

The path files are hand-written: the generator of the smoke path did not finish on this chart (`LOG.md`, FRICTION).

## Real agent

`paths/real-triage42.json`: "Let's look at #42" on the fake tracker, through evaluation, a grilling and the brief. Its scripted dry run passed (without the checks on the fake), then its real run **ended at `readyForAgent`, as expected** (`logs/check/summary-claude-real-triage42.txt`, about 2 minutes, nine agent calls).

- **Loop**: `Grill` was called twice. The first call asked one round, starting with how to write a project name holding a comma, because the direction said that needed a decision. The second turned the answers into five sentences of `established` and ended `settled`. The third and later scripted answers were not needed.
- **Files**: the brief starts with the disclaimer, follows AGENT-BRIEF.md and lists nine acceptance criteria, all found in the comment by the rule. The grilling added `docs/adr/0002-csv-quoting.md` to the checkout and left `GLOSSARY.md` as it was.
- **The tracker** (`.home/real-triage42/world/.server/log.jsonl`): one comment; `triage:needed` replaced by `triage:agent-ready`; no close.
- **Different from the stand-in**: `Gather` passed its check at the first call, where the stand-in is sent back once.
- **Worth knowing**: the brief points to the new ADR, which is uncommitted, and says so itself.
- **Changed since**: after this run, only the layout of "Settled so far" and "Still open" in two forms (`Direct`, `Decide`). The scripted paths ran again; the real one did not.
- **Not run by a real agent**: `Discover`, `Notes`, `Refuse`; and `Post` only for a comment and labels, not for a close or a knowledge base entry.

## Contested findings

- **`SET FAILS` on `Gather`, `Grill`, `Post`** (and on `Read` in the first checks): the cases leave out outputs that the state declares as required (`resolved`, `decisions`, `finalLabels`) or a variable every route sets (`item`). The engine refuses an agent's visit without its required outputs before the rule matters.
- **`GAP` and `SET FAILS` on `Resolve`**: the cases give `target`, `category` and `from` as empty text. Every route into `Resolve` sets them from an enum; the hand cases with real values hold.
- **`FLOW UNSET` on `Grill`** (`outstanding`, `context.md`): the witness goes from a direct move (`toMove`) through `Confirm:reconsidered`, whose rule needs `mode == "triage"`. No run can take it.
- **proof line below 12/12**: the walker chains `Interpret:itemAsked` with `Mode:toMove`, which contradict on `mode`, and tries only the shortest routes; for `shown`, it plays only stand-in rows, and the row of `Discover` is evaluated without the `view` the earlier step set. Each end it marks is reached by a scripted run above.

## Assumptions

| the source says | chosen | why |
| --- | --- | --- |
| "Wait for direction", then "Verify the claim" and "Report what happened" | the maintainer decides twice: a direction before the verification, an outcome after it | the report is made to be acted on |
| what looks "unusual" is not defined | every transition the "State transitions" paragraph does not name (`constants.usual`); keeping the present state is usual | the paragraph is the source's own list |
| an unlabeled item "normally goes to `needs-triage` first" | evaluating it counts as that step; a direct move from unlabeled to another state is flagged | the evaluation is what `needs-triage` stands for |
| "`needs-info` returns to `needs-triage` once the reporter replies" | the run ends at `needsInfo`; the reply is found by a later invocation | the source has a bucket and a "resuming" section for it |
| "Let the maintainer pick" after "What's ready for agents to pick up?" too | the same list and pick form serve both; declining ends at `shown` | one act, same answer |
| "move #42 to wontfix" does not say why | `wontfix-rejected`, unless the words say it exists already; the confirmation shows it | the maintainer can hold it back |
| an item with no category label, moved directly | the category its text fits, shown at the confirmation | "exactly one category role" |
| "Optional comment if there's partial progress" | posted when something is established or a verification ran | the work is not lost |
| "shape a round of questions at a time" gives no bound | the maintainer may stop at any round and decide | a person is in the loop |
| nothing on a declined form | `unchanged`, an added end that does nothing in the tracker | no end of the source fits |
| nothing on a tracker refusing a part | `partlyApplied`, an added end naming what the tracker holds | never "nothing was done" after a partial effect |
| nothing on a request naming nothing | `unmatched`, an added end | |
| an agent's output failing its check | three calls, two for `Post`, which only corrects its record | |

## Owner answers (`logs/owner-1.json`)

- `direct-to-outcome`: `wontfix` and `needs-triage` go straight to step 5; "if the maintainer asks for verification first, do it": the choice `verify` in `Direct`.
- `override-comment`: a direct move posts step 5's comment after the confirmation; only `ready-for-agent` asks first.

## Two sentences deciding one case

The three cases are in `MAPPING.md` ("Two sentences deciding one case"), each pinned in `processes/cases.json`.

## Outside resources and their fakes

| resource | parameter | fake |
| --- | --- | --- |
| the issue tracker | `tracker`, `labels`, `prsInScope`, `externalRule` | `fixtures/bin/gh`, its state in `fixtures/.server/`; it refuses a command without `-R`, unknown labels and comments on a locked item |
| the project's checkout | `repo` | `fixtures/repos/tally`, a git repository made by `setup.sh`, with a real defect in its csv export |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md | `docs` | short versions in `fixtures/docs/`, written from what the source says of them |
| the skills `grilling`, `domain-modeling` | `<repo>/.claude/skills/` | none; the prompt says how to work without them |

## Narrowed, departures

- Narrowed: the prompts work a tracker with a `gh`-like CLI. The source leaves the tracker to its config.
- Narrowed: "Questions must be specific and actionable" is asked by the prompts only; no table can judge it.
- Departures: none.
- Not cleaned up: a grilling edits `GLOSSARY.md` and ADRs as it goes, so a run ending at `unchanged` may leave those edits in the checkout, uncommitted. The knowledge base entry is not committed either; the source does not ask for it.

## Counts

- `validate --strict` run by itself: 2 (each `check.sh` but the two `--mapping` ones also runs it).
- `check.sh`: 8 (2 `--mapping`, 1 `--static`, 5 with runs, one of them with the real agent); 3 of the 8 were stopped before their end.

Sequence diagram: `logs/check/sequence.md`.
