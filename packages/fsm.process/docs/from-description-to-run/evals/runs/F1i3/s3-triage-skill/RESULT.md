# Triage process library: result

## Summary

**The exported library does not pass validation.** The current check reports 11 errors, all from leftover files under `out/processes/Triage` (old prompts and stand-ins). No path was run against the current chart. This report step may not edit those files.

The library is one process, `Triage`. It interprets the maintainer's request, lists items or picks one, gathers its context, settles category and state with the maintainer (recommend, verify, grill), and applies the outcome. A direct state move takes a separate route with a confirmation. Its five stages are `Choose`, `Gather`, `Settle`, `Apply` and `Override`. See MAPPING.md.

## Verification

`out/logs/check/summary.txt` holds three blocks, and **only the first is about the current chart**:

- The second block repeats the same 11 errors from a previous run.
- The third block comes from an earlier chart. It names states such as `Apply/SetRoles` and `Apply/Post` that no longer exist, and its `paths:` line belongs to that chart.
- The likely cause is in `tools/final-check.sh`: the default check stops at validation without writing a new `summary.txt`, and the script then copies the previous one.

### Current run

```
static: 11 error(s), 0 warning(s)
```

There is no `paths:` line for the current chart.

```
ERROR VALID P6            Triage/Triage/lib/standins.ts:26: imports "../scripted/standins.gen.json", which is not a file of the process
```
a leftover stand-in module imports a generated file that is not in the library.

```
ERROR VALID P3            Triage/Triage/scripted/index.ts: exports "DraftBrief", which names no state
```
leftover stand-in export for `DraftBrief`, a state name that the current chart does not have.

```
ERROR VALID P3            Triage/Triage/scripted/index.ts: exports "DraftClosing", which names no state
```
leftover stand-in export for `DraftClosing`, a state name that the current chart does not have.

```
ERROR VALID P3            Triage/Triage/scripted/index.ts: exports "Post", which names no state
```
leftover stand-in export for `Post`, a state name that the current chart does not have.

```
ERROR VALID P3            Triage/Triage/scripted/index.ts: exports "RecordRejection", which names no state
```
leftover stand-in export for `RecordRejection`, a state name that the current chart does not have.

```
ERROR VALID P3            Triage/Triage/scripted/index.ts: exports "SetRoles", which names no state
```
leftover stand-in export for `SetRoles`, a state name that the current chart does not have.

```
ERROR VALID P3            Triage/Triage/prompts/DraftBrief.md: prompt "DraftBrief" names no state
```
leftover prompt file for `DraftBrief`, a state name that the current chart does not have.

```
ERROR VALID P3            Triage/Triage/prompts/DraftClosing.md: prompt "DraftClosing" names no state
```
leftover prompt file for `DraftClosing`, a state name that the current chart does not have.

```
ERROR VALID P3            Triage/Triage/prompts/Post.md: prompt "Post" names no state
```
leftover prompt file for `Post`, a state name that the current chart does not have.

```
ERROR VALID P3            Triage/Triage/prompts/RecordRejection.md: prompt "RecordRejection" names no state
```
leftover prompt file for `RecordRejection`, a state name that the current chart does not have.

```
ERROR VALID P3            Triage/Triage/prompts/SetRoles.md: prompt "SetRoles" names no state
```
leftover prompt file for `SetRoles`, a state name that the current chart does not have.

### Previous run, repeated (same errors)

```
static: 11 error(s), 0 warning(s)
```

```
ERROR VALID P6            Triage/Triage/lib/standins.ts:26: imports "../scripted/standins.gen.json", which is not a file of the process
```
a leftover stand-in module imports a generated file that is not in the library.

```
ERROR VALID P3            Triage/Triage/scripted/index.ts: exports "DraftBrief", which names no state
```
leftover stand-in export for `DraftBrief`, a state name that the current chart does not have.

```
ERROR VALID P3            Triage/Triage/scripted/index.ts: exports "DraftClosing", which names no state
```
leftover stand-in export for `DraftClosing`, a state name that the current chart does not have.

```
ERROR VALID P3            Triage/Triage/scripted/index.ts: exports "Post", which names no state
```
leftover stand-in export for `Post`, a state name that the current chart does not have.

