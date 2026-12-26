# RESULT

The static check found **no error** (`verified`: true). It printed 42 warnings, and only 2 paths could be generated and run: ends 1/9, decision branches 3/49. Almost every route is proved statically only, and no agent has run.

`MAPPING.md` maps the source to the states. This file is `RESULT.md`.

## Verification

`logs/check/summary.txt`, whole, as it stands:

````text
MAPPING.md: ok
static: ok, 42 warning(s) (1 processes, 31/31 states reached, 12 ends witnessed; 30 table leaves, 23460 cases (+1 events produced only with route data); 99 reads checked)
  time: validate 65 ms, reach 5 ms, triggers 1106 ms, dataflow 53 ms, paths 5953 ms; total 7277 ms (engine load 94 ms)
  warnings: 9 RULE SET FAILS, 1 RULE GAP, 6 RULE DECLINE, 2 RULE AGENT EVENT, 24 DATA READ BEFORE WRITE
warn  RULE  SET FAILS     Triage/ResolveItem: notFound: its when holds but its set or reason fails in 103 cases, e.g. event="notFound"; request.item=absent; item={}; item.stateRoles=absent; request.action=absent; item.requestedRole=absent; request.role=absent; item.reporterReplied=absent: No such key: item

>    1 | "No issue or PR was found for " + vars.request.item + "; nothing was changed."
             
warn  RULE  GAP           Triage/SettleConflict: 24 of 135 cases match no rule with every form answered and no re-ask, e.g. settleConflict answered {"role":"needs-triage"}; request.action=absent; item.ref=absent
warn  RULE  DECLINE       Triage/SettleConflict: 41 cases decline a form no rule takes (the engine asks it again), e.g. settleConflict declined; request.action=absent; item.ref=absent
warn  RULE  SET FAILS     Triage/SettleConflict: declined: its when holds but its set or reason fails in 41 cases, e.g. settleConflict declined; request.action=absent; item.ref=absent: No such key: ref

>    1 | "The maintainer stopped at the conflicting state roles of " + vars.item.ref + "; nothing was 
warn  RULE  DECLINE       Triage/Direct: 601 cases decline a form no rule takes (the engine asks it again), e.g. direct declined; item.ref=absent
warn  RULE  SET FAILS     Triage/Direct: declined: its when holds but its set or reason fails in 601 cases, e.g. direct declined; item.ref=absent: No such key: ref

>    1 | "The maintainer stopped at the direction on the recommendation for " + vars.item.ref + "; no 
warn  RULE  DECLINE       Triage/AnswerRound: 46 cases decline a form no rule takes (the engine asks it again), e.g. answerRound declined; item.ref=absent; filesToCommit=[]
warn  RULE  SET FAILS     Triage/AnswerRound: declined: its when holds but its set or reason fails in 46 cases, e.g. answerRound declined; item.ref=absent; filesToCommit=[]: No such key: ref

>    1 | "The maintainer stopped during the grilling of " + vars.item.ref + "; no outcome was applied.
warn  RULE  DECLINE       Triage/ChooseOutcome: 139 cases decline a form no rule takes (the engine asks it again), e.g. chooseOutcome declined; item.ref=absent; filesToCommit=[]
warn  RULE  SET FAILS     Triage/ChooseOutcome: declined: its when holds but its set or reason fails in 139 cases, e.g. chooseOutcome declined; item.ref=absent; filesToCommit=[]: No such key: ref

>    1 | "The maintainer stopped at the choice of outcome for " + vars.item.ref + "; no outcome was ap
warn  RULE  DECLINE       Triage/ConfirmTransition: 17 cases decline a form no rule takes (the engine asks it again), e.g. confirmTransition declined; item.ref=absent; filesToCommit=[]
warn  RULE  SET FAILS     Triage/ConfirmTransition: declined: its when holds but its set or reason fails in 17 cases, e.g. confirmTransition declined; item.ref=absent; filesToCommit=[]: No such key: ref

>    1 | "The maintainer stopped at the unusual transition of " + vars.item.ref + "; no outcome was ap
warn  RULE  SET FAILS     Triage/PrepareOverride: prepared: its when holds but its set or reason fails in 5 cases, e.g. event="prepared"; item.categoryRoles=[]; overridePlan.category=absent; item.requestedRole=absent; currentRole="": No such key: requestedRole

