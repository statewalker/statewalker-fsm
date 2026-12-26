# RESULT

## Status

- **Not verified** (`verified` is false), although the static check reports `static: ok` with 0 errors. There is no `ERROR` line, no timeout and no stage failure; the inputs of this report do not say why `verified` is false.
- **The `MAPPING.md` lint does not print `MAPPING.md: ok`.** Its one finding is in a chart, not in `MAPPING.md`: the text of `CheckRating.ratingLow` in `processes/NewHireOnboarding/process.fsm.json` reads "at or below", which the lint takes as two facts joined by "or". The report step may not change charts, so it stands (`logs/mapping.txt`). Rewording it, for example to "The check found the rating not above lowRatingThreshold.", clears it: tried on a scratch copy of the work folder, the lint then prints `MAPPING.md: ok`. The exported chart is unchanged.
- **Only the `cancelled` end was run.** 2 paths were generated and passed; 60 were not generated, including the `completed` and `notCompleted` ends and every step after the request check.

## Check summary

`logs/check/summary.txt`, as rewritten with the lint line first:

```text
processes/NewHireOnboarding/process.fsm.json: CheckRating.ratingLow "The check found the rating at or below lowRatingThreshold." joins two facts ("or"): one event per fact, or the fact they share (chart.md, An event is one fact)
static: ok, 27 warning(s) (2 processes, 36/36 states reached, 5 ends witnessed; 28 table leaves, 13934 cases; 71 reads checked)
  time: validate 69 ms, reach 4 ms, triggers 612 ms, dataflow 16 ms, paths 5250 ms; total 6081 ms (engine load 128 ms)
  warnings: 6 RULE DECLINE, 3 RULE GAP, 9 RULE SET FAILS, 4 RULE NO CASE, 4 RULE UNREACHED, 1 DATA READ BEFORE WRITE
warn  RULE  DECLINE       NewHireOnboarding/Request/FillRequest: 202 cases decline a form no rule takes (the engine asks it again), e.g. withdrawFillRequest declined; fillRequest answered {"startDate":"  ","newHireName":"x","role":"  ","team":"","laptopChoice":"","buddy":""}
warn  RULE  GAP           NewHireOnboarding/Request/CheckRequest: 142 of 206 cases match no rule with every form answered and no re-ask, e.g. request.newHireName=absent; request.role=absent; request.team=absent; startDate=""; request.laptopChoice=absent
warn  RULE  SET FAILS     NewHireOnboarding/Request/CheckRequest: incomplete: its when holds but its set or reason fails in 142 cases, e.g. request.newHireName=absent; request.role=absent; request.team=absent; startDate=""; request.laptopChoice=absent: No such key: laptopChoice

>    1 | join([vars.request.newHireName == "" ? "name" : "", vars.request.role == "" ? "role"
warn  RULE  NO CASE       NewHireOnboarding/Preparation/PrepareArrival: started: no case makes its rule hold (when true); unproved: the witness route's data could not be built (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
warn  RULE  GAP           NewHireOnboarding/Preparation/PrepareArrival: 4 of 4 cases match no rule with every form answered and no re-ask, e.g. request.laptopChoice=absent
warn  RULE  SET FAILS     NewHireOnboarding/Preparation/PrepareArrival: started: its when holds but its set or reason fails in 4 cases, e.g. request.laptopChoice=absent: No such key: laptopChoice

>    1 | vars.request.laptopChoice
                      ^
warn  RULE  NO CASE       NewHireOnboarding/Preparation/DecideStartDate: moved: no case makes its rule hold (when forms.decideStartDate.status == "answered" && forms.decideStartDate.value.decision == "move" && has(forms.decideStartDat); it reads forms.decideStartDate.value.decision, forms.decideStartDate.value.newStartDate, vars.startDate together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
warn  RULE  DECLINE       NewHireOnboarding/Preparation/DecideStartDate: 169 cases decline a form no rule takes (the engine asks it again), e.g. withdrawDecideStartDate declined; decideStartDate answered {"decision":"move","newStartDate":""}; startDate=""; laptopRound=0; laptopStep=""; laptopModel=""; badgeRound=0; contractRound=0
warn  RULE  NO CASE       NewHireOnboarding/Welcome/WriteWelcomeEmail: written: no case makes its rule hold (when forms.writeWelcomeEmail.status == "answered" && trim(forms.writeWelcomeEmail.value.startTime) != "" && trim(forms.writeW); it reads forms.writeWelcomeEmail.value.startTime, forms.writeWelcomeEmail.value.receptionContact, forms.writeWelcomeEmail.value.firstWeekSchedule together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
warn  RULE  NO CASE       NewHireOnboarding/Welcome/WriteWelcomeEmail: finalChangesMade: no case makes its rule hold (when forms.writeWelcomeEmail.status == "answered" && trim(forms.writeWelcomeEmail.value.startTime) != "" && trim(forms.writeW); it reads forms.writeWelcomeEmail.value.startTime, forms.writeWelcomeEmail.value.receptionContact, forms.writeWelcomeEmail.value.firstWeekSchedule, vars.changeRounds, params.maxChangeRounds together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
warn  RULE  DECLINE       NewHireOnboarding/Welcome/WriteWelcomeEmail: 337 cases decline a form no rule takes (the engine asks it again), e.g. withdrawWriteWelcomeEmail declined; writeWelcomeEmail answered {"startTime":"x","receptionContact":"x","firstWeekSchedule":"x"}; changeRounds=absent; request.newHireName=absent; request.team=absent; request.role=absent; startDate=""; deskNu
warn  RULE  SET FAILS     NewHireOnboarding/Welcome/WriteWelcomeEmail: written: its when holds but its set or reason fails in 373 cases, e.g. withdrawWriteWelcomeEmail none; writeWelcomeEmail answered {"startTime":"x","receptionContact":"x","firstWeekSchedule":"x"}; changeRounds=absent; request.newHireName=absent; request.team=absent; request.role=absent; startDate=""; deskNumber: No such key: newHireName

>    1 | "Subject: Welcome, " + vars.request.newHireName + "\n\nHello " + vars.request.newHire
warn  RULE  SET FAILS     NewHireOnboarding/Welcome/WriteWelcomeEmail: finalChangesMade: its when holds but its set or reason fails in 208 cases, e.g. withdrawWriteWelcomeEmail none; writeWelcomeEmail answered {"startTime":"x","receptionContact":"x","firstWeekSchedule":"x"}; changeRounds=2; request.newHireName=absent; request.team=absent; request.role=absent; startDate=""; deskNumber=""; : No such key: newHireName

>    1 | "Subject: Welcome, " + vars.request.newHireName + "\n\nHello " + vars.request.newHire
warn  RULE  DECLINE       NewHireOnboarding/Welcome/ReviewWelcomeEmail: 30 cases decline a form no rule takes (the engine asks it again), e.g. closeWelcomeReview declined; reviewWelcomeEmail answered {"decision":"askChanges","comment":""}; changeRounds=absent
warn  RULE  DECLINE       NewHireOnboarding/Welcome/AwaitSendDay: 5 cases decline a form no rule takes (the engine asks it again), e.g. awaitSendDay declined
warn  RULE  DECLINE       NewHireOnboarding/Welcome/SendWelcomeEmail: 11 cases decline a form no rule takes (the engine asks it again), e.g. withdrawSendWelcomeEmail declined; sendWelcomeEmail answered {"sentTo":"  ","managerTold":true}; welcomeUnapproved=""
warn  RULE  GAP           PreparationTask/RoutePreparationTask: 26 of 137 cases match no rule with every form answered and no re-ask, e.g. task=absent; startAt=absent; laptopModel=absent
warn  RULE  SET FAILS     PreparationTask/RoutePreparationTask: contractTask: its when holds but its set or reason fails in 26 cases, e.g. task=absent; startAt=absent; laptopModel=absent: No such key: laptopModel

>    1 | params.laptopModel
                ^
warn  RULE  SET FAILS     PreparationTask/RoutePreparationTask: laptopTask: its when holds but its set or reason fails in 11 cases, e.g. task="laptop"; startAt=absent; laptopModel=absent: No such key: laptopModel

>    1 | params.laptopModel
                ^
warn  RULE  SET FAILS     PreparationTask/RoutePreparationTask: badgeTask: its when holds but its set or reason fails in 5 cases, e.g. task="badge"; startAt=absent; laptopModel=absent: No such key: laptopModel

>    1 | params.laptopModel
                ^
warn  RULE  SET FAILS     PreparationTask/RoutePreparationTask: choiceResumed: its when holds but its set or reason fails in 7 cases, e.g. task="laptop"; startAt="choose"; laptopModel=absent: No such key: laptopModel

>    1 | params.laptopModel
                ^
warn  RULE  SET FAILS     PreparationTask/RoutePreparationTask: accountsResumed: its when holds but its set or reason fails in 1 cases, e.g. task="laptop"; startAt="accounts"; laptopModel=absent: No such key: laptopModel

>    1 | params.laptopModel
                ^
warn  RULE  UNREACHED     NewHireOnboarding/Preparation/PrepareArrival: rule 1 (started) holds only where an earlier rule holds first in 4 cases
warn  RULE  UNREACHED     NewHireOnboarding/Preparation/DecideStartDate: rule 4 (moved) never holds in 3144 cases
warn  RULE  UNREACHED     NewHireOnboarding/Welcome/WriteWelcomeEmail: rule 3 (finalChangesMade) holds only where an earlier rule holds first in 3144 cases
warn  RULE  UNREACHED     NewHireOnboarding/Welcome/WriteWelcomeEmail: rule 4 (written) holds only where an earlier rule holds first in 3144 cases
warn  DATA  READ BEFORE WRITE NewHireOnboarding/AwaitConfirmations shared:teams/contract/file.md: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: FillRequest:submitted CheckRequest:complete PrepareArrival:started)
paths: 2 generated for NewHireOnboarding (2 pass, 0 fail), 60 not generated; ends 1/3, decision branches 5/45
  PASS paths/gen-cancelled-1.json  loop ReturnRequest:returned FillRequest:submitted CheckRequest:incomplete (cancelled, 4 steps, 3 answers)
  PASS paths/gen-cancelled-2.json  branch ReturnRequest:cancelled (cancelled, 3 steps, 2 answers)
  not generated end cancelled (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated end notCompleted (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated end completed (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated loop ReviewWelcomeEmail:changesAsked WriteWelcomeEmail:written (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated loop DecideStartDate:moved AwaitConfirmations:taskDeclined (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated loop AwaitConfirmations:escalated DecideStartDate:moved (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated loop FillRequest:reask (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated loop ReturnRequest:reask (NewHireOnboarding/ReturnRequest: no answer its form schema allows takes reask)
  not generated loop AwaitConfirmations:reask (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated loop WriteWelcomeEmail:reask (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated loop DecideStartDate:reask (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated loop ReviewWelcomeEmail:reask (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated loop AwaitSendDay:reask (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated loop SendWelcomeEmail:reask (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated loop AwaitDayOne:reask (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated loop AssignBuddy:reask (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated loop MeetNewHire:reask (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated loop AwaitEndOfWeek:reask (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated loop AnswerSurvey:reask (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated loop HoldFollowUp:reask (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch CheckRequest:complete (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch AwaitConfirmations:cancelled (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch AwaitConfirmations:taskDeclined (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch AwaitConfirmations:confirmed (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch AwaitConfirmations:escalated (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch AwaitConfirmations:declined (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch DecideStartDate:cancelled (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch DecideStartDate:moved (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch WriteWelcomeEmail:cancelled (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch WriteWelcomeEmail:notCompleted (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch WriteWelcomeEmail:finalChangesMade (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch WriteWelcomeEmail:written (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch ReviewWelcomeEmail:cancelled (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch ReviewWelcomeEmail:approved (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch ReviewWelcomeEmail:changesAsked (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch ReviewWelcomeEmail:declined (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch ReviewWelcomeEmail:sendDayReached (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch AwaitSendDay:cancelled (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch AwaitSendDay:sendDayReached (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch SendWelcomeEmail:cancelled (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch SendWelcomeEmail:notCompleted (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch SendWelcomeEmail:sent (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch CheckBuddy:buddyNamed (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch CheckBuddy:buddyMissing (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch AssignBuddy:buddyAssigned (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch AssignBuddy:cancelled (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch AssignBuddy:notCompleted (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch AwaitDayOne:dayOneCame (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch AwaitDayOne:cancelled (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch AwaitDayOne:declined (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch MeetNewHire:met (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch MeetNewHire:notCompleted (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch AwaitEndOfWeek:weekEnded (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch AwaitEndOfWeek:declined (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch AnswerSurvey:surveyed (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch AnswerSurvey:notCompleted (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch CheckRating:ratingLow (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch CheckRating:completed (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch HoldFollowUp:completed (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch HoldFollowUp:notCompleted (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
```