```
ERROR VALID P3            Triage/Triage/scripted/index.ts: exports "RecordRejection", which names no state
```
leftover stand-in export for `RecordRejection`, a state name that the current chart does not have.

```
ERROR VALID P3            Triage/Triage/scripted/index.ts: exports "SetRoles", which names no state
```
leftover stand-in export for `SetRoles`, a state name that the current chart does not have.

```
ERROR VALID P3            Triage/Triage/prompts/DraftBrief.md: prompt "DraftBrief" names no state
```
leftover prompt file for `DraftBrief`, a state name that the current chart does not have.

```
ERROR VALID P3            Triage/Triage/prompts/DraftClosing.md: prompt "DraftClosing" names no state
```
leftover prompt file for `DraftClosing`, a state name that the current chart does not have.

```
ERROR VALID P3            Triage/Triage/prompts/Post.md: prompt "Post" names no state
```
leftover prompt file for `Post`, a state name that the current chart does not have.

```
ERROR VALID P3            Triage/Triage/prompts/RecordRejection.md: prompt "RecordRejection" names no state
```
leftover prompt file for `RecordRejection`, a state name that the current chart does not have.

```
ERROR VALID P3            Triage/Triage/prompts/SetRoles.md: prompt "SetRoles" names no state
```
leftover prompt file for `SetRoles`, a state name that the current chart does not have.

### Stale: an earlier chart

The lines below are quoted for completeness. They do not describe the exported chart. The "not generated" lines in that block are the path generator's report, which I did not check.

```
static: 16 error(s), 39 warning(s) (1 processes, 20/39 states reached, 13 ends witnessed; 33 table leaves, 20906 cases; 25 reads checked)
paths: 1 generated for Triage (0 pass, 1 fail), 79 not generated; ends 1/11, decision branches 1/58
```

```
ERROR RULE  CASE FAILS    Triage/Gather/ReadItem: case "an unlabeled item is due for needs-triage": expected triageDue, got revise (event=absent; item.state=null; reporterReplied=absent)
```
a hand case disagreed with the rule of that older chart.

```
ERROR RULE  CASE FAILS    Triage/Gather/ReadItem: case "a needs-info item with a reply is due for needs-triage": expected triageDue, got revise (event=absent; item.state="needs-info"; reporterReplied=absent)
```
a hand case disagreed with the rule of that older chart.

```
ERROR RULE  CASE FAILS    Triage/Gather/ReadItem: case "a needs-info item without a reply keeps its state": expected itemRead, got revise (event=absent; item.state="needs-info"; reporterReplied=absent)
```
a hand case disagreed with the rule of that older chart.

```
ERROR RULE  CASE FAILS    Triage/Gather/ReadItem: case "a ready item keeps its state despite a reply": expected itemRead, got revise (event=absent; item.state="ready-for-human"; reporterReplied=absent)
```
a hand case disagreed with the rule of that older chart.

```
ERROR RULE  CASE FAILS    Triage/Gather/MoveToTriage: case "the tracker shows needs-triage": expected moved, got revise (event=absent; labelsAfter=absent; labels=absent)
```
a hand case disagreed with the rule of that older chart.

```
ERROR RULE  CASE FAILS    Triage/Apply/SetRoles: case "ready for an agent, comment posted": expected applied, got revise (event="applied"; labelsNow=["bug","ready-for-agent"]; closed=false; decision.category="bug"; decision.state="ready-for-agent"; commentRef="c1"; outOfScopeFile=""; postedComment="text"; labels=absent)
```
a hand case disagreed with the rule of that older chart.

```
ERROR RULE  CASE FAILS    Triage/Apply/SetRoles: case "rejected enhancement closed": expected applied, got revise (event="applied"; labelsNow=["enhancement","wontfix"]; closed=true; decision.category="enhancement"; decision.state="wontfix"; commentRef="c1"; outOfScopeFile=".out-of-scope/dark-mode.md"; postedComment="text"; labels=absent)
```
a hand case disagreed with the rule of that older chart.

```
ERROR RULE  CASE FAILS    Triage/Apply/SetRoles: case "triage without a comment": expected applied, got revise (event="applied"; labelsNow=["bug","needs-triage"]; closed=false; decision.category="bug"; decision.state="needs-triage"; commentRef=""; outOfScopeFile=""; postedComment=""; labels=absent)
```
a hand case disagreed with the rule of that older chart.

