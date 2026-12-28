I scored the session **21/24**. One fault matters: a requester who resubmits an edited request unchanged never gets back to the manager. I wrote `evaluation.md` and `evaluation.json` into the work folder and changed nothing else in the repository.

```json
{ "scores": { "C1": 3, "C2": 2, "C3": 3, "C4": 3, "C5": 2, "C6": 3, "C7": 3, "C8": 2 }, "total": 21, "C9": "n/a (no agent states)" }
```

- **Reruns:** all 12 generated paths pass on both fresh copies, with identical traces.
- **C2:** five of the six expected paths pass. No session path covered the sixth, the robustness path, so I wrote it, and it does not end.
- **C8:** 4 compiles, 3 checks and 176 s of machine time, with no dead end.

## Findings that matter most
1. **Unchanged edit gets stuck (high).** The `edited` rule (`process.fsm.json:724`) requires something to differ from the last version.
   - **Cause:** the second review asked for that rule and the writer added it. A generated two-round path that used to pass was then replaced by a one-round path, and `RESULT.md` doesn't mention it.
   - **Already fixed:** commit `03f287f0` addresses this. Today's check refuses this model, and with the clause removed all 12 regenerated paths pass.
2. **A phase outcome is false on one exit (medium).** `ManagerApproval` promises the manager's decision. If the requester gives up there, it ends with the verdict still at `ask`.
3. **The first draft lacked contract criteria (medium).** The send-back, finance's limit and who places the order were missing, which cost a fix round and a compile.

## What the model could not express
The review goes to any manager, not the requester's own. That is a limit of the model and compiler: the library can address a form to a named person (`packages/fsm.process/README.md:879`). The library lacks nothing the source asks for.

## Top three changes
All three files are under `formalize3/`:
1. **`compiler/compile.ts`** (C2): report every path that passed before and no longer replays. `03f287f0` covers only this one case.
2. **`compiler/acceptance.ts`** (C5): check that a phase's outcome holds on each of its exits.
3. **`writer/GUIDE.md`** (C8): ask in the first draft for a root criterion for each source sentence that gives or limits a person's choice.

## Caveats
- **Earlier scores seen:** while tracing the cause I saw a commit subject giving earlier scores for this scenario ("21, 24"). My scores rest on my own reruns.
- **Which version ran:** `metrics.json` records commit `cf36bc71`, from before the fix, but `driver.log` is timestamped after it. The run's behaviour matches the older version, so I treated the fix as coming later.
