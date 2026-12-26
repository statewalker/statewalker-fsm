# Log

| time | what | command | result |
| --- | --- | --- | --- |
| 16:04:18 | read the source, the skill, all ten reference files, `data-scopes.md`, `authoring.md` (tables), the Proposal and Newsletter examples | | |
| 16:08:11 | step 1: mapped the source in thought (two processes, the gate in the child); no question for the owner: none changes a route that the source or ordinary practice leaves open | | `MAPPING.md` itself was written at step 3 |
| 16:11:54 | step 2: both charts, from a generator in `.scratch/` | `$FSM validate --strict processes` (1) | A3 for the prompts to write; S8, P1, T1: `Hold` had a timer and no events |
| 16:12 | `Hold` given a rule beside its timer; placeholder prompts | `$FSM validate --strict processes` (2) | A2 for every variable an agent state's rules set; D1 `lower-lanes.md` |
| 16:13:19 | step 4: the 19 prompts; agent states no longer declare what their rules set | `$FSM validate --strict processes` (3) | valid |
| 16:13:58 | stand-ins, fixtures, `smoke-params.json` | validate (4); `check.sh --routes --cases --paths-needed` (1) | routes ok; NO CASE, GAP, SET FAILS: no start parameters for `Lane`, cross-field rules |
| 16:15:26 | `processes/cases.json`, 73 cases; `has(outputs.newIssues)` | validate (5); layers (2) | 6 findings |
| 16:16:04 | `filed` merged by equality; `noTicket` case | validate (6); layers (3); trial run of the ordinary run in a scratch copy (1) | 5 findings; the trial ended `waitingOnHuman`, not `landed` |
| 16:16:20 | the trial's cause read: `newIssues` was required, and `[]` twice is "unchanged" on a first visit, so `VersionPr` failed | validate (7); layers (4) | valid; cases ok |
| 16:16:58 | `newIssues`, `event` optional in `Lane` | validate (8); layers (5); trials: ordinary, critical finding (2) | valid; routes, cases ok; trials end `landed`, `waitingOnHuman` |
| 16:18:32 | step 3: `MAPPING.md`; the report also lists the findings fixed and the issues filed; `ConfirmPublish` files flakes | validate (9); layers (6); `--mapping` (1); trial (1) | ok; 3 lint lines on event wording |
| 16:18:54 | three events reworded | validate (10); layers (7); `--mapping` (2); trials: ordinary, npm refusals (2) | all ok |
| 16:19:18 | `Unposted` keeps the steps already written | validate (11); layers (8); `--mapping` (3); trials: ordinary, critical with a decline, npm refusals (3) | all ok |
| 16:19:57 | `RESULT.md`, `LOG.md` | validate (12); layers (9); `--mapping` (4) | all ok |
| 16:22:17 | second turn: read the check and the review's three findings; all three hold | | |
| 16:23:42 | the bound `maxLooks`; verdict and comment tied to their pull request, head and item; `fixRecords`, `record.md` | validate (13); layers (10); trials: ordinary, critical fixed once, `maxLooks` 0 (3) | valid; the hand cases and one trial still had the old verdict text: 15 findings, that trial stopped at the branch question |
| 16:24:14 | cases (82), trial stand-ins, `MAPPING.md` | validate (14); layers (11); `--mapping` (5); trials: critical open, npm refusals, critical fixed once (3) | all ok; the merge's record holds the first pass's critical fix |
| 16:24:42 | `RESULT.md`, `LOG.md` | validate (15); layers (12); `--mapping` (6) | all ok |
| 16:27:24 | third turn: read the review's one finding; it holds | | |
| 16:27:33 | `noBranch` adds the release of what is merged to the waiting list; two cases; `MAPPING.md` | validate (16); layers (13); `--mapping` (7); trials: ordinary, declined after a merge (2) | trials ok; 3 rule findings: the check feeds text where `merged` holds objects |
| 16:27:56 | the expression tolerates it (`has(m.issue)`) | validate (17); layers (14); trial: declined after a merge (1) | all ok; the trial lists the release for the human |
| 16:28:10 | `RESULT.md`, `LOG.md` | validate (18); layers (15); `--mapping` (8) | all ok |

The shell's smoke path fails on its route: it asks for `noTicket` then `ticketTurn`, and for `landed` after `missed`, which the rules exclude. Its run ends on `landed`. `RESULT.md` says so.

The check's two `FLOW` lines need no change: `Gather` and `Landing` write the file they read on entry, before their rules are evaluated.

FRICTION: `chart.md` and `agents.md` ask for bounds on loops without a person; `waits.md` says nothing of a poll. The wait for lower layers had none until the review.

FRICTION: `agents.md` says each output names its item, for variables; the same holds for files (`verdict.md`, `waiting.md`), which a later visit only has to leave present.

FRICTION: `tables.md` and `chart.md` say every state declares what it writes; `validate` (A2) refuses an agent state that declares a variable its own rules `set`. Such variables are declared only in the `cells` of the composite or the root.

FRICTION: `waits.md` gives a timer as `after` on a waiting state, but a leaf without an events table fails P1, and the timer's event must be declared: `Hold` has a real rule beside its timer (nobody is at work any more).

FRICTION: the rule layer does not know timers. A leaf that waits for its `after` is reported as a GAP, and a hand case expecting `WAIT` counts as one too. `scripted/standins.json` therefore holds one sample row for `Hold` (the content that fires its rule), so the check never evaluates the waiting content there. The waiting itself was seen in the trial runs (`Landing -notYet-> Hold -lookAgain-> Landing`).

FRICTION: a leaf that writes JSON and parses it (`Gather`) is checked with the text `x`. Two sample rows for `Gather` in `standins.json` give the check real contents. No agent plays the rows of `Hold` and `Gather`.

FRICTION: hand cases and stand-in rows start with no variables, so `_params` in `cases.json` also sets the variables `Lane/Open` always sets.

FRICTION: a rule cannot read a shared path computed at run time (E1), so a child cannot watch its siblings' results. `Landing` lists the missing ones in a file on entry, and `Hold` polls every twenty seconds.

FRICTION: `children.md` keeps the coordinator's gate in the parent, after the join, but a join makes every lane wait for the slowest one. The gate sits in the child, with a `MAPPING.md` row.

Totals: 18 validate runs by hand; 15 layer runs and 8 mapping lints; 18 trial runs of the whole library in scratch copies (one ended wrongly and led to a fix, one stopped on outdated trial data); wall time about 16 minutes for the first turn and about 3 minutes for the second, about 2 minutes for the third.