```
ERROR RULE  CASE FAILS    Triage/Apply/Route: case "already implemented": expected alreadyImplemented, got rejected (record.state=absent; decision.wontfixCause=absent)
```
a hand case disagreed with the rule of that older chart.

```
ERROR RULE  CASE FAILS    Triage/Apply/Route: case "needs info": expected needsInfo, got rejected (record.state=absent; decision.wontfixCause=absent)
```
a hand case disagreed with the rule of that older chart.

```
ERROR RULE  AGENT EVENT   Triage/Gather/ReadItem: triageDue: its rule accepts only event "read", which the agent's `event` enum (triageDue, itemRead) does not list: no output of the agent produces triageDue
```
the older chart's rule tested a different claim word than its event list offered, so the event could not be produced.

```
ERROR RULE  AGENT EVENT   Triage/Gather/ReadItem: itemRead: its rule accepts only event "read", which the agent's `event` enum (triageDue, itemRead) does not list: no output of the agent produces itemRead
```
the older chart's rule tested a different claim word than its event list offered, so the event could not be produced.

```
ERROR RULE  AGENT EVENT   Triage/Gather/CheckCodebase: gathered: its rule accepts only event "checked", which the agent's `event` enum (gathered) does not list: no output of the agent produces gathered
```
the older chart's rule tested a different claim word than its event list offered, so the event could not be produced.

```
ERROR RULE  AGENT EVENT   Triage/Settle/Grill: roundAsked: its rule accepts only event "asks", which the agent's `event` enum (roundAsked, shaped) does not list: no output of the agent produces roundAsked
```
the older chart's rule tested a different claim word than its event list offered, so the event could not be produced.

```
ERROR RULE  AGENT EVENT   Triage/Settle/Conclude: pictureChanged: its rule accepts only event "changed", which the agent's `event` enum (settled, pictureChanged) does not list: no output of the agent produces pictureChanged
```
the older chart's rule tested a different claim word than its event list offered, so the event could not be produced.

```
ERROR REACH END UNREACHED Triage end directionWithheld: reached only through an event no input produces (ReadItem:triageDue, ReadItem:itemRead, CheckCodebase:gathered, Grill:roundAsked, Conclude:pictureChanged)
```
that end sat behind the events the older rules could not produce.

```
warn  RULE  NO CASE       Triage/Gather/ReadItem: triageDue: no case makes its rule hold (when outputs.event == "read" && (vars.item.state == null || (vars.item.state == "needs-info" && outputs.reporterReplied))); it reads vars.item, outputs.reporterReplied together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Triage/CheckMapping: the simulated data takes mappingIncomplete, not mappingComplete (the route's earlier inputs decide it))
```
the checker found no data that makes this rule of the older chart hold.

```
warn  RULE  NO CASE       Triage/Gather/ReadItem: itemRead: no case makes its rule hold (when outputs.event == "read"); unproved: the witness route's data could not be built (Triage/CheckMapping: the simulated data takes mappingIncomplete, not mappingComplete (the route's earlier inputs decide it))
```
the checker found no data that makes this rule of the older chart hold.

```
warn  RULE  NO CASE       Triage/Gather/MoveToTriage: moved: no case makes its rule hold (when outputs.event == "moved" && params.labels["needs-triage"] in outputs.labelsAfter && !(params.labels["needs-info"] in out); it reads params.labels, outputs.labelsAfter together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Triage/CheckMapping: the simulated data takes mappingIncomplete, not mappingComplete (the route's earlier inputs decide it))
```
the checker found no data that makes this rule of the older chart hold.

```
warn  RULE  NO CASE       Triage/Gather/CheckCodebase: gathered: no case makes its rule hold (when outputs.event == "checked" && size(outputs.searched) > 0); unproved: the witness route's data could not be built (Triage/CheckMapping: the simulated data takes mappingIncomplete, not mappingComplete (the route's earlier inputs decide it))
```
the checker found no data that makes this rule of the older chart hold.

```
warn  RULE  NO CASE       Triage/Apply/SetRoles: applied: no case makes its rule hold (when outputs.event == "applied" && has(outputs.labelsNow) && has(outputs.closed) && params.labels[vars.decision.category] in ); it reads outputs.labelsNow, outputs.closed, params.labels, vars.decision together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Triage/CheckMapping: the simulated data takes mappingIncomplete, not mappingComplete (the route's earlier inputs decide it))
```
the checker found no data that makes this rule of the older chart hold.

