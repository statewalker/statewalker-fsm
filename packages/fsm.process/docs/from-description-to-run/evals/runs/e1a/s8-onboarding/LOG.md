# Log

Formalize3, written by the driver from `logs/metrics.json` and `logs/driver.log`.

- End: formalized. Cost $2.356, machine time 591 s (the expert's wait not counted), 2 agent calls, 1 question rounds (`logs/expert/`).

| state | visit | adapter | s | $ |
|---|---|---|---|---|
| Read | 1 | code | 0 | 0.000 |
| Model | 1 | claude | 282 | 1.358 |
| Compile | 1 | code | 1 | 0.000 |
| Answer | 1 | claude | 275 | 0.998 |
| Compile | 2 | code | 1 | 0.000 |
| Check | 1 | code | 32 | 0.000 |
| Report | 1 | code | 0 | 0.000 |

## What the writer said

- Model 1: 
- Answer 1: `model.json` now records all six of the owner's answers and behaves as they say. `node kit/check.mjs` prints `model: ok`, but only because I contested one finding. **Contested finding (`cover:Onboarding/Escalate`):** no generated path covers the Head of People moving the start date. The route is in the model, but the driver's generated paths won't prove it. The path generator only plays teams as confirming here, because a team can now end unconfirmed only when its deadline passes. The structures that did give it a path took away a team's chance to recover before the deadline, which the owner asked for. The reason is recorded in `departures`. **Changed to match the answers:** - **Team can't confirm (`teamCannot`):** a form that is turned down stays open until five working days before the start date. The process waits for all three teams, then escalates if any is still unconfirmed. - **Buddy absent (`buddyAbsent`):** People Ops names a different buddy, who is then asked to meet the new hire. - **Undoing work (`undoWork`):** when People Ops or the Head of People cancels, each team that had confirmed undoes its part before the onboarding ends: - IT disables the accounts and returns the laptop or cancels its order. - Facilities releases the badge and desk. - Payroll reverses the contract registration. **Already as answered:** - **Late review (`reviewLate`):** the email goes out as it stands and People Ops tells the manager. - **Survey declined (`noSurvey`):** the survey stays open
