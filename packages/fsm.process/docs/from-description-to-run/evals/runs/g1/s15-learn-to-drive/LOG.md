# Log

Formalize3, written by the driver from `logs/metrics.json` and `logs/driver.log`.

- End: formalized. Cost $5.193, machine time 1705 s (the expert's wait not counted), 4 agent calls, 2 question rounds (`logs/expert/`).

| state | visit | adapter | s | $ |
|---|---|---|---|---|
| Read | 1 | code | 0 | 0.000 |
| Model | 1 | claude | 671 | 2.902 |
| Compile | 1 | code | 7 | 0.000 |
| Answer | 1 | claude | 131 | 0.820 |
| Compile | 2 | code | 4 | 0.000 |
| Answer | 2 | claude | 72 | 0.430 |
| Compile | 3 | code | 4 | 0.000 |
| Check | 1 | code | 260 | 0.000 |
| Fix | 1 | claude | 266 | 1.040 |
| Compile | 4 | code | 8 | 0.000 |
| Check | 2 | code | 282 | 0.000 |
| Report | 1 | code | 0 | 0.000 |

## What the writer said

- Model 1: That took the check from over 2 minutes to 10 seconds. The only root error is `int(timestamp)`, which isn't supported; all the "cover" lines follow from it.
- Answer 1: `model.json` now holds all seven of the owner's answers, and `node kit/check.mjs` prints `model: ok`. That check covers the model's structure, rules and routes. It doesn't run the generated paths; the driver does that next. **What changed in how the process behaves** - **Practice and theory:** they now run at the same time as two separate tracks, each starting at the learner's minimum age. The driving test can only be booked once both are done; learners exempt from the theory test have only the practice track. - **Late provisional licence:** an online applicant is reminded after 1 week to check for DVLA messages, and contacts DVLA at 3 weeks. Postal applicants contact DVLA at 3 weeks. The run then keeps waiting until the licence arrives, DVLA refuses it or the learner gives up. - **Full licence not claimed within 2 years:** the learner goes back to the theory test and then the driving test. Exempt learners retake only the driving test. - **Giving up:** the learner can stop at any waiting step before passing, which ends the run as cancelled. Leaving after passing still ends it as driving. The other three answers (`pipAge`, `notEligible`, `finish`) matched what was already built, so only some wording changed. **For the owner to check** - **My assumption:** a renewed or replaced provisional licence is also chased at 3 weeks, because the owner only gave times for new applications. - **Contested findings:** I recorded three of the check's findings as wrong, all of the same kind. T
- Answer 2: 
- Fix 1: The missing one is `real-driving`, the path meant for real agents, which the stand-in runner skips. All 104 paths it can run pass.