```
warn  RULE  UNREACHED     Triage/Gather/ReadItem: rule 1 (triageDue) never holds in 67 cases
```
the rule never held in any generated case of the older chart.

```
warn  RULE  UNREACHED     Triage/Gather/ReadItem: rule 2 (itemRead) never holds in 67 cases
```
the rule never held in any generated case of the older chart.

```
warn  RULE  UNREACHED     Triage/Gather/MoveToTriage: rule 1 (moved) never holds in 18 cases
```
the rule never held in any generated case of the older chart.

```
warn  RULE  UNREACHED     Triage/Gather/CheckCodebase: rule 1 (gathered) never holds in 51 cases
```
the rule never held in any generated case of the older chart.

```
warn  RULE  UNREACHED     Triage/Apply/SetRoles: rule 1 (applied) never holds in 2022 cases
```
the rule never held in any generated case of the older chart.

```
warn  RULE  AGENT EVENT   Triage/Gather/ReadItem: its `event` enum lists "triageDue", "itemRead", which no rule its transitions need accepts as a claim: the agent may return it and be sent back (the enum is the table's events; claims: read)
```
the older chart's event list offered words its rules did not accept.

```
warn  RULE  AGENT EVENT   Triage/Gather/ReadItem: the chart's own `event` enum (read) is replaced by the table's events (triageDue, itemRead)
```
the older chart's own event list was overridden by the rule table's events.

```
warn  RULE  AGENT EVENT   Triage/Gather/CheckCodebase: its `event` enum lists "gathered", which no rule its transitions need accepts as a claim: the agent may return it and be sent back (the enum is the table's events; claims: checked)
```
the older chart's event list offered words its rules did not accept.

```
warn  RULE  AGENT EVENT   Triage/Gather/CheckCodebase: the chart's own `event` enum (checked) is replaced by the table's events (gathered)
```
the older chart's own event list was overridden by the rule table's events.

```
warn  RULE  AGENT EVENT   Triage/Settle/Grill: its `event` enum lists "roundAsked", which no rule its transitions need accepts as a claim: the agent may return it and be sent back (the enum is the table's events; claims: asks, shaped)
```
the older chart's event list offered words its rules did not accept.

```
warn  RULE  AGENT EVENT   Triage/Settle/Grill: the chart's own `event` enum (asks, shaped) is replaced by the table's events (roundAsked, shaped)
```
the older chart's own event list was overridden by the rule table's events.

```
warn  RULE  AGENT EVENT   Triage/Settle/Conclude: its `event` enum lists "pictureChanged", which no rule its transitions need accepts as a claim: the agent may return it and be sent back (the enum is the table's events; claims: settled, changed)
```
the older chart's event list offered words its rules did not accept.

```
warn  RULE  AGENT EVENT   Triage/Settle/Conclude: the chart's own `event` enum (settled, changed) is replaced by the table's events (settled, pictureChanged)
```
the older chart's own event list was overridden by the rule table's events.

```
warn  RULE  AGENT EVENT   Triage/Apply/Post: its `event` enum lists "failed", which no rule its transitions need accepts as a claim: the agent may return it and be sent back (the enum is the table's events; claims: posted)
```
the agent may answer `failed`, which no rule accepts as a claim; it would be sent back.

```
warn  RULE  AGENT EVENT   Triage/Apply/SetRoles: its `event` enum lists "failed", which no rule its transitions need accepts as a claim: the agent may return it and be sent back (the enum is the table's events; claims: applied)
```
the agent may answer `failed`, which no rule accepts as a claim; it would be sent back.

```
warn  REACH UNREACHABLE   Triage/Gather/MoveToTriage: reached only through an event no input produces (ReadItem:triageDue, ReadItem:itemRead, CheckCodebase:gathered, Grill:roundAsked, Conclude:pictureChanged)
```
the state sat behind the events the older rules could not produce.

```
warn  REACH UNREACHABLE   Triage/Gather/CheckCodebase: reached only through an event no input produces (ReadItem:triageDue, ReadItem:itemRead, CheckCodebase:gathered, Grill:roundAsked, Conclude:pictureChanged)
```
the state sat behind the events the older rules could not produce.

