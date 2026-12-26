I've written `evaluation.md` and `evaluation.json` to the D4 `s2-incident-runbook` work folder. The run scores **22 / 24, and C9 passes**. Nothing else in the repository changed, and I made no commits.

| C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 | Total | C9 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 3 | 2 | 3 | 3 | 2 | 3 | 3 | 3 | **22** | pass |

All 16 scripted paths pass on both fresh copies, with the same ends and the same files. On the real-agent path, claude rated the incident SEV1, so the run went through the commander and ended `resolved`. A real rediagnose loop I added also passed, and the second diagnosis used the engineer's reason.

## Three findings that matter most
1. **A rediagnosis that changes nothing is accepted.** On a second visit, a stand-in answer with no new `diagnosis.md` and no `severity` still passed the check. The earlier visit's file and value appear to satisfy the rule. The skill's `reference/tables.md` should warn about this and ask for a path whose second visit returns nothing new.
2. **No path tests either 15-minute timeout.** The backup paths use a decline instead. `RESULT.md` names the gap but doesn't say why no shortened copy was run. With the timers cut to 5 seconds, both timeout routes passed.
3. **No scripted path covers SEV1, commander confirms, postmortem, resolved.** The route works, both in my probe and in the real-agent run. It shows up only as one entry in the `unproved` line.

## What the model could not express
- **A form for one particular person:** "the engineer who acknowledged" becomes the role "responding engineer". This is the only departure the run recorded.
- **A shortened run to test a deadline:** neither the model nor the compiler can ask for one.
- **"This visit must produce something new":** an outcome can only require that a file or value is present.

The library lacks nothing the source asks for. However, `MAPPING.md` lists the backup's escalation only as a decline and leaves out the 15-minute timeout, though the chart has it.

## Top three compiler changes
I haven't tested any of these fixes.
1. **`compiler/routes.ts` (`usable()`) and D's `check.sh`:** allow paths through any deadline, and run them on a copy with shortened timers. This would raise C2.
2. **`compiler/routes.ts` (`stepNext`):** test a branch's condition against the known value, not against the branch's example. SEV1 is rejected today only because the example says SEV2. This would raise C2.
3. **`compiler/chart.ts`:** make a revisited agent step prove it produced something new, and generate a path that checks this. It probably needs an engine change too, so that rules see only the current call's outputs. This would raise C5.