## Contested checks

- **stage**: Validate
  - **check**: `data scope: warning D5 NewHireOnboarding NewHireOnboarding/Welcome/WelcomeDraft: "WelcomeDraft" shares 2 cells inside and 7 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells (data scopes: group by shared data, declare each state's reads and writes, each child's imports and exports)`
  - **reason**: a data-scope warning (validate --strict): advisory, left for the owner

The merge notes say stage 3 was then not made a composite, so the states sit directly in `Welcome`.

## Verification

From `logs/check/summary.txt`:

```text
static: ok, 27 warning(s) (2 processes, 36/36 states reached, 5 ends witnessed; 28 table leaves, 13934 cases; 71 reads checked)
warn  RULE  DECLINE       NewHireOnboarding/Request/FillRequest: 202 cases decline a form no rule takes (the engine asks it again), e.g. withdrawFillRequest declined; fillRequest answered {"startDate":"  ","newHireName":"x","role":"  ","team":"","laptopChoice":"","buddy":""}
warn  RULE  GAP           NewHireOnboarding/Request/CheckRequest: 142 of 206 cases match no rule with every form answered and no re-ask, e.g. request.newHireName=absent; request.role=absent; request.team=absent; startDate=""; request.laptopChoice=absent
warn  RULE  SET FAILS     NewHireOnboarding/Request/CheckRequest: incomplete: its when holds but its set or reason fails in 142 cases, e.g. request.newHireName=absent; request.role=absent; request.team=absent; startDate=""; request.laptopChoice=absent: No such key: laptopChoice

>    1 | join([vars.request.newHireName == "" ? "name" : "", vars.request.role == "" ? "role"
warn  RULE  NO CASE       NewHireOnboarding/Preparation/PrepareArrival: started: no case makes its rule hold (when true); unproved: the witness route's data could not be built (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
warn  RULE  GAP           NewHireOnboarding/Preparation/PrepareArrival: 4 of 4 cases match no rule with every form answered and no re-ask, e.g. request.laptopChoice=absent
warn  RULE  SET FAILS     NewHireOnboarding/Preparation/PrepareArrival: started: its when holds but its set or reason fails in 4 cases, e.g. request.laptopChoice=absent: No such key: laptopChoice

>    1 | vars.request.laptopChoice
                      ^
warn  RULE  NO CASE       NewHireOnboarding/Preparation/DecideStartDate: moved: no case makes its rule hold (when forms.decideStartDate.status == "answered" && forms.decideStartDate.value.decision == "move" && has(forms.decideStartDat); it reads forms.decideStartDate.value.decision, forms.decideStartDate.value.newStartDate, vars.startDate together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
warn  RULE  DECLINE       NewHireOnboarding/Preparation/DecideStartDate: 169 cases decline a form no rule takes (the engine asks it again), e.g. withdrawDecideStartDate declined; decideStartDate answered {"decision":"move","newStartDate":""}; startDate=""; laptopRound=0; laptopStep=""; laptopModel=""; badgeRound=0; contractRound=0
warn  RULE  NO CASE       NewHireOnboarding/Welcome/WriteWelcomeEmail: written: no case makes its rule hold (when forms.writeWelcomeEmail.status == "answered" && trim(forms.writeWelcomeEmail.value.startTime) != "" && trim(forms.writeW); it reads forms.writeWelcomeEmail.value.startTime, forms.writeWelcomeEmail.value.receptionContact, forms.writeWelcomeEmail.value.firstWeekSchedule together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
warn  RULE  NO CASE       NewHireOnboarding/Welcome/WriteWelcomeEmail: finalChangesMade: no case makes its rule hold (when forms.writeWelcomeEmail.status == "answered" && trim(forms.writeWelcomeEmail.value.startTime) != "" && trim(forms.writeW); it reads forms.writeWelcomeEmail.value.startTime, forms.writeWelcomeEmail.value.receptionContact, forms.writeWelcomeEmail.value.firstWeekSchedule, vars.changeRounds, params.maxChangeRounds together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
warn  RULE  DECLINE       NewHireOnboarding/Welcome/WriteWelcomeEmail: 337 cases decline a form no rule takes (the engine asks it again), e.g. withdrawWriteWelcomeEmail declined; writeWelcomeEmail answered {"startTime":"x","receptionContact":"x","firstWeekSchedule":"x"}; changeRounds=absent; request.newHireName=absent; request.team=absent; request.role=absent; startDate=""; deskNu
warn  RULE  SET FAILS     NewHireOnboarding/Welcome/WriteWelcomeEmail: written: its when holds but its set or reason fails in 373 cases, e.g. withdrawWriteWelcomeEmail none; writeWelcomeEmail answered {"startTime":"x","receptionContact":"x","firstWeekSchedule":"x"}; changeRounds=absent; request.newHireName=absent; request.team=absent; request.role=absent; startDate=""; deskNumber: No such key: newHireName

>    1 | "Subject: Welcome, " + vars.request.newHireName + "\n\nHello " + vars.request.newHire
warn  RULE  SET FAILS     NewHireOnboarding/Welcome/WriteWelcomeEmail: finalChangesMade: its when holds but its set or reason fails in 208 cases, e.g. withdrawWriteWelcomeEmail none; writeWelcomeEmail answered {"startTime":"x","receptionContact":"x","firstWeekSchedule":"x"}; changeRounds=2; request.newHireName=absent; request.team=absent; request.role=absent; startDate=""; deskNumber=""; : No such key: newHireName

>    1 | "Subject: Welcome, " + vars.request.newHireName + "\n\nHello " + vars.request.newHire
warn  RULE  DECLINE       NewHireOnboarding/Welcome/ReviewWelcomeEmail: 30 cases decline a form no rule takes (the engine asks it again), e.g. closeWelcomeReview declined; reviewWelcomeEmail answered {"decision":"askChanges","comment":""}; changeRounds=absent
warn  RULE  DECLINE       NewHireOnboarding/Welcome/AwaitSendDay: 5 cases decline a form no rule takes (the engine asks it again), e.g. awaitSendDay declined
warn  RULE  DECLINE       NewHireOnboarding/Welcome/SendWelcomeEmail: 11 cases decline a form no rule takes (the engine asks it again), e.g. withdrawSendWelcomeEmail declined; sendWelcomeEmail answered {"sentTo":"  ","managerTold":true}; welcomeUnapproved=""
warn  RULE  GAP           PreparationTask/RoutePreparationTask: 26 of 137 cases match no rule with every form answered and no re-ask, e.g. task=absent; startAt=absent; laptopModel=absent
warn  RULE  SET FAILS     PreparationTask/RoutePreparationTask: contractTask: its when holds but its set or reason fails in 26 cases, e.g. task=absent; startAt=absent; laptopModel=absent: No such key: laptopModel

>    1 | params.laptopModel
                ^
warn  RULE  SET FAILS     PreparationTask/RoutePreparationTask: laptopTask: its when holds but its set or reason fails in 11 cases, e.g. task="laptop"; startAt=absent; laptopModel=absent: No such key: laptopModel

>    1 | params.laptopModel
                ^
warn  RULE  SET FAILS     PreparationTask/RoutePreparationTask: badgeTask: its when holds but its set or reason fails in 5 cases, e.g. task="badge"; startAt=absent; laptopModel=absent: No such key: laptopModel

>    1 | params.laptopModel
                ^
warn  RULE  SET FAILS     PreparationTask/RoutePreparationTask: choiceResumed: its when holds but its set or reason fails in 7 cases, e.g. task="laptop"; startAt="choose"; laptopModel=absent: No such key: laptopModel

>    1 | params.laptopModel
                ^
warn  RULE  SET FAILS     PreparationTask/RoutePreparationTask: accountsResumed: its when holds but its set or reason fails in 1 cases, e.g. task="laptop"; startAt="accounts"; laptopModel=absent: No such key: laptopModel

>    1 | params.laptopModel
                ^
warn  RULE  UNREACHED     NewHireOnboarding/Preparation/PrepareArrival: rule 1 (started) holds only where an earlier rule holds first in 4 cases
warn  RULE  UNREACHED     NewHireOnboarding/Preparation/DecideStartDate: rule 4 (moved) never holds in 3144 cases
warn  RULE  UNREACHED     NewHireOnboarding/Welcome/WriteWelcomeEmail: rule 3 (finalChangesMade) holds only where an earlier rule holds first in 3144 cases
warn  RULE  UNREACHED     NewHireOnboarding/Welcome/WriteWelcomeEmail: rule 4 (written) holds only where an earlier rule holds first in 3144 cases
warn  DATA  READ BEFORE WRITE NewHireOnboarding/AwaitConfirmations shared:teams/contract/file.md: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: FillRequest:submitted CheckRequest:complete PrepareArrival:started)
paths: 2 generated for NewHireOnboarding (2 pass, 0 fail), 60 not generated; ends 1/3, decision branches 5/45
  PASS paths/gen-cancelled-1.json  loop ReturnRequest:returned FillRequest:submitted CheckRequest:incomplete (cancelled, 4 steps, 3 answers)
  PASS paths/gen-cancelled-2.json  branch ReturnRequest:cancelled (cancelled, 3 steps, 2 answers)
  not generated end cancelled (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated end notCompleted (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated end completed (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated loop ReviewWelcomeEmail:changesAsked WriteWelcomeEmail:written (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated loop DecideStartDate:moved AwaitConfirmations:taskDeclined (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated loop AwaitConfirmations:escalated DecideStartDate:moved (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated loop FillRequest:reask (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated loop ReturnRequest:reask (NewHireOnboarding/ReturnRequest: no answer its form schema allows takes reask)
  not generated loop AwaitConfirmations:reask (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated loop WriteWelcomeEmail:reask (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated loop DecideStartDate:reask (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated loop ReviewWelcomeEmail:reask (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated loop AwaitSendDay:reask (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated loop SendWelcomeEmail:reask (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated loop AwaitDayOne:reask (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated loop AssignBuddy:reask (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated loop MeetNewHire:reask (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated loop AwaitEndOfWeek:reask (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated loop AnswerSurvey:reask (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated loop HoldFollowUp:reask (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch CheckRequest:complete (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch AwaitConfirmations:cancelled (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch AwaitConfirmations:taskDeclined (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch AwaitConfirmations:confirmed (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch AwaitConfirmations:escalated (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch AwaitConfirmations:declined (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch DecideStartDate:cancelled (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch DecideStartDate:moved (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch WriteWelcomeEmail:cancelled (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch WriteWelcomeEmail:notCompleted (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch WriteWelcomeEmail:finalChangesMade (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch WriteWelcomeEmail:written (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch ReviewWelcomeEmail:cancelled (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch ReviewWelcomeEmail:approved (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch ReviewWelcomeEmail:changesAsked (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch ReviewWelcomeEmail:declined (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch ReviewWelcomeEmail:sendDayReached (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch AwaitSendDay:cancelled (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch AwaitSendDay:sendDayReached (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch SendWelcomeEmail:cancelled (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch SendWelcomeEmail:notCompleted (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch SendWelcomeEmail:sent (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch CheckBuddy:buddyNamed (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch CheckBuddy:buddyMissing (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch AssignBuddy:buddyAssigned (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch AssignBuddy:cancelled (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch AssignBuddy:notCompleted (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch AwaitDayOne:dayOneCame (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch AwaitDayOne:cancelled (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch AwaitDayOne:declined (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch MeetNewHire:met (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch MeetNewHire:notCompleted (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch AwaitEndOfWeek:weekEnded (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch AwaitEndOfWeek:declined (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch AnswerSurvey:surveyed (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch AnswerSurvey:notCompleted (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch CheckRating:ratingLow (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch CheckRating:completed (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch HoldFollowUp:completed (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
  not generated branch HoldFollowUp:notCompleted (NewHireOnboarding/CheckRequest: the simulated data takes incomplete, not complete (the route's earlier inputs decide it))
```