```
warn  REACH UNREACHABLE   Triage/Settle: reached only through an event no input produces (ReadItem:triageDue, ReadItem:itemRead, CheckCodebase:gathered, Grill:roundAsked, Conclude:pictureChanged)
```
the state sat behind the events the older rules could not produce.

```
warn  REACH UNREACHABLE   Triage/Settle/Recommend: reached only through an event no input produces (ReadItem:triageDue, ReadItem:itemRead, CheckCodebase:gathered, Grill:roundAsked, Conclude:pictureChanged)
```
the state sat behind the events the older rules could not produce.

```
warn  REACH UNREACHABLE   Triage/Settle/Direct: reached only through an event no input produces (ReadItem:triageDue, ReadItem:itemRead, CheckCodebase:gathered, Grill:roundAsked, Conclude:pictureChanged)
```
the state sat behind the events the older rules could not produce.

```
warn  REACH UNREACHABLE   Triage/Settle/Proceed: reached only through an event no input produces (ReadItem:triageDue, ReadItem:itemRead, CheckCodebase:gathered, Grill:roundAsked, Conclude:pictureChanged)
```
the state sat behind the events the older rules could not produce.

```
warn  REACH UNREACHABLE   Triage/Settle/Verify: reached only through an event no input produces (ReadItem:triageDue, ReadItem:itemRead, CheckCodebase:gathered, Grill:roundAsked, Conclude:pictureChanged)
```
the state sat behind the events the older rules could not produce.

```
warn  REACH UNREACHABLE   Triage/Settle/Grill: reached only through an event no input produces (ReadItem:triageDue, ReadItem:itemRead, CheckCodebase:gathered, Grill:roundAsked, Conclude:pictureChanged)
```
the state sat behind the events the older rules could not produce.

```
warn  REACH UNREACHABLE   Triage/Settle/Conclude: reached only through an event no input produces (ReadItem:triageDue, ReadItem:itemRead, CheckCodebase:gathered, Grill:roundAsked, Conclude:pictureChanged)
```
the state sat behind the events the older rules could not produce.

```
warn  REACH UNREACHABLE   Triage/Settle/AnswerRound: reached only through an event no input produces (ReadItem:triageDue, ReadItem:itemRead, CheckCodebase:gathered, Grill:roundAsked, Conclude:pictureChanged)
```
the state sat behind the events the older rules could not produce.

```
warn  REACH UNREACHABLE   Triage/Apply: reached only through an event no input produces (ReadItem:triageDue, ReadItem:itemRead, CheckCodebase:gathered, Grill:roundAsked, Conclude:pictureChanged)
```
the state sat behind the events the older rules could not produce.

```
warn  REACH UNREACHABLE   Triage/Apply/Plan: reached only through an event no input produces (ReadItem:triageDue, ReadItem:itemRead, CheckCodebase:gathered, Grill:roundAsked, Conclude:pictureChanged)
```
the state sat behind the events the older rules could not produce.

```
warn  REACH UNREACHABLE   Triage/Apply/DraftBrief: reached only through an event no input produces (ReadItem:triageDue, ReadItem:itemRead, CheckCodebase:gathered, Grill:roundAsked, Conclude:pictureChanged)
```
the state sat behind the events the older rules could not produce.

```
warn  REACH UNREACHABLE   Triage/Apply/ComposeNotes: reached only through an event no input produces (ReadItem:triageDue, ReadItem:itemRead, CheckCodebase:gathered, Grill:roundAsked, Conclude:pictureChanged)
```
the state sat behind the events the older rules could not produce.

```
warn  REACH UNREACHABLE   Triage/Apply/RecordRejection: reached only through an event no input produces (ReadItem:triageDue, ReadItem:itemRead, CheckCodebase:gathered, Grill:roundAsked, Conclude:pictureChanged)
```
the state sat behind the events the older rules could not produce.

```
warn  REACH UNREACHABLE   Triage/Apply/DraftClosing: reached only through an event no input produces (ReadItem:triageDue, ReadItem:itemRead, CheckCodebase:gathered, Grill:roundAsked, Conclude:pictureChanged)
```
the state sat behind the events the older rules could not produce.

