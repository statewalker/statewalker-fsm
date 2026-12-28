**s3-triage-skill (Formalize3, r3): 21 / 24, C9 fail.** The compiled process is faithful to the source, and all 71 scripted paths pass on two fresh copies with identical traces. The real-agent run fails because the generated fake `gh` cannot hold two labels.

```json
{ "scores": { "C1": 3, "C2": 2, "C3": 3, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 3 }, "total": 21, "C9": "fail" }
```

- **C2:** the four expected ends are reached, but no path covers the needs-info loop: the one path where the reporter replied stops at `EnterTriage:notApplied`.
- **C4:** the "Apply the outcome" phase was dissolved, leaving 36 direct children of the root. `ApplyNeedsInfo` and `NameRoles` duplicate `ApplyRoles`. The tier and effort of all 20 agent states fit their work.
- **C5:** two events each join two facts.
- **C8:** 2 compiles, 1 check run, 859 s of machine time and $3.06.

**C9:** the run ended in `stopped` instead of `readyForAgent`. The agents' files up to that point were accurate, and the brief was posted once. `ApplyRoles` was then refused three times, because the fake reads back only one label however many are added. With the fake repaired on a scratch copy and the library untouched, the same path passes.

## Three findings that matter most
These are faults in the compiler, not in the skill.

1. **The fake tracker keeps one label, not a set.** Scripted paths never call the fake, so `check.sh` stays green while no real agent can finish `ApplyRoles`.
2. **56 generated routes are dropped, 40 of them at `ApplyRoles`.** The generator gives that step an outcome its state does not allow, usually `readyForAgent`, then drops the route when the check refuses it. The PR branch, the grilling loop and most outcomes of the full evaluation are therefore untested. The four paths I wrote for those gaps pass, once finding 3 is worked around.
3. **Default stand-in rows fail their own checks.** The compiler inserts a `Round …` line under the first heading, so a path without its own rows ends in `stopped`.

## What the model could not express
- **Departures:** `RESULT.md` declares none, and I found nothing the source asks for that is missing.
- **Reporter's reply:** the process cannot wait for an answer given on the tracker, so that loop spans two runs. This is recorded as out of scope.
- **Library gap:** the fake's language has no way to describe an item with a set of labels.

## Top three changes
1. **`formalize3/compiler/artifacts.ts`, with `model.schema.json`:** give the fake a real label set, and replay each effect step's example against it. This fixes C9.
2. **`formalize3/compiler/routes.ts`, with `simulate.ts`:** choose an agent's outcome by whether its check holds on the route's data. This should raise C2.
3. **`formalize3/compiler/chart.ts` (`prunePhases`), with `writer/GUIDE.md`:** keep a phase that is a numbered stage of the source, and do not split one effect into two agent steps. This should raise C4.

I added only `evaluation.md` and `evaluation.json` to the work folder and made no commits. Git also shows changes to the skill's `cases.mjs` and `smoke.mjs`; those are not mine.