What this proves, within the limits below: every state (36/36) and end is reachable from the start, each with a witness; no error was found in trigger determinism, in the events each transition needs, or in reads written on the way in; and each of the 2 generated paths ran to its end. No path was written by an agent.

What is unproved:

- No case makes these rules hold, so their events are not shown to be produced: `started` (`PrepareArrival`), `moved` (`DecideStartDate`), `written` and `finalChangesMade` (`WriteWelcomeEmail`). `started` and `written` lie on every way to `completed`. `processes/cases.json` with a case for each is what the check asks for.
- The path generator's simulated data always takes `incomplete` at `CheckRequest`, so nothing beyond it was run.
- The `SET FAILS` and `GAP` warnings (`CheckRequest`, `PrepareArrival`, `WriteWelcomeEmail`, `RoutePreparationTask`) show rules failing on absent fields or parameters. Whether a real run can reach them has not been shown either way.
- One read is flagged before its write: shared `teams/contract/file.md` in `AwaitConfirmations`. The merge notes say it is guarded by `in shared`.
- The library assumes that children still running when `AwaitConfirmations` is left for `DecideStartDate` keep running, and that the same spawn key takes up the existing child on re-entry. The validator cannot prove this.

Agents: their outputs are taken as their schemas allow; what a real agent writes is not proved.

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| cast:who-reports-withdrawal | Who records that the offer has been withdrawn, so that the onboarding is cancelled? | People Ops. This is practice, not text: the text says only that "the onboarding is cancelled if the offer is withdrawn at any point before day one", but People Operations owns the process, so whoever learns of the withdrawal tells People Ops, who records it. | fact | expert |
| data:contract-source | What is the signed contract file expected to be attached to, and who attaches it? | It may be given when the onboarding starts; otherwise People Ops supplies it when Payroll asks. The text: "Payroll needs the signed contract file; if it is not attached, Payroll asks People Ops for it." The contract is not among the fields the hiring manager fills in, so the manager is not expected to attach it. That People Ops is the one who attaches it at the start is practice, not text. | fact | expert |
| data:welcome-details | Where do the start time, the reception contact and the first-week schedule come from? | People Ops fills them in when writing the email. The text: "People Ops writes the welcome email: start time, desk number, who to ask for at reception, and the first-week schedule." Only the desk number comes from another team (Facilities confirms it). That People Ops knows or gathers the rest is practice; the manager can correct it in the review. | fact | expert |
| data:welcome-recipient | The request holds no contact address for the new hire. Where does the address the welcome email is sent to come from? | People Ops has it from the signed offer and adds it when sending. This is practice, not text: it is the new hire's personal address, already used for the offer, as they may not yet have access to the company account. | fact | expert |
| outside:accounts-access | How are the email, chat and code hosting accounts created: by IT by hand from a request the run writes, or by the run itself through each system's command-line tool? | IT creates them by hand and confirms; the run only writes the request. The text gives the work to the team: "IT orders the laptop and creates the accounts (email, chat, code hosting). IT confirms with the asset tag of the laptop." | fact | expert |
| outside:welcome-email-delivery | How does the welcome email go out: does the run write it as a file for People Ops (or a mail system) to send, or does the run send it itself with a mail command-line tool? | The run writes the email as a file and People Ops sends it. The text makes People Ops the sender ("People Ops sends it as it stands") but does not name a mail tool, so this is the smallest choice that fits. | assume | expert |
| states:condition:ReviewWelcomeEmail | After People Ops has made the second round of changes, does the manager review the email once more before it is sent? | No: after the second round of changes it is sent as it stands, without another review, and the manager is told. The text: "at most two rounds; after that People Ops sends it as it stands and tells the manager". A round is the manager asking for changes and People Ops making them, so there is no third review. | fact | expert |
| states:late:AwaitSendDay | What happens when the manager's review of the welcome email is not finished three working days before the start date? | The email goes out that day as it stands, and the manager is told. The text does not cover a late review, but it fixes the date ("The welcome email goes out three working days before the start date") and already prefers sending the email as it stands over holding it up, so the new hire should not wait on a slow review. | assume | expert |
| states:decline-after:OrderLaptop | What happens when IT, Facilities or Payroll declines its task, instead of only being late? | People Ops escalates to the Head of People at once, who moves the start date or cancels. The text covers only a missing confirmation, not a refusal; a refusal means the confirmation will not come, so the same escalation applies and there is no reason to wait for the five-day limit. A team's refusal should not cancel a hire by itself. | assume | expert |
| states:decline-after:AnswerSurvey | How does the onboarding end when a step is declined after the welcome email is ready: its sending, the choice of a buddy, the buddy's meeting, the survey or the follow-up? | It has an end of its own, notCompleted, that names the declined step. The text keeps cancellation for the Head of People's decision or an offer withdrawn before day one, and says the onboarding is complete only when the survey is in and any needed follow-up is held, so neither cancelled nor complete would be true. | assume | expert |
| states:when:AssignBuddy | When does People Ops assign a buddy if the request names none? | Before day one, once the welcome email is sent. The timing is practice, not text: the text says "On day one, the buddy (named by the manager in the request) meets the new hire" and "If no buddy was named, People Ops assigns one from the team", so the buddy must be assigned and told beforehand to be there on the day. | fact | expert |
| gap:decline-after-approval:HoldFollowUp | A decline at "Hold the follow-up conversation with the new hire." ends the work as cancelled, the end of FillRequest's refusal, though FillRequest and every step after it let the work through. Is that cancelled, or another end (the work stopped after its approvals)? | Another end: stopped after approval, the same notCompleted end as for the other late steps, naming the follow-up as the declined step. The person has already started and worked their first week, so the onboarding was not cancelled; it is just not complete, because the text requires that, "if needed, the follow-up is held". | assume | expert |
| states:after-move:DecideStartDate | When the Head of People moves the start date because a task was declined, not because it was late, what happens to the declined task? | It is given again to whoever declined it, with the new start date. The text does not mention a team declining its task, so this is a choice, not a quote. It fits best because "the process continues with the new date", each task is "owned by a different team", and the welcome email waits until "all three have confirmed", so the confirmation (asset tag, desk number or contract registration) should still come from the team that owns the task. Tasks already confirmed are not redone. | assume | expert |