>    1 | !(vars.item.requestedRole == vars.currentRole || vars.item.requestedRole in constan
warn  RULE  DECLINE       Triage/ConfirmOverride: 262 cases decline a form no rule takes (the engine asks it again), e.g. confirmOverride declined; item.requestedRole=absent; item.ref=absent
warn  RULE  SET FAILS     Triage/ConfirmOverride: confirmed: its when holds but its set or reason fails in 5 cases, e.g. confirmOverride answered {"decision":"confirm","brief":"yes","category":"bug","reason":"alreadyImplemented"}; item.requestedRole=absent; item.ref=absent: No such key: requestedRole

>    1 | {"category": forms.confirmOverride.value.category, "role": vars.item.requestedRole,
warn  RULE  SET FAILS     Triage/ConfirmOverride: declined: its when holds but its set or reason fails in 402 cases, e.g. confirmOverride declined; item.requestedRole=absent; item.ref=absent: No such key: ref

>    1 | "The maintainer stopped at the confirmation of the override for " + vars.item.ref + "; no out
warn  RULE  AGENT EVENT   Triage/ResolveItem: its `event` enum lists "conflictFound", "overrideAsked", "roleDue", which no rule its transitions need accepts as a claim: the agent may return it and be sent back (the enum is the table's events; claims: resolved, notFound)
warn  RULE  AGENT EVENT   Triage/ResolveItem: the chart's own `event` enum (resolved, notFound) is replaced by the table's events (notFound, conflictFound, overrideAsked, roleDue, resolved)
warn  DATA  READ BEFORE WRITE Triage/PickItem listing: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: ReadSetup:setupRead ReadRequest:attentionAsked ListAttention:attentionListed)
warn  DATA  READ BEFORE WRITE Triage/ResolveItem request: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: ReadSetup:setupRead ReadRequest:itemAsked)
warn  DATA  READ BEFORE WRITE Triage/SettleConflict item: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: ReadSetup:setupRead ReadRequest:itemAsked ResolveItem:conflictFound)
warn  DATA  READ BEFORE WRITE Triage/SettleConflict request: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: ReadSetup:setupRead ReadRequest:itemAsked ResolveItem:conflictFound)
warn  DATA  READ BEFORE WRITE Triage/OpenEvaluation item: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: ReadSetup:setupRead ReadRequest:itemAsked ResolveItem:roleDue)
warn  DATA  READ BEFORE WRITE Triage/GatherContext item: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: ReadSetup:setupRead ReadRequest:itemAsked ResolveItem:resolved)
warn  DATA  READ BEFORE WRITE Triage/Recommend item: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: ReadSetup:setupRead ReadRequest:itemAsked ResolveItem:resolved GatherContext:gathered)
warn  DATA  READ BEFORE WRITE Triage/Direct item: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: ReadSetup:setupRead ReadRequest:itemAsked ResolveItem:resolved GatherContext:gathered Recommend:recommended)
warn  DATA  READ BEFORE WRITE Triage/Direct recommendation: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: ReadSetup:setupRead ReadRequest:itemAsked ResolveItem:resolved GatherContext:gathered Recommend:recommended)
warn  DATA  READ BEFORE WRITE Triage/Verify item: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: ReadSetup:setupRead ReadRequest:itemAsked ResolveItem:resolved GatherContext:gathered Recommend:recommended Direct:continued)
warn  DATA  READ BEFORE WRITE Triage/AskRound item: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: ReadSetup:setupRead ReadRequest:itemAsked ResolveItem:resolved GatherContext:gathered Recommend:recommended Direct:continued Verify:verified NeedsGrilling:grillingDue)
warn  DATA  READ BEFORE WRITE Triage/AnswerRound item: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: ReadSetup:setupRead ReadRequest:itemAsked ResolveItem:resolved GatherContext:gathered Recommend:recommended Direct:continued Verify:verified NeedsGrilling:grillingDue AskRound:roundAsked)
warn  DATA  READ BEFORE WRITE Triage/ChooseOutcome item: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: ReadSetup:setupRead ReadRequest:itemAsked ResolveItem:resolved GatherContext:gathered Recommend:recommended Direct:continued Verify:verified NeedsGrilling:grillingNotDue)
warn  DATA  READ BEFORE WRITE Triage/ChooseOutcome recommendation: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: ReadSetup:setupRead ReadRequest:itemAsked ResolveItem:resolved GatherContext:gathered Recommend:recommended Direct:continued Verify:verified NeedsGrilling:grillingNotDue)
warn  DATA  READ BEFORE WRITE Triage/ConfirmTransition item: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: ReadSetup:setupRead ReadRequest:itemAsked ResolveItem:resolved GatherContext:gathered Recommend:recommended Direct:outcomeGiven CheckTransition:unusual)
warn  DATA  READ BEFORE WRITE Triage/PrepareOverride item: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: ReadSetup:setupRead ReadRequest:itemAsked ResolveItem:overrideAsked)
warn  DATA  READ BEFORE WRITE Triage/ApplyRoleOnly item: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: ReadSetup:setupRead ReadRequest:itemAsked ResolveItem:overrideAsked PrepareOverride:prepared ConfirmOverride:roleOnlyConfirmed)
warn  DATA  READ BEFORE WRITE Triage/PostAgentBrief item: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: ReadSetup:setupRead ReadRequest:itemAsked ResolveItem:overrideAsked PrepareOverride:prepared ConfirmOverride:confirmed RouteOutcome:agentBriefDue)
warn  DATA  READ BEFORE WRITE Triage/PostHumanBrief item: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: ReadSetup:setupRead ReadRequest:itemAsked ResolveItem:overrideAsked PrepareOverride:prepared ConfirmOverride:confirmed RouteOutcome:humanBriefDue)
warn  DATA  READ BEFORE WRITE Triage/PostTriageNotes item: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: ReadSetup:setupRead ReadRequest:itemAsked ResolveItem:overrideAsked PrepareOverride:prepared ConfirmOverride:confirmed RouteOutcome:notesDue)
warn  DATA  READ BEFORE WRITE Triage/CloseImplemented item: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: ReadSetup:setupRead ReadRequest:itemAsked ResolveItem:overrideAsked PrepareOverride:prepared ConfirmOverride:confirmed RouteOutcome:implementedCloseDue)
warn  DATA  READ BEFORE WRITE Triage/CloseRejectedBug item: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: ReadSetup:setupRead ReadRequest:itemAsked ResolveItem:overrideAsked PrepareOverride:prepared ConfirmOverride:confirmed RouteOutcome:bugCloseDue)
warn  DATA  READ BEFORE WRITE Triage/CloseRejectedEnhancement item: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: ReadSetup:setupRead ReadRequest:itemAsked ResolveItem:overrideAsked PrepareOverride:prepared ConfirmOverride:confirmed RouteOutcome:enhancementCloseDue)
warn  DATA  READ BEFORE WRITE Triage/ApplyNeedsTriage item: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: ReadSetup:setupRead ReadRequest:itemAsked ResolveItem:overrideAsked PrepareOverride:prepared ConfirmOverride:confirmed RouteOutcome:evaluationDue)
paths: 2 generated for Triage (2 pass, 0 fail), 63 not generated; ends 1/9, decision branches 3/49; rows merged into 1 standins.json
  PASS paths/gen-setupNeeded.json  end setupNeeded (setupNeeded, 1 steps, 0 answers)
  PASS paths/gen-checkFailed.json  branch ReadRequest:attentionAsked (checkFailed, 5 steps, 0 answers)
  not generated end listed (Triage/ListAttention: no schema-minimal output of its agent takes attentionListed)
  not generated end notFound (Triage/ListAttention: no schema-minimal output of its agent takes attentionListed)
  not generated end declined (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated end readyForAgent (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated end readyForHuman (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated end needsInfo (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated end wontfix (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated end needsTriage (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated loop ConfirmTransition:refused ChooseOutcome:chosen CheckTransition:unusual (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated loop AnswerRound:answered AskRound:roundAsked (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated loop ChooseAction:reask (Triage/ReadRequest: no schema-minimal output of its agent takes requestUnclear)
  not generated loop PickItem:reask (Triage/ListAttention: no schema-minimal output of its agent takes attentionListed)
  not generated loop ConfirmOverride:reask (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated loop Direct:reask (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated loop ConfirmTransition:reask (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated loop ChooseOutcome:reask (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated loop AnswerRound:reask (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch ReadRequest:readyListAsked (Triage/ReadRequest: no schema-minimal output of its agent takes readyListAsked)
  not generated branch ReadRequest:itemAsked (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch ReadRequest:requestUnclear (Triage/ReadRequest: no schema-minimal output of its agent takes requestUnclear)
  not generated branch ChooseAction:attentionChosen (Triage/ReadRequest: no schema-minimal output of its agent takes requestUnclear)
  not generated branch ChooseAction:readyListChosen (Triage/ReadRequest: no schema-minimal output of its agent takes requestUnclear)
  not generated branch ChooseAction:itemChosen (Triage/ReadRequest: no schema-minimal output of its agent takes requestUnclear)
  not generated branch ChooseAction:declined (Triage/ReadRequest: no schema-minimal output of its agent takes requestUnclear)
  not generated branch ListAttention:attentionListed (Triage/ListAttention: no schema-minimal output of its agent takes attentionListed)
  not generated branch ListAttention:listed (Triage/ListAttention: no schema-minimal output of its agent takes listed)
  not generated branch PickItem:itemPicked (Triage/ListAttention: no schema-minimal output of its agent takes attentionListed)
  not generated branch PickItem:listed (Triage/ListAttention: no schema-minimal output of its agent takes attentionListed)
  not generated branch ResolveItem:notFound (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch ResolveItem:conflictFound (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch ResolveItem:overrideAsked (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch ResolveItem:roleDue (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch ResolveItem:resolved (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch SettleConflict:triageSettled (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch SettleConflict:overrideSettled (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch SettleConflict:declined (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch Direct:continued (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch Direct:outcomeGiven (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch Direct:declined (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch NeedsGrilling:grillingDue (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch NeedsGrilling:grillingNotDue (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch AskRound:roundAsked (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch AskRound:shaped (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch AnswerRound:answered (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch AnswerRound:grillingEnded (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch AnswerRound:declined (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch ChooseOutcome:chosen (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch ChooseOutcome:declined (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch CheckTransition:usual (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch CheckTransition:unusual (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch ConfirmTransition:confirmed (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch ConfirmTransition:refused (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch ConfirmTransition:declined (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch ConfirmOverride:roleOnlyConfirmed (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch ConfirmOverride:confirmed (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch ConfirmOverride:declined (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch RouteOutcome:agentBriefDue (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch RouteOutcome:humanBriefDue (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch RouteOutcome:notesDue (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch RouteOutcome:implementedCloseDue (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch RouteOutcome:bugCloseDue (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch RouteOutcome:enhancementCloseDue (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
  not generated branch RouteOutcome:evaluationDue (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked)
````

What this proves:

- Every state (31/31) and every end (12) is reachable from the start, each with a witness.
- Every trigger is deterministic. The check reports no error on the events the transitions need.
- No read is an error. This does **not** show every read is written on the way in: 24 `DATA READ BEFORE WRITE` warnings name reads that only conditional writes precede.
- The two generated paths, `setupNeeded` and `checkFailed` after `attentionAsked`, ran to their ends and passed. No path was written by an agent.

What is unproved or worth a look before a real run:

- 63 paths were not generated (no schema-minimal agent output takes `itemAsked`, `attentionListed`, `requestUnclear`, `listed` or `readyListAsked`). Those ends, branches and loops were never run.
- `RULE SET FAILS` (9): in some enumerated cases a `set` or reason expression reads an absent key, mostly `item.ref` in the `declined` reasons. The check does not show whether a real run can produce those cases.
- `RULE GAP` (`SettleConflict`, 24 of 135 cases) and `RULE DECLINE` (6): some answers or declines match no rule in those cases, and the form is asked again.
- `RULE AGENT EVENT` (2, `ResolveItem`): the agent's `event` enum offers events no rule accepts as a claim, so it may be sent back.

Agents: their outputs are taken as their schemas allow; what a real agent writes is not proved.

## Contested checks

No stage settled these; they are for the owner to judge. All come from stage `Verify`, with the same reason: the path generator could not make this path: its route is proved statically only.

| stage | check | reason |
| --- | --- | --- |
| Verify | not generated end listed (Triage/ListAttention: no schema-minimal output of its agent takes attentionListed) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated end notFound (Triage/ListAttention: no schema-minimal output of its agent takes attentionListed) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated end declined (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated end readyForAgent (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated end readyForHuman (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated end needsInfo (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated end wontfix (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated end needsTriage (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated loop ConfirmTransition:refused ChooseOutcome:chosen CheckTransition:unusual (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated loop AnswerRound:answered AskRound:roundAsked (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated loop ChooseAction:reask (Triage/ReadRequest: no schema-minimal output of its agent takes requestUnclear) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated loop PickItem:reask (Triage/ListAttention: no schema-minimal output of its agent takes attentionListed) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated loop ConfirmOverride:reask (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated loop Direct:reask (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated loop ConfirmTransition:reask (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated loop ChooseOutcome:reask (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated loop AnswerRound:reask (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch ReadRequest:readyListAsked (Triage/ReadRequest: no schema-minimal output of its agent takes readyListAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch ReadRequest:itemAsked (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch ReadRequest:requestUnclear (Triage/ReadRequest: no schema-minimal output of its agent takes requestUnclear) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch ChooseAction:attentionChosen (Triage/ReadRequest: no schema-minimal output of its agent takes requestUnclear) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch ChooseAction:readyListChosen (Triage/ReadRequest: no schema-minimal output of its agent takes requestUnclear) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch ChooseAction:itemChosen (Triage/ReadRequest: no schema-minimal output of its agent takes requestUnclear) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch ChooseAction:declined (Triage/ReadRequest: no schema-minimal output of its agent takes requestUnclear) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch ListAttention:attentionListed (Triage/ListAttention: no schema-minimal output of its agent takes attentionListed) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch ListAttention:listed (Triage/ListAttention: no schema-minimal output of its agent takes listed) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch PickItem:itemPicked (Triage/ListAttention: no schema-minimal output of its agent takes attentionListed) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch PickItem:listed (Triage/ListAttention: no schema-minimal output of its agent takes attentionListed) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch ResolveItem:notFound (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch ResolveItem:conflictFound (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch ResolveItem:overrideAsked (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch ResolveItem:roleDue (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch ResolveItem:resolved (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch SettleConflict:triageSettled (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch SettleConflict:overrideSettled (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch SettleConflict:declined (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch Direct:continued (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch Direct:outcomeGiven (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch Direct:declined (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch NeedsGrilling:grillingDue (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch NeedsGrilling:grillingNotDue (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch AskRound:roundAsked (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch AskRound:shaped (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch AnswerRound:answered (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch AnswerRound:grillingEnded (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch AnswerRound:declined (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch ChooseOutcome:chosen (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch ChooseOutcome:declined (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch CheckTransition:usual (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch CheckTransition:unusual (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch ConfirmTransition:confirmed (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch ConfirmTransition:refused (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch ConfirmTransition:declined (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch ConfirmOverride:roleOnlyConfirmed (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch ConfirmOverride:confirmed (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch ConfirmOverride:declined (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch RouteOutcome:agentBriefDue (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch RouteOutcome:humanBriefDue (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch RouteOutcome:notesDue (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch RouteOutcome:implementedCloseDue (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch RouteOutcome:bugCloseDue (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch RouteOutcome:enhancementCloseDue (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |
| Verify | not generated branch RouteOutcome:evaluationDue (Triage/ReadRequest: no schema-minimal output of its agent takes itemAsked) | the path generator could not make this path: its route is proved statically only |

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| cast:who-is-grilled | Who answers the grilling questions: the maintainer in the session, or the reporter through the issue tracker? | maintainer. The grilling runs live in the maintainer's session, "a round of questions at a time", with GLOSSARY.md/ADRs updated "inline as decisions land". Questions only the reporter can answer go out through needs-info: "What we still need from you (@reporter)". | fact | expert |
| data:override-category | A quick override names only a state role. If the item has no category role, where does the category come from, given every triaged issue carries exactly one? | The agent infers it and includes it in the confirmation. The text requires "exactly one category role and one state role", and the confirmation lets the maintainer correct it without an extra question. An existing category role is kept. | assume | expert |
| data:override-wontfix-reason | When a quick override moves an item to wontfix without saying why, how is the reason (already implemented or rejected) obtained? | Ask the maintainer for the reason, as part of the confirmation, unless their request already gives it. The comment depends "on *why*", and a rejection is the maintainer's decision, not something the codebase can show. | assume | expert |
| outside:tracker-access | How does the run reach the issue tracker: the command-line tool named by the tracker config, its web API, or not at all (it writes comments and label changes as files for a person to apply)? | The command-line tool named by the tracker config. This is common practice; the text only says "the project issue tracker" and refers to its config. | assume | expert |
| outside:tracker-config-location | Where does the run find the issue-tracker config and the label mapping? | A file whose path is a run parameter, holding or pointing to the label mapping. The text says only that the mapping "should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`", so a missing mapping ends the run with that message. | assume | expert |
| outside:agent-brief-doc | AGENT-BRIEF.md is not among the given files. Where does the run get it? | Read it from a path given as a run parameter. The text links it as a file beside the skill, so its own guidance should be used rather than a copy or a guess. | assume | expert |
| outside:out-of-scope-doc | OUT-OF-SCOPE.md is not among the given files. Where does the run get it? | Read it from a path given as a run parameter. The text links it as a file beside the skill, so its own guidance should be used rather than a copy or a guess. | assume | expert |
| outside:repo-writes-publish | Does the run commit and push what it writes in the repository (.out-of-scope/, GLOSSARY.md, ADRs)? The linked file is not visible on the tracker until it is pushed. | Leave the files uncommitted for the maintainer, and name the path in the comment. The text asks only to write the files, and pushing to a repository without being asked is not good practice. Tell the maintainer at the end which files need committing, so that the link resolves. | assume | expert |
| outside:grilling-skills | What should the run do if the grilling and domain-modeling skills are not installed where it runs? | Use them if installed, otherwise grill from the source's own description. The text calls for both skills, but their purpose (rounds of questions, sharpened domain terms, GLOSSARY.md/ADR updates) is stated well enough to continue without them. | assume | expert |
| states:wait:PostTriageNotes | After the triage notes are posted, does the run end and a later /triage take the item up again, or does the run stay open until the reporter replies? | The run ends; a later run sees the reply and sets needs-triage. The text has a bucket for "`needs-info` with reporter activity since the last triage notes" and a section "Resuming a previous session", so the reply is picked up by a later invocation. | fact | expert |
| states:condition:OpenEvaluation | When the triage of an unlabeled item starts, is the needs-triage role applied in the tracker before the maintainer has given a direction? | Yes, needs-triage is applied when the triage starts: "an unlabeled issue normally goes to `needs-triage` first", and the text describes that role's bucket as "evaluation in progress". | fact | expert |
| states:route:ChooseOutcome | After the verification and any grilling, who settles the outcome to apply? | The maintainer chooses it, with the report in view. Verification and grilling can change the picture after the first direction. The agent offers its updated recommendation, so this can be a one-word confirmation. | assume | expert |
| states:condition:NeedsGrilling | Who judges whether the request needs fleshing out? | The triaging agent, with its verification report. The text writes "if needed" as an instruction to the agent; the maintainer may still ask for grilling, or to skip it, when giving direction. | assume | expert |
| states:condition:Verify | What is verified for an enhancement issue with no attached code, for which the source names no check? | What the request says about today's behavior, against the codebase. The text says to "check that the claim holds up" before any grilling and exempts no kind of item; if the request makes no checkable claim, report that and go on. | assume | expert |
| states:condition:CheckTransition | Which transitions count as unusual? | Every change of role the state transitions paragraph does not list. It is the only definition of the usual path the text gives, and it is checkable. An item set to needs-triage at the start of a full triage is on the usual path. | assume | expert |
| states:decline-after:ConfirmTransition | When the maintainer says no to an unusual transition after choosing the outcome, what happens? | The maintainer chooses another outcome. They are present and refused only that transition, so ending there would waste the evaluation; they may also choose to stop, with nothing applied. | assume | expert |
| states:condition:ConfirmOverride | Does an override wait for the maintainer's yes, or is it enough to say what will be done and then do it? | It waits for the maintainer's yes. The text says "Confirm what you're about to do (role changes, comment, close), then act"; I read "confirm" as getting a yes, since the actions are public. One confirmation is enough. | assume | expert |
| states:scope:ResolveItem | Is an explicitly named PR triaged even when the repo does not treat external PRs as a request surface? | Yes, a named PR is always triaged. The text says "an explicitly named PR is always triaged regardless of author"; it does not expressly cover a repo where PRs are not a request surface, but naming the PR is a clear enough request. | assume | expert |
| states:route:notFound | What happens when the number names no issue or PR? | The run ends and says so. The text is silent; nothing has been changed, and the maintainer can simply invoke it again with the right number. | assume | expert |
| states:route:ChooseAction | What happens when the request fits none of the four examples? | The maintainer is asked which of the four is meant. The four are only "Examples" and the agent is to "Interpret the request and act", so ask only when no reasonable interpretation fits one of them. | assume | expert |
| states:bound:GatherContext | How many times may an agent's step (this one and the others) run in all when its result keeps failing its check, before the work ends as failed? | 3. This is practice, not text: the text sets no limit, and three attempts in all is a common, sensible bound, after which the failure is reported to the maintainer. | fact | expert |
| gap:conflict:I77+I78 | Which rule wins: "Apply the role directly" against "confirm what you're about to do, then act": the confirmation is the more specific, so ConfirmOverride comes before the role is applied.? | The confirmation comes first, then the role is applied. Both are in the same paragraph: "Confirm what you're about to do (role changes, comment, close), then act." "Directly" means without the full triage and grilling, not without confirmation. | fact | expert |
| gap:conflict:I77+I37 | Which rule wins: "Trust them" against "flag transitions that look unusual and ask before proceeding": the flag is shown in ConfirmOverride, which the override passes anyway.? | Both hold: "The maintainer can override at any time; flag transitions that look unusual and ask before proceeding." Show the flag within the override's single confirmation; once the maintainer says yes, apply it without further argument. | fact | expert |
| gap:conflict:I77+I28 | Which rule wins: An override of an item with conflicting state roles: the conflict is asked first, since it comes "before doing anything else".? | The conflict is asked first: "If state roles conflict, flag it and ask the maintainer before doing anything else." Nothing is changed before the answer, and the item ends with one state role only. | fact | expert |
| gap:conflict:I54+I56+I57 | Which rule wins: An already implemented request goes to step 5, yet the recommendation says whether it is already implemented and waits for direction: Recommend and Direct come first, then the verification and the grilling are skipped.? | Recommend and wait for direction come first; if the maintainer agrees it is already implemented, skip verification and grilling and go to the wontfix outcome. The text says "If found, it's an already-implemented `wontfix` (step 5)", but also "Wait for direction". If the maintainer disagrees, the normal triage continues. | assume | expert |
| gap:conflict:I68+I26+I80 | Which rule wins: ready-for-agent comes with a brief, yet an override to it asks whether to write one: the override is the more specific, so it may end readyForAgent without a brief; the full triage always posts one.? | The override rule wins for overrides: "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief", so the maintainer may decline and the item is ready-for-agent without one. The full triage always posts one: "`ready-for-agent`: post an agent brief comment". | fact | expert |

No question is left open. Every `assume` row (18 of them) is an assumption of this result; its reason is in the answer cell.

## Outside resources

| resource | fake |
| --- | --- |
| issue-tracker | a script standing in for the tracker's command-line tool, answering in its output format from a state folder of issues and PRs (labels, comments, authors, dates, diffs) and logging every call |
| issue-tracker-config | a config file in the fixture folder, with variants with and without the PR surface and the label mapping |
| codebase | a plain git repository with a small program and tests, and a branch holding each PR's change |
| out-of-scope-knowledge-base | a .out-of-scope/ folder of markdown files in the fixture repository |
| glossary-and-adrs | GLOSSARY.md and an ADR folder in the fixture repository |
| agent-brief-reference | a short AGENT-BRIEF.md in the fixture folder |
| out-of-scope-reference | a short OUT-OF-SCOPE.md in the fixture folder |
| setup-skill | none needed: the run only mentions it |
| grilling-and-domain-modeling-skills | two short skill files in the fixture folder that the agent reads in place of the installed skills, and a variant without them |

The fakes are descriptions in the model; the export holds no fixture files.

## Ambiguities of the source and the decisions taken

- "Apply the role directly" against "confirm what you're about to do, then act": the confirmation comes first, in ConfirmOverride, then the role is applied; "directly" means without the full triage and grilling.
- "Trust them" against "flag transitions that look unusual and ask before proceeding": both hold; the flag is shown within the override's single confirmation, ConfirmOverride, and a yes applies it.
- An override of an item with conflicting state roles: the conflict is asked first, since it comes "before doing anything else"; nothing is changed before the answer, and the item ends with one state role.
- An already implemented request goes to step 5, yet the recommendation says whether it is already implemented and waits for direction: Recommend and Direct come first; if the maintainer agrees, the verification and the grilling are skipped, else the normal triage continues.
- ready-for-agent comes with a brief, yet an override to it asks whether to write one: the override rule wins for overrides, so it may end readyForAgent without a brief; the full triage always posts one.
- Other ambiguities (unusual transitions, who settles the outcome, what an enhancement's verification checks, a number naming nothing, an unclear request, where the reference documents and tracker config come from) are decided in the Questions table above.

## Sequence

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor role_maintainer as maintainer
  Triage->>Triage_agent: ReadSetup (codebase, trackerConfig)
  Triage_agent-->>Triage: ReadSetup_rounds, filesToCommit, setup, status
  Triage->>Triage_agent: ReadRequest (maintainerRequest)
  Triage_agent-->>Triage: ReadRequest_rounds, request
  Triage->>Triage_agent: ListAttention (issueTracker, setup, trackerConfig)
  Triage_agent-->>Triage: ListAttention_rounds, attentionCount, listing, status
  Triage->>Triage_agent: ListReady (issueTracker, setup, trackerConfig)
  Triage_agent-->>Triage: ListReady_rounds, listing, status
  Triage->>Triage_agent: ResolveItem (issueTracker, request, setup, trackerConfig)
  Triage_agent-->>Triage: ResolveItem_rounds, currentRole, item, status, targetRole
  Triage->>role_maintainer: ChooseAction: asks chooseAction
  role_maintainer-->>Triage: answers chooseAction
  Triage->>role_maintainer: PickItem: asks pickItem
  role_maintainer-->>Triage: answers pickItem
  Triage->>role_maintainer: SettleConflict: asks settleConflict
  role_maintainer-->>Triage: answers settleConflict
  Triage->>Triage_agent: PrepareOverride (codebase, currentRole, issueTracker, item, setup, trackerConfig)
  Triage_agent-->>Triage: PrepareOverride_rounds, overridePlan, unusual
  Triage->>Triage_agent: OpenEvaluation (issueTracker, item, setup, targetRole, trackerConfig)
  Triage_agent-->>Triage: OpenEvaluation_rounds, currentRole, openedStateRoles
  Triage->>Triage_agent: GatherContext (context.md, codebase, currentRole, domainDocs, issueTracker, item, outOfScopeDir, setup, trackerConfig)
  Triage_agent-->>Triage: context.md, GatherContext_rounds, alreadyImplemented
  Triage->>role_maintainer: ConfirmOverride: asks confirmOverride
  role_maintainer-->>Triage: answers confirmOverride
  Triage->>Triage_agent: Recommend (context.md, alreadyImplemented, currentRole, item)
  Triage_agent-->>Triage: Recommend_rounds, recommendation, searchedIn
  Triage->>Triage_agent: ApplyRoleOnly (chosen, filesToCommit, issueTracker, item, setup, trackerConfig)
  Triage_agent-->>Triage: ApplyRoleOnly_rounds, appliedCategoryRoles, appliedStateRoles, currentRole, status
  Triage->>role_maintainer: Direct: asks direct
  role_maintainer-->>Triage: answers direct
  Triage->>Triage_agent: PostAgentBrief (comments/agent-brief.md, agentBriefDoc, chosen, codebase, filesToCommit, grilling, issueTracker, item, roundAnswer, setup, trackerConfig, verification)
  Triage_agent-->>Triage: comments/agent-brief.md, PostAgentBrief_rounds, appliedCategoryRoles, appliedStateRoles, commentUrl, currentRole, status
  Triage->>Triage_agent: PostHumanBrief (comments/human-brief.md, agentBriefDoc, chosen, codebase, filesToCommit, grilling, issueTracker, item, roundAnswer, setup, trackerConfig, verification)
  Triage_agent-->>Triage: comments/human-brief.md, PostHumanBrief_rounds, appliedCategoryRoles, appliedStateRoles, commentUrl, currentRole, status
  Triage->>Triage_agent: PostTriageNotes (comments/triage-notes.md, chosen, filesToCommit, grilling, issueTracker, item, roundAnswer, setup, trackerConfig, verification)
  Triage_agent-->>Triage: comments/triage-notes.md, PostTriageNotes_rounds, appliedCategoryRoles, appliedStateRoles, commentUrl, currentRole, status
  Triage->>Triage_agent: CloseImplemented (comments/wontfix.md, chosen, codebase, filesToCommit, issueTracker, item, setup, trackerConfig)
  Triage_agent-->>Triage: comments/wontfix.md, CloseImplemented_rounds, appliedCategoryRoles, appliedStateRoles, closed, commentUrl, currentRole, implementedAt, status
  Triage->>Triage_agent: CloseRejectedBug (comments/wontfix.md, chosen, filesToCommit, issueTracker, item, setup, trackerConfig, verification)
  Triage_agent-->>Triage: comments/wontfix.md, CloseRejectedBug_rounds, appliedCategoryRoles, appliedStateRoles, closed, commentUrl, currentRole, status
  Triage->>Triage_agent: CloseRejectedEnhancement (comments/wontfix.md, chosen, codebase, filesToCommit, grilling, issueTracker, item, outOfScopeDir, outOfScopeDoc, setup, trackerConfig)
  Triage_agent-->>Triage: comments/wontfix.md, CloseRejectedEnhancement_rounds, appliedCategoryRoles, appliedStateRoles, closed, commentUrl, currentRole, filesToCommit, outOfScopeFile, status
  Triage->>Triage_agent: ApplyNeedsTriage (comments/progress.md, chosen, filesToCommit, grilling, issueTracker, item, roundAnswer, setup, trackerConfig, verification)
  Triage_agent-->>Triage: comments/progress.md, ApplyNeedsTriage_rounds, appliedCategoryRoles, appliedStateRoles, commented, currentRole, status
  Triage->>Triage_agent: Verify (context.md, codebase, issueTracker, item, recommendation, trackerConfig)
  Triage_agent-->>Triage: Verify_rounds, recommendation, verification
  Triage->>role_maintainer: ConfirmTransition: asks confirmTransition
  role_maintainer-->>Triage: answers confirmTransition
  Triage->>Triage_agent: AskRound (context.md, codebase, domainDocs, filesToCommit, grilling, item, recommendation, roundAnswer, verification)
  Triage_agent-->>Triage: AskRound_rounds, changedFiles, filesToCommit, grilling, recommendation
  Triage->>role_maintainer: ChooseOutcome: asks chooseOutcome
  role_maintainer-->>Triage: answers chooseOutcome
  Triage->>role_maintainer: AnswerRound: asks answerRound
  role_maintainer-->>Triage: answers answerRound
  Note over Triage: again: ChooseAction —attentionChosen→ ListAttention
  Note over Triage: again: ChooseAction —readyListChosen→ ListReady
  Note over Triage: again: ChooseAction —itemChosen→ ResolveItem
  Note over Triage: again: PickItem —itemPicked→ ResolveItem
  Note over Triage: again: SettleConflict —triageSettled→ OpenEvaluation
  Note over Triage: again: SettleConflict —overrideSettled→ PrepareOverride
  Note over Triage: again: OpenEvaluation —triageRequested→ GatherContext
  Note over Triage: again: CheckTransition —usual→ RouteOutcome
  Note over Triage: again: ConfirmTransition —confirmed→ RouteOutcome
  Note over Triage: again: ConfirmTransition —refused→ ChooseOutcome
  Note over Triage: again: AskRound —shaped→ ChooseOutcome
  Note over Triage: again: ChooseOutcome —chosen→ CheckTransition
  Note over Triage: again: AnswerRound —answered→ AskRound
  Note over Triage: again: AnswerRound —grillingEnded→ ChooseOutcome
```

## Library

Tables only: 30 table leaves, 63 rules, no code.

- `Triage`: 30 table leaves, 63 rules; `${}` 32, `spawn` 0, `write` 0; agent states by tier: small 9, normal 8, big 2; by effort: low 9, medium 8, high 2.

## Departures

None: the tables express the whole source.

## Files

- `MAPPING.md`
- `RESULT.md`
- `logs/chart-texts.json`
- `logs/check/exit.txt`
- `logs/check/run.txt`
- `logs/check/static.json`
- `logs/check/static.txt`
- `logs/check/summary.txt`
- `logs/coverage.json`
- `logs/layers.txt`
- `logs/mapping.txt`
- `logs/merge.json`
- `logs/residue.json`
- `logs/size.json`
- `logs/validate.txt`
- `processes/Triage/process.fsm.json`
- `processes/Triage/process.json`
- `processes/Triage/prompts/ApplyNeedsTriage.md`
- `processes/Triage/prompts/ApplyRoleOnly.md`
- `processes/Triage/prompts/AskRound.md`
- `processes/Triage/prompts/CloseImplemented.md`
- `processes/Triage/prompts/CloseRejectedBug.md`
- `processes/Triage/prompts/CloseRejectedEnhancement.md`
- `processes/Triage/prompts/GatherContext.md`
- `processes/Triage/prompts/ListAttention.md`
- `processes/Triage/prompts/ListReady.md`
- `processes/Triage/prompts/OpenEvaluation.md`
- `processes/Triage/prompts/PostAgentBrief.md`
- `processes/Triage/prompts/PostHumanBrief.md`
- `processes/Triage/prompts/PostTriageNotes.md`
- `processes/Triage/prompts/PrepareOverride.md`
- `processes/Triage/prompts/ReadRequest.md`
- `processes/Triage/prompts/ReadSetup.md`
- `processes/Triage/prompts/Recommend.md`
- `processes/Triage/prompts/ResolveItem.md`
- `processes/Triage/prompts/Verify.md`
- `processes/cases.json`

## Next step

Run the library with the real agents on a real input: an issue on a test tracker, so that the routes behind `itemAsked` and `attentionAsked` are exercised for the first time.
