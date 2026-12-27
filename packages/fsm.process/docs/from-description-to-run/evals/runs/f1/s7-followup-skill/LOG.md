# Log

Formalize3, written by the driver from `logs/metrics.json` and `logs/driver.log`.

- End: formalized. Cost $3.427, machine time 1089 s (the expert's wait not counted), 2 agent calls, 1 question rounds (`logs/expert/`).

| state | visit | adapter | s | $ |
|---|---|---|---|---|
| Read | 1 | code | 0 | 0.000 |
| Model | 1 | claude | 504 | 2.128 |
| Compile | 1 | code | 3 | 0.000 |
| Answer | 1 | claude | 488 | 1.299 |
| Compile | 2 | code | 14 | 0.000 |
| Check | 1 | code | 80 | 0.000 |
| Report | 1 | code | 0 | 0.000 |

## What the writer said

- Model 1: That command was slow because it ran five full checks one after another. I'll run the next set of variants side by side, each in its own copy, with no more at once than the machine has cores.
- Answer 1: The search depth looks like the problem. These four variants separate that from the cell resets and from the route after `passesSpent`, still one copy per core.
