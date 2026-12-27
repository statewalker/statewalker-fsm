# Log

Formalize3, written by the driver from `logs/metrics.json` and `logs/driver.log`.

- End: formalized. Cost $1.626, machine time 423 s (the expert's wait not counted), 2 agent calls, 1 question rounds (`logs/expert/`).

| state | visit | adapter | s | $ |
|---|---|---|---|---|
| Read | 1 | code | 0 | 0.000 |
| Model | 1 | claude | 270 | 1.339 |
| Compile | 1 | code | 1 | 0.000 |
| Answer | 1 | claude | 58 | 0.287 |
| Compile | 2 | code | 1 | 0.000 |
| Check | 1 | code | 93 | 0.000 |
| Report | 1 | code | 0 | 0.000 |

## What the writer said

- Model 1: `model.json` now models the whole onboarding process and the check prints `model: ok`. I'm submitting the result now.
- Answer 1: `model.json` now holds all six of the owner's answers, and `node kit/check.mjs` prints `model: ok`. **Already modelled this way:** `whoCancels`, `teamDeclines` and `reviewDeclined` match the defaults I had built on, so I only recorded them. **Changed to fit the answers:** - **`noSurvey`**: declining the survey or not holding the follow-up no longer cancels the onboarding. It ends complete, and a new `onboarding-record.md` notes what is missing. - **`movedDate`**: confirmed teams were already left alone. Now a replacement laptop choice or a contract file provided before the date moved is also kept, so nobody is asked for it twice. A team that hadn't confirmed still gets its open form again, which is noted as a departure. - **`buddyUnavailable`**: People Ops still assigns another buddy, but in a separate day-one step. Before, People Ops could have cancelled the onboarding at that point, after the hire had started. **My assumption, for the owner to check:** if People Ops names no replacement buddy on day one, they are asked again until they do. The answers don't cover that case, and I recorded it in the model's assumptions.
