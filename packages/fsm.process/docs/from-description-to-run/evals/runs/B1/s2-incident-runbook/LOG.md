# LOG

| time | what | command | result |
| --- | --- | --- | --- |
| 16:20:36 | read the skill, its references, the source and the engine's docs on tables, timers and forms | `cat`, `grep` | the other eval runs of this scenario were left unread |
| 16:24:04 | wrote the chart, manifest and stand-in player; validate (1) | `$FSM validate --strict processes` | 5 errors, all from the missing prompts and stand-in rows |
| 16:24:23 | wrote the prompts, stand-ins and smoke parameters; validate (2), scopes, layers (1) | `$FSM scopes`, `check.sh --routes --cases --paths-needed` | valid; routes ok; cases ok (1068) |
| 16:24:51 | wrote `cases.json`; cases (2); scratch check (1) | `check.sh --cases`, `check.sh .scratch/trial` | one hand case refused (`wait`); the smoke generator found no answers |
| 16:25:16 | made the strictest branch the default in `Confirmer` and `PostmortemNeed`; validate (3); scratch check (2) | same | 6 of 7 runs pass; smoke misses `Postmortem:revise` |
| 16:25:37 | the stand-in's first postmortem lacks a section; scratch check (3) | same | 7 of 7 pass |
| 16:26:27 | nested the headings of `escalation.md`, wrote MAPPING.md; mapping lint, validate (4), layers (3), sequence, scratch check (4) | `check.sh --mapping`, `$FSM sequence` | all ok; 7 of 7 pass |
| 16:26:57 | wrote RESULT.md and this log, removed the scratch copy | | done |

FRICTION: testing.md says a case's `expect` may be `"wait"`; cases.mjs accepts only `"WAIT"`. Used `WAIT`.
FRICTION: waits.md asks for the wait as a parameter read by a clock trigger; the tables-only rule forbids triggers and tables.md is silent on windows. Used the form's `deadline`, a departure in RESULT.md.
FRICTION: people.md has a later step address whoever answered earlier through `answeredBy`; a table cannot read it. Kept the role in `responder`, a departure.
FRICTION: a rule's `reason` on a send-back is not shown by a table's form (only a re-ask's is). The messages show `${state.reason}` themselves.
FRICTION: agents.md sends `checkFailed` and `failed` "to the source's end for that failure, else out to the root"; the source lists its ends exhaustively and names none for this. Used `escalated`.
FRICTION: the smoke generator does not know agent outputs, so a decision on one must fall by default to the branch its route takes, and its route includes `Postmortem:revise`. Reordered two decisions (same meaning) and made the stand-in's first draft incomplete.

Totals: validate by hand 5; check runs 9 (layers 3, mapping lint 2, whole check on the scratch copy 4); wall time from 16:20:36 to 16:26:57.