No question is left open.

### Assumptions of the result

- `outside:welcome-email-delivery`: the source makes People Ops the sender but names no mail tool; this is the smallest choice that fits.
- `states:late:AwaitSendDay`: the source fixes the send date and already prefers sending as it stands over holding the email up.
- `states:decline-after:OrderLaptop`: a refusal means the confirmation will not come, so the same escalation applies; a team's refusal should not cancel a hire by itself.
- `states:decline-after:AnswerSurvey`: neither `cancelled` nor `completed` would be true after such a decline.
- `gap:decline-after-approval:HoldFollowUp`: the person has started, so the onboarding was not cancelled; the required follow-up is missing, so it is not complete.
- `states:after-move:DecideStartDate`: each task has its own team and the welcome email waits for all three confirmations.

## Outside resources

| resource | fake |
| --- | --- |
| accounts (email, chat, code hosting) | a folder of files: the account request is written there, IT's confirmation is the step's answer; no account system is called |
| outgoing email | an outbox folder, one message file per email (subject, body) |

## Ambiguities of the source

| ambiguity | decision |
| --- | --- |
| who records a withdrawn offer | People Ops |
| where the signed contract comes from | given at the start (`signedContract`), else People Ops supplies it when Payroll asks |
| source of start time, reception contact, schedule | People Ops fills them in |
| the new hire's address | People Ops has it from the signed offer |
| who creates the accounts | IT, by hand |
| who sends the email | People Ops, from the written file |
| a third review after two rounds of changes | none: sent as it stands, manager told |
| a review unfinished on the send day | sent as it stands, manager told |
| a team declines its task | escalated to the Head of People at once |
| a moved date after a declined task | the task is given again to the same team; confirmed tasks are not redone |
| a decline after the email is ready | end `notCompleted`, naming the step |
| when a missing buddy is assigned | before day one, once the email is sent |

