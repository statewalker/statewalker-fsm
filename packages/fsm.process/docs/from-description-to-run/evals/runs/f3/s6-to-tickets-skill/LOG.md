# Log

Formalize3, written by the driver from `logs/metrics.json` and `logs/driver.log`.

- End: formalized. Cost $1.384, machine time 302 s (the expert's wait not counted), 2 agent calls, 1 question rounds (`logs/expert/`).

| state | visit | adapter | s | $ |
|---|---|---|---|---|
| Read | 1 | code | 0 | 0.000 |
| Model | 1 | claude | 204 | 1.036 |
| Compile | 1 | code | 0 | 0.000 |
| Answer | 1 | claude | 67 | 0.348 |
| Compile | 2 | code | 0 | 0.000 |
| Check | 1 | code | 31 | 0.000 |
| Report | 1 | code | 0 | 0.000 |

## What the writer said

- Model 1: 
- Answer 1: `model.json` now records all four of the owner's answers and behaves as they say. `node kit/check.mjs` prints `model: ok`. - **Unreadable reference:** the run stops, and its note says where the agent looked and why it couldn't read the reference. It never goes on from the conversation alone. - **Agent failure in Gather, Explore or Draft:** the run now writes `stopped.md`, naming the step that failed and why, then ends `stopped` (not a success). If the agent crashes or its answers keep failing the check, the reason given is only a general one. Skipping exploration because the codebase was already explored doesn't count as a failure. - **Tracker refuses:** the run stops and hands back the approved tickets plus `unpublished.md`. That file covers every approved ticket, with its identifier or `missing`, and any blocking links still missing. If the agent crashes instead of reporting the refusal, the file tells the user to look in the tracker before publishing again. - **User stops without approving:** the run ends `cancelled` and publishes nothing. The model already did this, so I only recorded the answer. I also gave local ticket files the same treatment: if the project folder can't be written, the user gets the same ticket-by-ticket account. The owner's answers didn't cover that case. The one existing departure stays, because no answer settles it: the check only requires a contract ticket to be blocked by at least one migrate batch, not all of them.