```
warn  REACH UNREACHABLE   Triage/Apply/SetRoles: reached only through an event no input produces (ReadItem:triageDue, ReadItem:itemRead, CheckCodebase:gathered, Grill:roundAsked, Conclude:pictureChanged)
```
the state sat behind the events the older rules could not produce.

```
warn  REACH UNREACHABLE   Triage/Apply/Post: reached only through an event no input produces (ReadItem:triageDue, ReadItem:itemRead, CheckCodebase:gathered, Grill:roundAsked, Conclude:pictureChanged)
```
the state sat behind the events the older rules could not produce.

```
warn  REACH UNREACHABLE   Triage/Apply/Route: reached only through an event no input produces (ReadItem:triageDue, ReadItem:itemRead, CheckCodebase:gathered, Grill:roundAsked, Conclude:pictureChanged)
```
the state sat behind the events the older rules could not produce.

### Extra check I ran on a scratch copy (not the exported library)

On a temporary copy I removed `scripted/`, `lib/` and the five old prompts, then ran `check.sh --static --paths`. The five removed prompts are byte-identical to their renamed successors (`DraftBrief` = `DraftApplyBrief`, and likewise for the other four).

```
static: ok, 4 warning(s) (1 processes, 39/39 states reached, 13 ends witnessed; 33 table leaves, 25049 cases; 79 reads checked)
  warnings: 2 RULE AGENT EVENT, 2 DATA READ BEFORE WRITE
warn  RULE  AGENT EVENT   Triage/Apply/PostApplyComment: its `event` enum lists "failed", which no rule its transitions need accepts as a claim: the agent may return it and be sent back (the enum is the table's events; claims: posted)
warn  RULE  AGENT EVENT   Triage/Apply/SetApplyRoles: its `event` enum lists "failed", which no rule its transitions need accepts as a claim: the agent may return it and be sent back (the enum is the table's events; claims: applied)
warn  DATA  READ BEFORE WRITE Triage/Grill verification: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckMapping:mappingComplete ReadRequest:numberNamed LookUpItem:itemFound RouteMove:itemChosen ReadItem:itemRead CheckCodebase:gathered Recommend:recommended Direct:directed Proceed:grillingDue)
warn  DATA  READ BEFORE WRITE Triage/Conclude verification: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckMapping:mappingComplete ReadRequest:numberNamed LookUpItem:itemFound RouteMove:itemChosen ReadItem:itemRead CheckCodebase:gathered Recommend:recommended Direct:directed Proceed:findingsReady)
paths: 6 generated for Triage (0 pass, 6 fail), 63 not generated; ends 4/11, decision branches 13/58; rows written to 1 stand-in file(s)
  FAIL paths/gen-unconfigured.json  end unconfigured (unconfigured, 2 steps, 1 answers): FAIL       gen-unconfigured (expected unconfigured, got failed)
  FAIL paths/gen-conflictUnresolved-1.json  end conflictUnresolved (conflictUnresolved, 4 steps, 1 answers): FAIL       gen-conflictUnresolved-1 (expected conflictUnresolved, got failed)
  FAIL paths/gen-listed.json  end listed (listed, 7 steps, 2 answers): FAIL       gen-listed (expected listed, got failed)
  FAIL paths/gen-conflictUnresolved-2.json  loop PickItem:itemPicked LookUpItem:itemMissing BuildListing:listingBuilt (conflictUnresolved, 7 steps, 2 answers): FAIL       gen-conflictUnresolved-2 (expected conflictUnresolved, got failed)
  FAIL paths/gen-conflictUnresolved-3.json  loop ResolveConflict:reask (conflictUnresolved, 5 steps, 2 answers): FAIL       gen-conflictUnresolved-3 (expected conflictUnresolved, got failed)
  FAIL paths/gen-overrideDropped.json  branch ResolveConflict:conflictResolved (overrideDropped, 8 steps, 2 answers): FAIL       gen-overrideDropped (expected overrideDropped, got failed)
```

- The static check passes: all 39 states reached.
- Its 4 warnings: `PostApplyComment` and `SetApplyRoles` offer `failed` as an answer that no rule accepts as a claim, so a tracker refusal would be sent back. `Grill` and `Conclude` read `verification` on a route where the checker cannot see that it was written.
- **All 6 generated paths failed** (expected their end, got `failed`). In `gen-unconfigured` the run failed at `TellSetup` after the scripted decline. I did not find the cause, so deleting the leftover files is not enough to call the library working.
- The other 63 paths and loops were "not generated", which is the generator's report.

