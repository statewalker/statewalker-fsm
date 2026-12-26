# LOG

| time | what | command | result |
| --- | --- | --- | --- |
| 17:40:09 | read the skill, its references, the source, the engine's docs and examples | `cat` | source has 5 stages, 2 ends |
| 17:43:36 | wrote both charts, prompts and stand-ins; validated | `$FSM validate --strict` | 3 warnings: A2 (`draft`, `fixRounds` declared as agent outputs), D1 (`introduction`, `conclusion` not in `Assembly`'s cells) |
| 17:43:46 | fixed the three; static check with generated paths, 66 s | `check.sh --static --paths` | ok, 2 warnings (GAP `Sections`, AGENT EVENT `Review`); 6 paths pass, `abandoned` not generated |
| 17:45:30 | `Sections` ends `checkFailed` on any child without its text; `Review` takes the claim `acceptedAsIs`; declines test `declined` alone; wrote `cases.json`; removed the `paths/` the run above generated | `check.sh --static` | ok, 0 warnings, 0.2 s |
| 17:45:32 | two trial paths, at once, in scratch copies | `check.sh <copy>` | both PASS |
| 17:45:40 | generated paths in a scratch copy, 11 s (time approximate) | `check.sh --static --paths <copy>` | 9 of 9 PASS |
| 17:45:45 | wrote `MAPPING.md` (time approximate) | `check.sh --mapping` | `MAPPING.md: ok` |
| 17:46:08 | sequence diagram | `$FSM sequence` | in `RESULT.md` |
| 17:46:37 | wrote `RESULT.md`; last check | `check.sh --static`, `--mapping` | ok, 0 warnings; ok |

FRICTION: step 1 writes `MAPPING.md` before the chart; here the mapping was worked out first but the file was written after the charts, once the state names were settled.
FRICTION: tables.md says to declare what a rule sets as an output; on an agent state validate refuses it (A2). agents.md says so ("its counters and flags stay undeclared"). Declared them as optional inputs only.
FRICTION: the Newsletter example tests `status in ["declined", "expired"]`; the path generator only knows `== "declined"` and reported the end `abandoned` not generated. No form here has a deadline, so none can expire: `expired` was dropped as a dead value.
FRICTION: an agent's `event` enum is the table's events, so it offers the reviewer `acceptedAsIs`, which only the check may decide. The rules take that claim as a request to fix while rounds remain.
FRICTION: the shell asks for no paths but `--static --paths` writes `paths/` and rows into `standins.json`; ran it in a copy the second time.

Totals: validate by hand 1; check runs 8 (static 3 in the work folder and 1 in a copy, trial paths 2, mapping 2); wall time from 17:40:09 to 17:46:37.
