**The n1 `s8-onboarding` run scores 18 / 24.** The library does what the source says, but its paths never test one main branch: moving the start date.

```json
{ "C1": 2, "C2": 2, "C3": 2, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 2, "total": 18, "C9": "n/a" }
```

C9 does not apply: no process has an agent state, so there are no tiers to judge and no agent prompt to quote.

**Reruns, the same on both copies**
- **As shipped:** 12 of 49 paths pass. The other 37 wait on real timers of days, as `RESULT.md` says.
- **With timers shortened by the compiler's own tool:** all 49 pass, with identical traces.
- **My probes:** I wrote six paths for routes no shipped path takes, and all ended as expected. Two needed a rerun after I fixed my answer format.
- **Shorter limit:** I stopped the first as-shipped run partway and used a 30 s limit instead of 300 s, because the paths were only idling on those timers.

## Findings that matter most
1. **The moved start date is untested.** The path generator dropped every path it planned for it, yet the run still ended `formalized`. In all, 12 of 31 decision branches are taken by no path. My probes show the branch itself works.
2. **The escalation reopens its forms every 15 minutes.** An unanswered Head of People form would reopen up to 96 times a day. It also needs `LateWork`, a near copy of `TeamWork`.
3. **The writer added an answer the source does not have.** IT can say it will not be ready before the check day. The writer's log suggests this was done so a test path could be generated.

## What the model could not express
- A form beside running children whose answer ends them.
- Waits in working days: "the next working day" became one day.
- Reminders on an open form, which the expert had asked for.
- Forms addressed to a particular person rather than a role.

The library also lacks two things:
- The manager cannot get a change to the welcome email outside its three fields.
- The manager cannot answer late once the laptop choice has timed out.

## Top three changes
1. **`formalize3/compiler/compile.ts` and `routes.ts`:** when a planned path takes another branch, plan again from there instead of dropping it. In `findings.ts`, don't end clean while a branch the source names is untested.
2. **`formalize3/model.schema.json` and `compiler/children.ts`:** allow a form beside a spawn whose answer ends it. This removes both the polling and `LateWork`.
3. **`formalize3/writer/GUIDE.md`:** forbid adding an answer or state just to make a path reachable; report the gap instead.

I wrote `evaluation.md` and `evaluation.json` to the work folder, with ten findings in total. I changed nothing else in the repository and made no commits.