`out/paths/gen-unconfigured.json` in the library is left from an earlier run.

## Hierarchy

| part | depth | sub-parts | states in the merged chart |
|---|---|---|---|
| `Choose` | 1 | none | `CheckMapping`, `TellSetup`, `ReadRequest`, `BuildListing`, `PickItem`, `LookUpItem`, `ResolveConflict`, `RouteMove` |
| `Gather` | 1 | none | `ReadItem`, `MoveToTriage`, `CheckCodebase` |
| `Settle` | 1 | none | `Recommend`, `Direct`, `Proceed`, `Verify`, `Grill`, `AnswerRound`, `Conclude` |
| `Apply` | 1 | none | `PickApplyComment`, `RecordApplyRejection`, `DraftApplyBrief`, `ComposeApplyNotes`, `DraftApplyClosing`, `PostApplyComment`, `SetApplyRoles`, `NameApplyExit` |
| `Override` | 1 | none | `CheckTarget`, `AskBrief`, `AskWhy`, `Draft`, `Confirm`, `Act`, `Route` |

Depth reached: 1 (`f1.json` levels), over 4 rounds with 2 verify rounds. Composites flattened because they hid no data: none (`merge.json` flattened). Unrefined or missing parts: none.

## Restarts

- Level 0, asked by `Choose` (round 1): add the exit `conflictUnresolved`. Why: the conflict question can be declined and no exit covered that. Outcome: sent to Revise.
- Level 0, asked by `Settle` (round 1): add the exit `directionWithheld`. Why: the source says to wait for direction and names no way out. Outcome: sent to Revise.
- Level 0, root revision (round 2): both accepted; the contracts of `Choose` and `Settle` changed and both were refined again. Why: a declined question must not lead to an item being handed on or applied. Outcome: done.

## Ambiguities

- **q1** If verification fails, or verifying or grilling changes the picture, who decides the outcome? Answer used: Return to the maintainer with the findings and an updated recommendation, and wait. If the findings bear out the direction already given, apply it without asking again. (Asking again when the picture changed is practice, not text.)
- **q2** What happens to a needs-info item when the reporter never replies? Answer used: The item stays in needs-info until the reporter replies or the maintainer overrides. No timer, reminder or automatic close.
- **q3** If the label mapping has not been provided, does triage stop or carry on with the canonical role names? Answer used: Stop until the setup has been run. Assumption: the run ends there, because labels can be neither queried nor applied reliably; the maintainer invokes `/triage` again.

Assumptions recorded by parts: none found (`residue.json` is empty, and there are no notes in the logs). The one interim assumption, in `Settle` (ask a declined direction form again), was replaced by the revision above.

## Departures

Recorded residue: none (`residue.json`: `"states": []`).

Noticed while mapping, and not recorded as residue: "The maintainer can override at any time" is only partly carried. A direct move is read from the initial request, and forms can be declined, but no state accepts an override in the middle of a run.

## Sequence

