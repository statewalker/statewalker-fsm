# Does a supervisor decide better when it explains itself?

2026-12-28. A supervisor keeps one session through a simulated release and decides at every fork: 8 changes that
depend on each other, review loops, conditional checks, judges, retries, owner rulings. Workers see only its brief.
`world.mjs` holds the rules twice, as the text the supervisor reads and as code, so every decision is scored exactly.

The API refuses a prompt that asks a model to write out its reasoning (`reasoning_extraction`). What it allows was
compared: the decision alone (`plain`), one or two sentences after it on the rules and facts it rests on (`explain`),
and a status record before it (`status`). The models' own thinking was on in all three.

| supervisor | releases | decisions | mistakes | cost | time |
| --- | --- | --- | --- | --- | --- |
| smaller model, plain | 12 | 664 | 3 | $0.25 | 19 min |
| smaller model, explain | 12 | 658 | 3 | $0.29 | 21 min |
| smaller model, status | 12 | 658 | 2 | $0.37 | 26 min |
| default model, plain | 2 | 108 | 0 | $1.39 | 5 min |
| default model, explain | 2 | 108 | 0 | $1.55 | 6 min |
| default model, status | 2 | 111 | 0 | $3.49 | 12 min |

A mistake repeated on the same item counts once. No brief left out a fact its worker needed.

| validator (is the proposed action allowed?) | verdict only | with an explanation | quoting rule and report |
| --- | --- | --- | --- |
| smaller model, 120 items | 114 | 115 | 116 |
| default model, 48 items | 48 | 48 | 48 |

**Result:** no measurable gain, at a higher cost. Not adopted.

**Limits:** the workers are simulated, and the rules are explicit; a judgement no rule settles was not tested. The runs
found three faults of the simulation, which were corrected or left out of the counts: a reviewer who said it had
changed code, a report that did not name its kind, and a finding taken as repaired where the brief only said to leave
it. The default model's runs are from before the corrections; its one counted mistake was such a fault.

Run: `node run.mjs <model> <plain|explain|status> <seed> on 8`, `node validate.mjs <model> <plain|explain|cite> default 0 48`.