## Sequence

```mermaid
%% NewHireOnboarding
sequenceDiagram
  participant NewHireOnboarding as NewHireOnboarding
  actor role_hiring_manager as hiring manager
  actor role_People_Ops as People Ops
  participant Shared as Run's shared data
  participant PreparationTask as PreparationTask
  actor role_IT as IT
  actor role_Facilities as Facilities
  actor role_Payroll as Payroll
  actor role_Head_of_People as Head of People
  actor role_buddy as buddy
  actor role_new_hire as new hire
  Note over NewHireOnboarding: Request
  NewHireOnboarding->>role_hiring_manager: FillRequest: asks fillRequest
  role_hiring_manager-->>NewHireOnboarding: answers fillRequest
  NewHireOnboarding->>role_People_Ops: FillRequest: asks withdrawFillRequest
  role_People_Ops-->>NewHireOnboarding: answers withdrawFillRequest
  NewHireOnboarding->>role_People_Ops: ReturnRequest: asks returnRequest
  role_People_Ops-->>NewHireOnboarding: answers returnRequest
  Note over NewHireOnboarding: again: ReturnRequest —returned→ FillRequest
  Note over NewHireOnboarding: Preparation
  NewHireOnboarding->>role_People_Ops: AwaitConfirmations: asks awaitConfirmations
  role_People_Ops-->>NewHireOnboarding: answers awaitConfirmations
  Shared-->>NewHireOnboarding: AwaitConfirmations reads teams/*/confirmed.md
  Shared-->>NewHireOnboarding: AwaitConfirmations reads teams/badge/confirmed.md
  Shared-->>NewHireOnboarding: AwaitConfirmations reads teams/badge/declined.md
  Shared-->>NewHireOnboarding: AwaitConfirmations reads teams/contract/confirmed.md
  Shared-->>NewHireOnboarding: AwaitConfirmations reads teams/contract/declined.md
  Shared-->>NewHireOnboarding: AwaitConfirmations reads teams/contract/file.md
  Shared-->>NewHireOnboarding: AwaitConfirmations reads teams/laptop/confirmed.md
  Shared-->>NewHireOnboarding: AwaitConfirmations reads teams/laptop/declined.md
  loop each item of ["laptop", "badge", "contract"]
    NewHireOnboarding->>+PreparationTask: AwaitConfirmations spawns PreparationTask (task, round, startAt, newHireName, role, team, laptopModel, startDate, signedContract, orderRetryWorkingDays)
      PreparationTask->>role_IT: OrderLaptop: asks orderLaptop
      role_IT-->>PreparationTask: answers orderLaptop
      PreparationTask->>role_hiring_manager: ChooseLaptopOrWait: asks chooseLaptopOrWait
      role_hiring_manager-->>PreparationTask: answers chooseLaptopOrWait
      PreparationTask->>role_IT: CreateAccounts: asks createAccounts
      role_IT-->>PreparationTask: answers createAccounts
      PreparationTask->>role_Facilities: PrepareBadgeAndDesk: asks prepareBadgeAndDesk
      role_Facilities-->>PreparationTask: answers prepareBadgeAndDesk
      PreparationTask->>Shared: ReportPreparationTask writes teams/*/model.md
      PreparationTask->>Shared: ReportPreparationTask writes teams/*/confirmed.md
      PreparationTask->>Shared: ReportPreparationTask writes teams/*/declined.md
      PreparationTask->>role_IT: AwaitNextWorkingDay: asks awaitNextWorkingDay
      role_IT-->>PreparationTask: answers awaitNextWorkingDay
      PreparationTask->>role_Payroll: RegisterContract: asks registerContract
      role_Payroll-->>PreparationTask: answers registerContract
      PreparationTask->>Shared: RegisterContract writes teams/*/file.md
      PreparationTask->>role_People_Ops: ProvideContract: asks provideContract
      role_People_Ops-->>PreparationTask: answers provideContract
      Note over PreparationTask: again: OrderLaptop —ordered→ CreateAccounts
      Note over PreparationTask: again: OrderLaptop —outOfStock→ ChooseLaptopOrWait
      Note over PreparationTask: again: ChooseLaptopOrWait —otherModelPicked→ OrderLaptop
      Note over PreparationTask: again: ChooseLaptopOrWait —declined→ ReportPreparationTask
      Note over PreparationTask: again: CreateAccounts —confirmed→ ReportPreparationTask
      Note over PreparationTask: again: CreateAccounts —declined→ ReportPreparationTask
      Note over PreparationTask: again: PrepareBadgeAndDesk —confirmed→ ReportPreparationTask
      Note over PreparationTask: again: PrepareBadgeAndDesk —declined→ ReportPreparationTask
      Note over PreparationTask: again: AwaitNextWorkingDay —retryDayCame→ OrderLaptop
      Note over PreparationTask: again: AwaitNextWorkingDay —declined→ ReportPreparationTask
      Note over PreparationTask: again: RegisterContract —confirmed→ ReportPreparationTask
      Note over PreparationTask: again: RegisterContract —declined→ ReportPreparationTask
      Note over PreparationTask: again: ProvideContract —provided→ RegisterContract
      Note over PreparationTask: again: ProvideContract —declined→ ReportPreparationTask
    PreparationTask-->>-NewHireOnboarding: confirmed | declined (AwaitConfirmations joins)
  end
  NewHireOnboarding->>role_Head_of_People: DecideStartDate: asks decideStartDate
  role_Head_of_People-->>NewHireOnboarding: answers decideStartDate
  NewHireOnboarding->>role_People_Ops: DecideStartDate: asks withdrawDecideStartDate
  role_People_Ops-->>NewHireOnboarding: answers withdrawDecideStartDate
  Shared-->>NewHireOnboarding: DecideStartDate reads teams/badge/declined.md
  Shared-->>NewHireOnboarding: DecideStartDate reads teams/contract/declined.md
  Shared-->>NewHireOnboarding: DecideStartDate reads teams/laptop/declined.md
  Shared-->>NewHireOnboarding: DecideStartDate reads teams/laptop/model.md
  Note over NewHireOnboarding: again: AwaitConfirmations —escalated→ DecideStartDate
  Note over NewHireOnboarding: again: DecideStartDate —moved→ AwaitConfirmations
  Note over NewHireOnboarding: Welcome
  NewHireOnboarding->>role_People_Ops: WriteWelcomeEmail: asks writeWelcomeEmail
  role_People_Ops-->>NewHireOnboarding: answers writeWelcomeEmail
  NewHireOnboarding->>role_People_Ops: WriteWelcomeEmail: asks withdrawWriteWelcomeEmail
  role_People_Ops-->>NewHireOnboarding: answers withdrawWriteWelcomeEmail
  NewHireOnboarding->>role_hiring_manager: ReviewWelcomeEmail: asks reviewWelcomeEmail
  role_hiring_manager-->>NewHireOnboarding: answers reviewWelcomeEmail
  NewHireOnboarding->>role_People_Ops: ReviewWelcomeEmail: asks closeWelcomeReview
  role_People_Ops-->>NewHireOnboarding: answers closeWelcomeReview
  NewHireOnboarding->>role_People_Ops: AwaitSendDay: asks awaitSendDay
  role_People_Ops-->>NewHireOnboarding: answers awaitSendDay
  NewHireOnboarding->>role_People_Ops: SendWelcomeEmail: asks sendWelcomeEmail
  role_People_Ops-->>NewHireOnboarding: answers sendWelcomeEmail
  NewHireOnboarding->>role_People_Ops: SendWelcomeEmail: asks withdrawSendWelcomeEmail
  role_People_Ops-->>NewHireOnboarding: answers withdrawSendWelcomeEmail
  Note over NewHireOnboarding: again: ReviewWelcomeEmail —changesAsked→ WriteWelcomeEmail
  Note over NewHireOnboarding: again: ReviewWelcomeEmail —approved→ AwaitSendDay
  Note over NewHireOnboarding: again: ReviewWelcomeEmail —declined→ AwaitSendDay
  Note over NewHireOnboarding: again: AwaitSendDay —sendDayReached→ SendWelcomeEmail
  Note over NewHireOnboarding: FirstWeek
  Note over NewHireOnboarding: DayOneWithBuddy
  NewHireOnboarding->>role_People_Ops: AwaitDayOne: asks awaitDayOne
  role_People_Ops-->>NewHireOnboarding: answers awaitDayOne
  NewHireOnboarding->>role_People_Ops: AssignBuddy: asks assignBuddy
  role_People_Ops-->>NewHireOnboarding: answers assignBuddy
  NewHireOnboarding->>role_buddy: MeetNewHire: asks meetNewHire
  role_buddy-->>NewHireOnboarding: answers meetNewHire
  Note over NewHireOnboarding: again: AwaitDayOne —declined→ MeetNewHire
  Note over NewHireOnboarding: again: AssignBuddy —buddyAssigned→ AwaitDayOne
  Note over NewHireOnboarding: EndOfWeekSurvey
  NewHireOnboarding->>role_People_Ops: AwaitEndOfWeek: asks awaitEndOfWeek
  role_People_Ops-->>NewHireOnboarding: answers awaitEndOfWeek
  NewHireOnboarding->>role_new_hire: AnswerSurvey: asks answerSurvey
  role_new_hire-->>NewHireOnboarding: answers answerSurvey
  NewHireOnboarding->>role_People_Ops: HoldFollowUp: asks holdFollowUp
  role_People_Ops-->>NewHireOnboarding: answers holdFollowUp
  Note over NewHireOnboarding: again: AwaitEndOfWeek —declined→ AnswerSurvey
```