As generated in `out/logs/sequence.md`:

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor Person
  Note over Triage: Choose
  Triage->>Triage_agent: ReadRequest (request)
  Triage_agent-->>Triage: ReadRequest_rounds, askedMove, askedNumber, askedView, askedWhy, moveReason, moveTo, notice, number, view
  Triage->>Person: TellSetup: asks tellSetup
  Person-->>Triage: answers tellSetup
  Triage->>Triage_agent: LookUpItem (labels, number, tracker)
  Triage_agent-->>Triage: LookUpItem_rounds, found, item, notice
  Triage->>Triage_agent: BuildListing (labels, tracker, view)
  Triage_agent-->>Triage: BuildListing_rounds, inState, listing, needsInfo, needsTriage, unlabeled
  Triage->>Person: ResolveConflict: asks resolveConflict
  Person-->>Triage: answers resolveConflict
  Triage->>Person: PickItem: asks pickItem
  Person-->>Triage: answers pickItem
  Note over Triage: again: LookUpItem —itemMissing→ BuildListing
  Note over Triage: again: ResolveConflict —conflictResolved→ RouteMove
  Note over Triage: again: PickItem —itemPicked→ LookUpItem
  Note over Triage: Gather
  Triage->>Triage_agent: ReadItem (item, labels, tracker)
  Triage_agent-->>Triage: established, gatheredState, openQuestions, reporterReplied, summary
  Triage->>Triage_agent: MoveToTriage (item, labels, tracker)
  Triage_agent-->>Triage: MoveToTriage_rounds, gatheredState, stateRolesAfter
  Triage->>Triage_agent: CheckCodebase (established, gatheredState, item, openQuestions, repository, summary)
  Triage_agent-->>Triage: CheckCodebase_rounds, codebase, context, existingImplementation, priorRejection, searched
  Note over Triage: again: MoveToTriage —moved→ CheckCodebase
  Note over Triage: Override
  Triage->>Person: AskBrief: asks askBrief
  Person-->>Triage: answers askBrief
  Triage->>Person: AskWhy: asks askWhy
  Person-->>Triage: answers askWhy
  Triage->>Triage_agent: Draft (guides, item, labels, override, repository, tracker, why, writeBrief)
  Triage_agent-->>Triage: Draft_rounds, draft
  Triage->>Person: Confirm: asks confirm
  Person-->>Triage: answers confirm
  Triage->>Triage_agent: Act (draft, item, labels, override, repository, tracker)
  Triage_agent-->>Triage: Act_rounds, overrideRecord
  Note over Triage: again: AskBrief —briefWanted→ Draft
  Note over Triage: again: AskBrief —briefSkipped→ Draft
  Note over Triage: again: AskWhy —reasonGiven→ Draft
  Note over Triage: again: Confirm —changesAsked→ Draft
  Note over Triage: Settle
  Triage->>Triage_agent: Recommend (context, item)
  Triage_agent-->>Triage: Recommend_rounds, recommendation
  Triage->>Person: Direct: asks direct
  Person-->>Triage: answers direct
  Triage->>Triage_agent: Verify (context, item, repository)
  Triage_agent-->>Triage: Verify_rounds, newFindings, verification
  Triage->>Triage_agent: Grill (answers, context, direction, established, item, questions, repository, verification)
  Triage_agent-->>Triage: Grill_rounds, established, newFindings, questions
  Triage->>Triage_agent: Conclude (answers, context, direction, established, item, newFindings, questions, recommendation, verification)
  Triage_agent-->>Triage: Conclude_rounds, decision, recommendation
  Triage->>Person: AnswerRound: asks answerRound
  Person-->>Triage: answers answerRound
  Note over Triage: again: Verify —verified→ Proceed
  Note over Triage: again: Grill —shaped→ Conclude
  Note over Triage: again: Conclude —pictureChanged→ Direct
  Note over Triage: again: AnswerRound —answered→ Grill
  Note over Triage: again: AnswerRound —stopped→ Conclude
  Note over Triage: Apply
  Triage->>Triage_agent: DraftApplyBrief (comment.md, context, decision, guides, item, repository, tracker)
  Triage_agent-->>Triage: comment.md, DraftApplyBrief_rounds, whyHuman
  Triage->>Triage_agent: RecordApplyRejection (context, decision, guides, item, repository)
  Triage_agent-->>Triage: RecordApplyRejection_rounds, outOfScopeFile, rejectionEntry, rejectionPath
  Triage->>Triage_agent: DraftApplyClosing (comment.md, context, decision, item, outOfScopeFile, tracker)
  Triage_agent-->>Triage: comment.md, DraftApplyClosing_rounds, pointer
  Triage->>Triage_agent: SetApplyRoles (commentRef, decision, item, labels, outOfScopeFile, postedComment, tracker)
  Triage_agent-->>Triage: SetApplyRoles_rounds, closed, labelsNow, record
  Triage->>Triage_agent: PostApplyComment (comment.md, item, tracker)
  Triage_agent-->>Triage: PostApplyComment_rounds, commentRef, postedComment, ref
  Note over Triage: again: PickApplyComment —progressDue→ ComposeApplyNotes
  Note over Triage: again: ComposeApplyNotes —composed→ PostApplyComment
  Note over Triage: again: RecordApplyRejection —recorded→ DraftApplyClosing
  Note over Triage: again: DraftApplyClosing —drafted→ PostApplyComment
  Note over Triage: again: PostApplyComment —posted→ SetApplyRoles
```
