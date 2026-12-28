# Log

Formalize3, written by the driver from `logs/metrics.json` and `logs/driver.log`.

- End: formalized. Cost $4.698, machine time 2624 s (the expert's wait not counted), 4 agent calls, 1 question rounds (`logs/expert/`).

| state | visit | adapter | s | $ |
|---|---|---|---|---|
| Read | 1 | code | 0 | 0.000 |
| Model | 1 | claude | 2097 | 3.595 |
| Compile | 1 | code | 8 | 0.000 |
| Answer | 1 | claude | 89 | 0.434 |
| Compile | 2 | code | 5 | 0.000 |
| Check | 1 | code | 72 | 0.000 |
| Fix | 1 | claude | 33 | 0.150 |
| Compile | 3 | code | 6 | 0.000 |
| Check | 2 | code | 98 | 0.000 |
| Fix | 2 | claude | 77 | 0.519 |
| Compile | 4 | code | 12 | 0.000 |
| Check | 3 | code | 126 | 0.000 |
| Report | 1 | code | 1 | 0.000 |

## What the writer said

- Model 1: The cause is real: a lane ends the same way whether everything merged or something was left to the human, so the success route can't be told apart. I'm giving lanes two distinct ends.
- Answer 1: 
- Fix 1: 
- Fix 2: The three stalled runs never got past `Claim`, the second step, while other paths pass it. I'm checking whether anything in the model differs for them before I blame the runner.