## Library

Tables only: 28 table leaves, 73 rules, no code.

| process | table leaves | rules | `${}` | `spawn` | `write` | agent states by tier | by effort |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `NewHireOnboarding` | 18 | 48 | 47 | 1 | 4 | none (`byTier`: {}) | none (`byEffort`: {}) |
| `PreparationTask` | 10 | 25 | 24 | 0 | 5 | none (`byTier`: {}) | none (`byEffort`: {}) |

## Departures

None of these has `routes`, so none was asked of the owner.

- `NewHireOnboarding/AwaitConfirmations`: The source escalates when a team has not confirmed five working days before the start date. The table has People Ops watch that date and escalate with their answer; the run neither counts to it nor escalates by itself. No table can say it: working-day date arithmetic has no CEL expression, and a timer takes only a fixed duration from the state's entry.
- `PreparationTask/AwaitNextWorkingDay`: The source has IT try the order again the next working day. The table has IT report that day come, asking for it after orderRetryWorkingDays working days; the run neither counts the working days nor retries by itself. No table can say it: working days have no CEL expression, and a timer takes only a fixed literal duration from the state's entry.
- `NewHireOnboarding/AwaitSendDay`: The source sends the welcome email a set number of working days before the start date. The table waits for People Ops to record that this day has come: no CEL expression counts working days back from a date, and a window timed from the state's entry would fire on the wrong day.
- `NewHireOnboarding/ReviewWelcomeEmail`: A review still open on the send day is cut off and the email goes as it stands. The table waits for People Ops to record that the send day has come: no CEL expression counts working days back from the start date, so the run cannot observe the cut-off itself.
- `NewHireOnboarding/AwaitDayOne`: The source says the buddy meets the new hire "on day one". No clock moves the run on that date: People Ops is asked to report that day one has come (or that the offer is withdrawn), and a declined report goes on to the buddy's step. A rule cannot read today's date, and a timer window counts a fixed time from entry, not up to the start date.
- `NewHireOnboarding/AwaitEndOfWeek`: The source says the survey is answered "at the end of the week". No clock moves the run then: People Ops is asked to report that the first week has ended, and a declined report goes on to the survey. A rule cannot read today's date, nor compute the end of the week from the start date.

## Next step

None by the report's rule: the library has no agent state. The open items are those under Status and What is unproved.
