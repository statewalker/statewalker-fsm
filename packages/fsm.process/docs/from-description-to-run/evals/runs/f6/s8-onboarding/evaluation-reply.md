The f6 s8-onboarding library scores **19 / 24**. All 43 generated paths end as expected on two fresh copies, once the timers are shortened. C9 does not apply, because the process has no agent states.

```json
{ "C1": 2, "C2": 2, "C3": 2, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 3, "total": 19, "C9": "n/a (no agent states)" }
```

- **Reruns:** I ran the paths with a frozen copy of the skill's `check.sh`, on copies whose timers `short.ts` shortens. The ends, routes, instance counts and files are the same in both.
- **Real timers:** on the library as it is, 14 paths pass. The other 29 print `NOT ENDED` because they wait on real dates, as `RESULT.md` says they will.

## Findings that matter most
1. **A missing field is never tested.** In `check-request-returned` the request is complete every time, even though People Ops returns it as incomplete. The compiler dropped the two routes that would vary the request and reported that only as a note. My own path with a missing start date passes, so the chart is right and only the test is missing.
2. **Some forms are asked again with the wrong message.** If Payroll answers "registered" with no contract attached, it is told "Fill in the answer: it may not be left blank." The same happens when People Ops accepts an incomplete request.
3. **The three teams share one child process.** IT, Facilities and Payroll all run `Prepare`, because the schema allows only one process per spawn. A single `confirmation` value therefore holds an asset tag, a desk number or a registration, and `handback/facilities.md` holds the contract path.

## What the model could not express
- **Different child processes joined together:** not declared as a departure.
- **A retry on the next working day:** it retries after one calendar day, which is declared. Not declared is that this wait can delay the escalation by up to a day.
- **A form for one named person:** the buddy's form goes to the buddy role, with the name in the message. This is declared.
- **Withdrawal offered again after a "no" while the teams work:** my probe path confirmed it is not. `RESULT.md` declares this, but `MAPPING.md` does not.

## Top three changes to Formalize3
1. **`compiler/routes.ts`, with `compiler/findings.ts`:** generate the missing-field path through the send-back, and report a dropped route as a finding. This is the gap in C2.
2. **`model.schema.json` (`$defs.spawn`), with `compiler/children.ts`, `compiler/chart.ts` and `writer/GUIDE.md`:** allow several child processes under one join. This is the gap in C4.
3. **`compiler/completeness.ts`, with `writer/GUIDE.md`:** flag a wait that can outlast the process's deadline, and point writers to `wait.at` for working days. This is most of the gap in C3.

`evaluation.md` and `evaluation.json` are in the work folder with all nine findings. I changed nothing else in the repository and made no commits.
