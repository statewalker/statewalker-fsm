# RESULT

Verified with stand-ins, no real agent tried: 20 process(es) compiled by the Formalize3 compiler from `model.json` (10748 lines) into 55 files (28461 lines). 8 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Access, Change, Counter, Damage, DeskNeighbour, DeskOwner, DeskSurveyor, DeskWorkmen, Dispute, DoorAskAccess, DoorChangePlan, DoorCounterNotice, DoorGiveUp, DoorNeighbourAppeals, DoorOfferTerms, DoorOwnerAppeals, DoorReportDamage, Settlement, Share, Work
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/DoorAskAccess/process.fsm.json: Open.spoke "The owner gives notice that surveyors or workmen need access." joins two facts ("or"): one event per fact, or the fact they share (chart.md, An event is one fact)
processes/DoorChangePlan/process.fsm.json: Open.spoke "The owner wants work beyond what was agreed or awarded." joins two facts ("or"): one event per fact, or the fact they share (chart.md, An event is one fact)
processes/Work/process.fsm.json: AwaitSettled.isForbidden "A final award or the court does not allow the work." joins two facts ("or"): one event per fact, or the fact they share (chart.md, An event is one fact)
MAPPING.md Cast: Told.read has 4 senders (owner (person, starts the run); neighbour (person); surveyor (person); workmen (person)): one sender per event in a state
MAPPING.md Cast: Told.putAside has 4 senders (owner (person, starts the run); neighbour (person); surveyor (person); workmen (person)): one sender per event in a state
MAPPING.md Cast: Told.read has 4 senders (owner (person, starts the run); neighbour (person); surveyor (person); workmen (person)): one sender per event in a state
MAPPING.md Cast: Told.putAside has 4 senders (owner (person, starts the run); neighbour (person); surveyor (person); workmen (person)): one sender per event in a state
MAPPING.md Cast: Told.read has 4 senders (owner (person, starts the run); neighbour (person); surveyor (person); workmen (person)): one sender per event in a state
MAPPING.md Cast: Told.putAside has 4 senders (owner (person, starts the run); neighbour (person); surveyor (person); workmen (person)): one sender per event in a state
MAPPING.md Cast: Told.read has 4 senders (owner (person, starts the run); neighbour (person); surveyor (person); workmen (person)): one sender per event in a state
MAPPING.md Cast: Told.putAside has 4 senders (owner (person, starts the run); neighbour (person); surveyor (person); workmen (person)): one sender per event in a state
MAPPING.md Cast: Open.spoke has 2 senders (owner (person, starts the run); neighbour (person)): one sender per event in a state
MAPPING.md Cast: Open.spoke has 2 senders (owner (person, starts the run); neighbour (person)): one sender per event in a state
MAPPING.md Cast: Open.spoke has 2 senders (owner (person, starts the run); neighbour (person)): one sender per event in a state
MAPPING.md Cast: Open.spoke has 2 senders (owner (person, starts the run); neighbour (person)): one sender per event in a state
MAPPING.md Cast: Open.spoke has 2 senders (owner (person, starts the run); neighbour (person)): one sender per event in a state
MAPPING.md Cast: Open.spoke has 2 senders (owner (person, starts the run); neighbour (person)): one sender per event in a state
MAPPING.md Cast: Open.spoke has 2 senders (owner (person, starts the run); neighbour (person)): one sender per event in a state
MAPPING.md Cast: Open.spoke has 2 senders (owner (person, starts the run); neighbour (person)): one sender per event in a state
routes: ok (Access 6 pairs, 3 covering routes; Change 21 pairs, 10 covering routes; Counter 12 pairs, 5 covering routes; Damage 27 pairs, 9 covering routes; DeskNeighbour 8 pairs, 3 covering routes; DeskOwner 9 pairs, 4 covering routes; DeskSurveyor 8 pairs, 3 covering routes; DeskWorkmen 8 pairs, 3 covering routes; Dispute 82 pairs, 40 covering routes; DoorAskAccess 5 pairs, 2 covering routes; DoorChangePlan 5 pairs, 2 covering routes; DoorCounterNotice 5 pairs, 2 covering routes; DoorGiveUp 5 pairs, 3 covering routes; DoorNeighbourAppeals 5 pairs, 2 covering routes; DoorOfferTerms 5 pairs, 2 covering routes; DoorOwnerAppeals 5 pairs, 2 covering routes; DoorReportDamage 5 pairs, 2 covering routes; Settlement 36 pairs, 18 covering routes; Share 2 pairs, 2 covering routes; Work 64 pairs, 30 covering routes; 15 ms)
RULE  GAP         Access/Unasked: 62 of 62 cases match no rule with every form answered and no re-ask, e.g. heardNewAccess=absent; heardOwnerGaveUp=absent; self=""
RULE  GAP         Change/Unchanged: 62 of 62 cases match no rule with every form answered and no re-ask, e.g. heardNewChange=absent; heardWorksStopped=absent; self=""
RULE  GAP         Change/AwaitChange: 63 of 63 cases match no rule with every form answered and no re-ask, e.g. part=""; works=""; heardWorksStopped=absent; self=""
RULE  GAP         Counter/Unasked: 98 of 98 cases match no rule with every form answered and no re-ask, e.g. heardNewCounter=absent; heardOwnerGaveUp=absent; neighbour="x"; self=""
RULE  GAP         Damage/Unharmed: 98 of 98 cases match no rule with every form answered and no re-ask, e.g. heardNewDamage=absent; heardOwnerGaveUp=absent; neighbour="x"; self=""
RULE  GAP         Damage/AwaitDecision: 43 of 43 cases match no rule with every form answered and no re-ask, e.g. n=0; heardOwnerGaveUp=absent; self=""
RULE  IMPURE      Damage/BeforeRespond: a rule reads the clock: int(state.enteredAt) + 1209600000
RULE  IMPURE      Damage/BeforeAccept: a rule reads the clock: int(state.enteredAt) + 1209600000
RULE  GAP         DeskNeighbour/Quiet: 32 of 32 cases match no rule with every form answered and no re-ask, e.g. readTo=absent; seat=1
RULE  GAP         DeskNeighbour/Left: 27 of 27 cases match no rule with every form answered and no re-ask, e.g. shownTo=0; seat=1
RULE  GAP         DeskOwner/Quiet: 32 of 32 cases match no rule with every form answered and no re-ask, e.g. readTo=absent; seat=1
RULE  CASE FAILS  DeskOwner/Told: case "the generated answer for read": expected read, got reask (told answered {"reply":"Reply 1","to":"neighbour","who":"Who 1"}; shownTo=1; seat=1)
RULE  GAP         DeskOwner/Left: 27 of 27 cases match no rule with every form answered and no re-ask, e.g. shownTo=0; seat=1
RULE  GAP         DeskSurveyor/Quiet: 32 of 32 cases match no rule with every form answered and no re-ask, e.g. readTo=absent; seat=1
RULE  GAP         DeskSurveyor/Left: 27 of 27 cases match no rule with every form answered and no re-ask, e.g. shownTo=0; seat=1
RULE  GAP         DeskWorkmen/Quiet: 32 of 32 cases match no rule with every form answered and no re-ask, e.g. readTo=absent; seat=1
RULE  GAP         DeskWorkmen/Left: 27 of 27 cases match no rule with every form answered and no re-ask, e.g. shownTo=0; seat=1
RULE  GAP         Dispute/Undisputed: 164 of 164 cases match no rule with every form answered and no re-ask, e.g. heardOwnerGaveUp=absent; heardNewDispute=absent; self=""; neighbour="x"; lane="x"
RULE  IMPURE      Dispute/Appointing/BeforeTheirSurveyor: a rule reads the clock: int(state.enteredAt) + 1209600000
RULE  IMPURE      Dispute/Awarding/BeforeDraft: a rule reads the clock: int(state.enteredAt) + 5184000000
RULE  IMPURE      Dispute/Awarding/BeforeConcur: a rule reads the clock: int(state.enteredAt) + 1209600000
RULE  IMPURE      Dispute/Awarding/BeforeThird: a rule reads the clock: int(state.enteredAt) + 5184000000
RULE  GAP         DoorAskAccess/Shut: 2 of 2 cases match no rule with every form answered and no re-ask, e.g. no input
RULE  DECLINE     DoorAskAccess/Open: 10 cases decline a form no rule takes (the engine asks it again), e.g. open declined
RULE  GAP         DoorChangePlan/Shut: 2 of 2 cases match no rule with every form answered and no re-ask, e.g. no input
RULE  DECLINE     DoorChangePlan/Open: 4 cases decline a form no rule takes (the engine asks it again), e.g. open declined
RULE  GAP         DoorCounterNotice/Shut: 2 of 2 cases match no rule with every form answered and no re-ask, e.g. no input
RULE  DECLINE     DoorCounterNotice/Open: 10 cases decline a form no rule takes (the engine asks it again), e.g. open declined
RULE  DECLINE     DoorGiveUp/Open: 5 cases decline a form no rule takes (the engine asks it again), e.g. open declined
RULE  GAP         DoorNeighbourAppeals/Shut: 2 of 2 cases match no rule with every form answered and no re-ask, e.g. no input
RULE  DECLINE     DoorNeighbourAppeals/Open: 10 cases decline a form no rule takes (the engine asks it again), e.g. open declined
RULE  GAP         DoorOfferTerms/Shut: 2 of 2 cases match no rule with every form answered and no re-ask, e.g. no input
RULE  DECLINE     DoorOfferTerms/Open: 10 cases decline a form no rule takes (the engine asks it again), e.g. open declined
RULE  GAP         DoorOwnerAppeals/Shut: 2 of 2 cases match no rule with every form answered and no re-ask, e.g. no input
RULE  DECLINE     DoorOwnerAppeals/Open: 6 cases decline a form no rule takes (the engine asks it again), e.g. open declined
RULE  GAP         DoorReportDamage/Shut: 2 of 2 cases match no rule with every form answered and no re-ask, e.g. no input
RULE  DECLINE     DoorReportDamage/Open: 6 cases decline a form no rule takes (the engine asks it again), e.g. open declined
RULE  GAP         Settlement/Unnotified: 227 of 227 cases match no rule with every form answered and no re-ask, e.g. heardOwnerGaveUp=absent; heardNewNotice=absent; self=""; neighbour="x"; lane="main"
RULE  IMPURE      Settlement/Answering/BeforeAnswer: a rule reads the clock: int(state.enteredAt) + 1209600000
RULE  GAP         Settlement/Answering/AwaitCounter: 372 of 372 cases match no rule with every form answered and no re-ask, e.g. n=0; heardOwnerGaveUp=absent; heardNewNotice=0; self=""; neighbour="x"; lane="main"
RULE  GAP         Settlement/Disputing/AwaitAward: 1549 of 1549 cases match no rule with every form answered and no re-ask, e.g. n=0; heardTermsOffered=absent; heardOwnerGaveUp=absent; heardNewNotice=0; self=""; neighbour="x"; lane="main"
RULE  GAP         Settlement/Settled: 355 of 355 cases match no rule with every form answered and no re-ask, e.g. n=0; heardOwnerGaveUp=absent; heardNewNotice=0; self=""; neighbour="x"; lane="main"
RULE  GAP         Work/Underway/AwaitSettled: 36 of 36 cases match no rule with every form answered and no re-ask, e.g. works="Raise the garden wall by one metre."; heardOwnerGaveUp=absent
RULE  GAP         Work/Underway/Clear: 14 of 14 cases match no rule with every form answered and no re-ask, e.g. heardOwnerGaveUp=absent
cases: 44 finding(s) (129 table leaves, 47864 cases, 51 from cases.json; 1128 ms)
  warning   NO CASE Access/Unasked: wasAsked: no case makes its rule hold (when ("facts/accesses.json" in shared ? parse(shared["facts/accesses.json"]) : []).exists(it, it.n > (has(vars.heardNewAccess); it reads vars.heardNewAccess together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Access/Unasked: over: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Access/Notice: over: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Change/Unchanged: wasWanted: no case makes its rule hold (when ("facts/changes.json" in shared ? parse(shared["facts/changes.json"]) : []).exists(it, it.n > (has(vars.heardNewChange) ); it reads vars.heardNewChange together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Change/Unchanged: over: no case makes its rule hold (when [("facts/worksOver.json" in shared ? parse(shared["facts/worksOver.json"]) : {})].exists(it, has(it.by) && it.by != (has); it reads vars.heardWorksStopped, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Change/AwaitChange: isForbidden: no case makes its rule hold (when ("facts/workNotices.json" in shared ? parse(shared["facts/workNotices.json"]) : []).filter(a, a.part == vars.part).exist); it reads vars.part together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Change/AwaitChange: isSettled: no case makes its rule hold (when size(("facts/workNotices.json" in shared ? parse(shared["facts/workNotices.json"]) : []).filter(a, a.part == vars.part))); it reads vars.part together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Change/AwaitChange: over: no case makes its rule hold (when [("facts/worksOver.json" in shared ? parse(shared["facts/worksOver.json"]) : {})].exists(it, has(it.by) && it.by != (has); it reads vars.heardWorksStopped, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Change/AwaitDay: reopened: no case makes its rule hold (when ("facts/workNotices.json" in shared ? parse(shared["facts/workNotices.json"]) : []).filter(a, a.part == vars.part).exist); it reads vars.part together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Change/AwaitDay: over: no case makes its rule hold (when [("facts/worksOver.json" in shared ? parse(shared["facts/worksOver.json"]) : {})].exists(it, has(it.by) && it.by != (has); it reads vars.heardWorksStopped, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Change/CarryOut: reopened: no case makes its rule hold (when ("facts/workNotices.json" in shared ? parse(shared["facts/workNotices.json"]) : []).filter(a, a.part == vars.part).exist); it reads vars.part together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Change/CarryOut: over: no case makes its rule hold (when [("facts/worksOver.json" in shared ? parse(shared["facts/worksOver.json"]) : {})].exists(it, has(it.by) && it.by != (has); it reads vars.heardWorksStopped, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Counter/Unasked: wasServed: no case makes its rule hold (when ("facts/counters.json" in shared ? parse(shared["facts/counters.json"]) : []).exists(it, it.n > (has(vars.heardNewCounte); it reads vars.heardNewCounter, params.neighbour together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Counter/Unasked: over: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Counter/InTime: inTime: no case makes its rule hold (when size(("facts/workNotices.json" in shared ? parse(shared["facts/workNotices.json"]) : []).filter(x, x.n == vars.notice &&); it reads vars.notice, params.neighbour, vars.servedAt together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Counter/Reply: over: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Damage/Unharmed: wasReported: no case makes its rule hold (when ("facts/damages.json" in shared ? parse(shared["facts/damages.json"]) : []).exists(it, it.n > (has(vars.heardNewDamage) ); it reads vars.heardNewDamage, params.neighbour together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Damage/Unharmed: over: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Damage/Respond: over: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Damage/MakeGood: over: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Damage/Accept: over: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Damage/AwaitDecision: isOwed: no case makes its rule hold (when ("facts/disputes.json" in shared ? parse(shared["facts/disputes.json"]) : []).exists(d, d.about == "damage" && d.ref == ); it reads vars.n together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Damage/AwaitDecision: isNotOwed: no case makes its rule hold (when ("facts/disputes.json" in shared ? parse(shared["facts/disputes.json"]) : []).exists(d, d.about == "damage" && d.ref == ); it reads vars.n together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Damage/AwaitDecision: over: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE DeskNeighbour/Quiet: news: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "neighbour" && x.seat ==); it reads params.seat, vars.readTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/Work is code (a trigger): no table to derive its input from)
  warning   NO CASE DeskNeighbour/Told: more: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "neighbour" && x.seat ==); it reads params.seat, vars.shownTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/Work is code (a trigger): no table to derive its input from)
  warning   NO CASE DeskNeighbour/Left: more: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "neighbour" && x.seat ==); it reads params.seat, vars.shownTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/Work is code (a trigger): no table to derive its input from)
  warning   NO CASE DeskOwner/Quiet: news: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "owner" && x.seat == par); it reads params.seat, vars.readTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/Work is code (a trigger): no table to derive its input from)
  warning   NO CASE DeskOwner/Told: more: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "owner" && x.seat == par); it reads params.seat, vars.shownTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/Work is code (a trigger): no table to derive its input from)
  warning   NO CASE DeskOwner/Left: more: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "owner" && x.seat == par); it reads params.seat, vars.shownTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/Work is code (a trigger): no table to derive its input from)
  warning   NO CASE DeskSurveyor/Quiet: news: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "surveyor" && x.seat == ); it reads params.seat, vars.readTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/Work is code (a trigger): no table to derive its input from)
  warning   NO CASE DeskSurveyor/Told: more: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "surveyor" && x.seat == ); it reads params.seat, vars.shownTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/Work is code (a trigger): no table to derive its input from)
  warning   NO CASE DeskSurveyor/Left: more: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "surveyor" && x.seat == ); it reads params.seat, vars.shownTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/Work is code (a trigger): no table to derive its input from)
  warning   NO CASE DeskWorkmen/Quiet: news: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "workmen" && x.seat == p); it reads params.seat, vars.readTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/Work is code (a trigger): no table to derive its input from)
  warning   NO CASE DeskWorkmen/Told: more: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "workmen" && x.seat == p); it reads params.seat, vars.shownTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/Work is code (a trigger): no table to derive its input from)
  warning   NO CASE DeskWorkmen/Left: more: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "workmen" && x.seat == p); it reads params.seat, vars.shownTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/Work is code (a trigger): no table to derive its input from)
  warning   NO CASE Dispute/Undisputed: over: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Dispute/Undisputed: hasBegun: no case makes its rule hold (when ("facts/disputes.json" in shared ? parse(shared["facts/disputes.json"]) : []).exists(it, it.n > (has(vars.heardNewDisput); it reads vars.heardNewDispute, params.self, params.neighbour, params.lane together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Dispute/Appointing/Appoint: isAgreed: no case makes its rule hold (when [(string(string(vars.ref)) in ("facts/settlements.json" in shared ? parse(shared["facts/settlements.json"]) : {}) ? ("fa); it reads vars.ref, vars.heardAgreedAfterAll, params.self, params.about, vars.since together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Dispute/Appointing/Appoint: over: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Dispute/Appointing/Appoint: hasBegun: no case makes its rule hold (when ("facts/disputes.json" in shared ? parse(shared["facts/disputes.json"]) : []).exists(it, it.n > (has(vars.heardNewDisput); it reads vars.heardNewDispute, params.self, params.neighbour, params.lane together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Dispute/Appointing/Later: isAgreed: no case makes its rule hold (when [(string(string(vars.ref)) in ("facts/settlements.json" in shared ? parse(shared["facts/settlements.json"]) : {}) ? ("fa); it reads vars.ref, vars.heardAgreedAfterAll, params.self, params.about, vars.since together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Dispute/Appointing/Later: over: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Dispute/Appointing/Later: hasBegun: no case makes its rule hold (when ("facts/disputes.json" in shared ? parse(shared["facts/disputes.json"]) : []).exists(it, it.n > (has(vars.heardNewDisput); it reads vars.heardNewDispute, params.self, params.neighbour, params.lane together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Dispute/Appointing/TheirSurveyor: isAgreed: no case makes its rule hold (when [(string(string(vars.ref)) in ("facts/settlements.json" in shared ? parse(shared["facts/settlements.json"]) : {}) ? ("fa); it reads vars.ref, vars.heardAgreedAfterAll, params.self, params.about, vars.since together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Dispute/Appointing/TheirSurveyor: over: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Dispute/Appointing/TheirSurveyor: hasBegun: no case makes its rule hold (when ("facts/disputes.json" in shared ? parse(shared["facts/disputes.json"]) : []).exists(it, it.n > (has(vars.heardNewDisput); it reads vars.heardNewDispute, params.self, params.neighbour, params.lane together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Dispute/Appointing/OnBehalf: isAgreed: no case makes its rule hold (when [(string(string(vars.ref)) in ("facts/settlements.json" in shared ? parse(shared["facts/settlements.json"]) : {}) ? ("fa); it reads vars.ref, vars.heardAgreedAfterAll, params.self, params.about, vars.since together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Dispute/Appointing/OnBehalf: over: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Dispute/Appointing/OnBehalf: hasBegun: no case makes its rule hold (when ("facts/disputes.json" in shared ? parse(shared["facts/disputes.json"]) : []).exists(it, it.n > (has(vars.heardNewDisput); it reads vars.heardNewDispute, params.self, params.neighbour, params.lane together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Dispute/Appointing/AskAgain: isAgreed: no case makes its rule hold (when [(string(string(vars.ref)) in ("facts/settlements.json" in shared ? parse(shared["facts/settlements.json"]) : {}) ? ("fa); it reads vars.ref, vars.heardAgreedAfterAll, params.self, params.about, vars.since together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Dispute/Appointing/AskAgain: over: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Dispute/Appointing/AskAgain: hasBegun: no case makes its rule hold (when ("facts/disputes.json" in shared ? parse(shared["facts/disputes.json"]) : []).exists(it, it.n > (has(vars.heardNewDisput); it reads vars.heardNewDispute, params.self, params.neighbour, params.lane together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Dispute/Awarding/Draft: isAgreed: no case makes its rule hold (when [(string(string(vars.ref)) in ("facts/settlements.json" in shared ? parse(shared["facts/settlements.json"]) : {}) ? ("fa); it reads vars.ref, vars.heardAgreedAfterAll, params.self, params.about, vars.since together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Dispute/Awarding/Draft: over: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Dispute/Awarding/Draft: hasBegun: no case makes its rule hold (when ("facts/disputes.json" in shared ? parse(shared["facts/disputes.json"]) : []).exists(it, it.n > (has(vars.heardNewDisput); it reads vars.heardNewDispute, params.self, params.neighbour, params.lane together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Dispute/Awarding/Concur: isAgreed: no case makes its rule hold (when [(string(string(vars.ref)) in ("facts/settlements.json" in shared ? parse(shared["facts/settlements.json"]) : {}) ? ("fa); it reads vars.ref, vars.heardAgreedAfterAll, params.self, params.about, vars.since together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Dispute/Awarding/Concur: over: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Dispute/Awarding/Concur: hasBegun: no case makes its rule hold (when ("facts/disputes.json" in shared ? parse(shared["facts/disputes.json"]) : []).exists(it, it.n > (has(vars.heardNewDisput); it reads vars.heardNewDispute, params.self, params.neighbour, params.lane together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Dispute/Awarding/Third: isAgreed: no case makes its rule hold (when [(string(string(vars.ref)) in ("facts/settlements.json" in shared ? parse(shared["facts/settlements.json"]) : {}) ? ("fa); it reads vars.ref, vars.heardAgreedAfterAll, params.self, params.about, vars.since together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Dispute/Awarding/Third: over: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Dispute/Awarding/Third: hasBegun: no case makes its rule hold (when ("facts/disputes.json" in shared ? parse(shared["facts/disputes.json"]) : []).exists(it, it.n > (has(vars.heardNewDisput); it reads vars.heardNewDispute, params.self, params.neighbour, params.lane together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Dispute/AppealTime: over: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Dispute/AppealTime: hasBegun: no case makes its rule hold (when ("facts/disputes.json" in shared ? parse(shared["facts/disputes.json"]) : []).exists(it, it.n > (has(vars.heardNewDisput); it reads vars.heardNewDispute, params.self, params.neighbour, params.lane together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Dispute/Appealed: wasAppealed: no case makes its rule hold (when size(("facts/appeals.json" in shared ? parse(shared["facts/appeals.json"]) : []).filter(a, a.dispute == vars.n && a.at >); it reads vars.n together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Dispute/Court: over: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Dispute/Court: hasBegun: no case makes its rule hold (when ("facts/disputes.json" in shared ? parse(shared["facts/disputes.json"]) : []).exists(it, it.n > (has(vars.heardNewDisput); it reads vars.heardNewDispute, params.self, params.neighbour, params.lane together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE DoorAskAccess/Shut: opened: no case makes its rule hold (when size(("facts/workNotices.json" in shared ? parse(shared["facts/workNotices.json"]) : [])) > 0); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/Work is code (a trigger): no table to derive its input from)
  warning   NO CASE DoorChangePlan/Shut: opened: no case makes its rule hold (when [("facts/begun.json" in shared ? parse(shared["facts/begun.json"]) : {})].exists(it, has(it.by))); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/Work is code (a trigger): no table to derive its input from)
  warning   NO CASE DoorCounterNotice/Shut: opened: no case makes its rule hold (when size(("facts/workNotices.json" in shared ? parse(shared["facts/workNotices.json"]) : [])) > 0); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/Work is code (a trigger): no table to derive its input from)
  warning   NO CASE DoorGiveUp/Open: closed: no case makes its rule hold (when [("facts/begun.json" in shared ? parse(shared["facts/begun.json"]) : {})].exists(it, has(it.by))); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/Work is code (a trigger): no table to derive its input from)
  warning   NO CASE DoorNeighbourAppeals/Shut: opened: no case makes its rule hold (when size(("facts/awards.json" in shared ? parse(shared["facts/awards.json"]) : {})) > 0); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/Work is code (a trigger): no table to derive its input from)
  warning   NO CASE DoorOfferTerms/Shut: opened: no case makes its rule hold (when size(("facts/disputes.json" in shared ? parse(shared["facts/disputes.json"]) : [])) > 0); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/Work is code (a trigger): no table to derive its input from)
  warning   NO CASE DoorOwnerAppeals/Shut: opened: no case makes its rule hold (when size(("facts/awards.json" in shared ? parse(shared["facts/awards.json"]) : {})) > 0); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/Work is code (a trigger): no table to derive its input from)
  warning   NO CASE DoorReportDamage/Shut: opened: no case makes its rule hold (when [("facts/begun.json" in shared ? parse(shared["facts/begun.json"]) : {})].exists(it, has(it.by))); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/Work is code (a trigger): no table to derive its input from)
  warning   NO CASE Settlement/Unnotified: over: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Settlement/Unnotified: wasNotified: no case makes its rule hold (when ("facts/workNotices.json" in shared ? parse(shared["facts/workNotices.json"]) : []).exists(it, it.n > (has(vars.heardNew); it reads vars.heardNewNotice, params.self, params.neighbour, params.lane together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Settlement/Answering/Answer: extraRefused: no case makes its rule hold (when ("facts/counters.json" in shared ? parse(shared["facts/counters.json"]) : []).exists(c, c.notice == vars.n && string(c.n); it reads vars.n together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Settlement/Answering/Answer: over: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Settlement/Answering/Answer: wasNotified: no case makes its rule hold (when ("facts/workNotices.json" in shared ? parse(shared["facts/workNotices.json"]) : []).exists(it, it.n > (has(vars.heardNew); it reads vars.heardNewNotice, params.self, params.neighbour, params.lane together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Settlement/Answering/AwaitCounter: wasRefused: no case makes its rule hold (when ("facts/counters.json" in shared ? parse(shared["facts/counters.json"]) : []).exists(c, c.notice == vars.n && string(c.n); it reads vars.n together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Settlement/Answering/AwaitCounter: wasAgreed: no case makes its rule hold (when ("facts/counters.json" in shared ? parse(shared["facts/counters.json"]) : []).exists(c, c.notice == vars.n && string(c.n); it reads vars.n together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Settlement/Answering/AwaitCounter: over: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Settlement/Answering/AwaitCounter: wasNotified: no case makes its rule hold (when ("facts/workNotices.json" in shared ? parse(shared["facts/workNotices.json"]) : []).exists(it, it.n > (has(vars.heardNew); it reads vars.heardNewNotice, params.self, params.neighbour, params.lane together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Settlement/Disputing/AwaitAward: wasAwarded: no case makes its rule hold (when ("facts/disputes.json" in shared ? parse(shared["facts/disputes.json"]) : []).exists(d, d.about == "notice" && d.ref == ); it reads vars.n together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Settlement/Disputing/AwaitAward: wereOffered: no case makes its rule hold (when ("facts/offers.json" in shared ? parse(shared["facts/offers.json"]) : []).exists(it, it.n > (has(vars.heardTermsOffered)); it reads vars.heardTermsOffered, vars.n together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Settlement/Disputing/AwaitAward: over: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Settlement/Disputing/AwaitAward: wasNotified: no case makes its rule hold (when ("facts/workNotices.json" in shared ? parse(shared["facts/workNotices.json"]) : []).exists(it, it.n > (has(vars.heardNew); it reads vars.heardNewNotice, params.self, params.neighbour, params.lane together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Settlement/Disputing/Sign: awardCame: no case makes its rule hold (when ("facts/disputes.json" in shared ? parse(shared["facts/disputes.json"]) : []).exists(d, d.about == "notice" && d.ref == ); it reads vars.n together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Settlement/Disputing/Sign: over: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Settlement/Disputing/Sign: wasNotified: no case makes its rule hold (when ("facts/workNotices.json" in shared ? parse(shared["facts/workNotices.json"]) : []).exists(it, it.n > (has(vars.heardNew); it reads vars.heardNewNotice, params.self, params.neighbour, params.lane together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Settlement/Settled: counterStands: no case makes its rule hold (when ("facts/counters.json" in shared ? parse(shared["facts/counters.json"]) : []).exists(c, c.notice == vars.n && string(c.n); it reads vars.n together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Settlement/Settled: over: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Settlement/Settled: wasNotified: no case makes its rule hold (when ("facts/workNotices.json" in shared ? parse(shared["facts/workNotices.json"]) : []).exists(it, it.n > (has(vars.heardNew); it reads vars.heardNewNotice, params.self, params.neighbour, params.lane together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Work/Underway/Kind: wasGivenUp: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Work/Underway/Plan: wasGivenUp: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Work/Underway/AwaitSettled: isForbidden: no case makes its rule hold (when ("facts/workNotices.json" in shared ? parse(shared["facts/workNotices.json"]) : []).filter(a, a.part == "main" && ("fact); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Work/Underway/AwaitSettled: isSettled: no case makes its rule hold (when size(("facts/workNotices.json" in shared ? parse(shared["facts/workNotices.json"]) : []).filter(a, a.part == "main" && (); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Work/Underway/AwaitSettled: wasGivenUp: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Work/Underway/Version: changed: no case makes its rule hold (when ("facts/workNotices.json" in shared ? parse(shared["facts/workNotices.json"]) : []).filter(a, a.part == "main" && ("fact); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Work/Underway/TakeUp: reopened: no case makes its rule hold (when ("facts/workNotices.json" in shared ? parse(shared["facts/workNotices.json"]) : []).filter(a, a.part == "main" && ("fact); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Work/Underway/TakeUp: wasGivenUp: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Work/Underway/AwaitStart: reopened: no case makes its rule hold (when ("facts/workNotices.json" in shared ? parse(shared["facts/workNotices.json"]) : []).filter(a, a.part == "main" && ("fact); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Work/Underway/AwaitStart: wasGivenUp: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Work/Underway/Begin: reopened: no case makes its rule hold (when ("facts/workNotices.json" in shared ? parse(shared["facts/workNotices.json"]) : []).filter(a, a.part == "main" && ("fact); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Work/Underway/Begin: wasGivenUp: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Work/Underway/Lapsed: wasGivenUp: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Work/Underway/Finish: wasGivenUp: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Work/Underway/LastReports: wasGivenUp: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Work/Underway/Clear: isClear: no case makes its rule hold (when ("facts/damages.json" in shared ? parse(shared["facts/damages.json"]) : []).all(d, string(d.n) in ("facts/damageClosed.j); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  warning   NO CASE Work/Underway/Clear: wasGivenUp: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardOwnerGaveUp together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Work/BeginUnderway: the simulated data takes no event, not beginUnderway (the route's earlier inputs decide it))
  unreached Access/Unasked: rule 1 (wasAsked) never holds in 62 cases
  unreached Access/Unasked: rule 2 (over) never holds in 62 cases
  unreached Access/Notice: rule 1 (over) never holds in 23 cases
  unreached Change/Unchanged: rule 1 (wasWanted) never holds in 62 cases
  unreached Change/Unchanged: rule 2 (over) never holds in 62 cases
  unreached Change/AwaitChange: rule 1 (isForbidden) never holds in 63 cases
  unreached Change/AwaitChange: rule 2 (isSettled) never holds in 63 cases
  unreached Change/AwaitChange: rule 3 (over) never holds in 63 cases
  unreached Change/AwaitDay: rule 1 (reopened) never holds in 43 cases
  unreached Change/AwaitDay: rule 2 (over) never holds in 43 cases
  unreached Change/CarryOut: rule 1 (reopened) never holds in 195 cases
  unreached Change/CarryOut: rule 2 (over) never holds in 195 cases
  unreached Counter/Unasked: rule 1 (wasServed) never holds in 98 cases
  unreached Counter/Unasked: rule 2 (over) never holds in 98 cases
  unreached Counter/InTime: rule 1 (inTime) never holds in 42 cases
  unreached Counter/Reply: rule 1 (over) never holds in 289 cases
  unreached Damage/Unharmed: rule 1 (wasReported) never holds in 98 cases
  unreached Damage/Unharmed: rule 2 (over) never holds in 98 cases
  unreached Damage/Respond: rule 1 (over) never holds in 595 cases
  unreached Damage/MakeGood: rule 1 (over) never holds in 164 cases
  unreached Damage/Accept: rule 1 (over) never holds in 595 cases
  unreached Damage/AwaitDecision: rule 1 (isOwed) never holds in 43 cases
  unreached Damage/AwaitDecision: rule 2 (isNotOwed) never holds in 43 cases
  unreached Damage/AwaitDecision: rule 3 (over) never holds in 43 cases
  unreached DeskNeighbour/Quiet: rule 1 (news) never holds in 32 cases
  unreached DeskNeighbour/Told: rule 1 (more) never holds in 272 cases
  unreached DeskNeighbour/Left: rule 1 (more) never holds in 27 cases
  unreached DeskOwner/Quiet: rule 1 (news) never holds in 32 cases
  unreached DeskOwner/Told: rule 1 (more) never holds in 3125 cases
  unreached DeskOwner/Left: rule 1 (more) never holds in 27 cases
  unreached DeskSurveyor/Quiet: rule 1 (news) never holds in 32 cases
  unreached DeskSurveyor/Told: rule 1 (more) never holds in 272 cases
  unreached DeskSurveyor/Left: rule 1 (more) never holds in 27 cases
  unreached DeskWorkmen/Quiet: rule 1 (news) never holds in 32 cases
  unreached DeskWorkmen/Told: rule 1 (more) never holds in 272 cases
  unreached DeskWorkmen/Left: rule 1 (more) never holds in 27 cases
  unreached Dispute/Undisputed: rule 1 (over) never holds in 164 cases
  unreached Dispute/Undisputed: rule 2 (hasBegun) never holds in 164 cases
  unreached Dispute/Appointing/Appoint: rule 1 (isAgreed) never holds in 3154 cases
  unreached Dispute/Appointing/Appoint: rule 2 (over) never holds in 3154 cases
  unreached Dispute/Appointing/Appoint: rule 3 (hasBegun) never holds in 3154 cases
  unreached Dispute/Appointing/Later: rule 1 (isAgreed) never holds in 3119 cases
  unreached Dispute/Appointing/Later: rule 2 (over) never holds in 3119 cases
  unreached Dispute/Appointing/Later: rule 3 (hasBegun) never holds in 3119 cases
  unreached Dispute/Appointing/TheirSurveyor: rule 1 (isAgreed) never holds in 3301 cases
  unreached Dispute/Appointing/TheirSurveyor: rule 2 (over) never holds in 3301 cases
  unreached Dispute/Appointing/TheirSurveyor: rule 3 (hasBegun) never holds in 3301 cases
  unreached Dispute/Appointing/OnBehalf: rule 1 (isAgreed) never holds in 3203 cases
  unreached Dispute/Appointing/OnBehalf: rule 2 (over) never holds in 3203 cases
  unreached Dispute/Appointing/OnBehalf: rule 3 (hasBegun) never holds in 3203 cases
  unreached Dispute/Appointing/AskAgain: rule 1 (isAgreed) never holds in 3119 cases
  unreached Dispute/Appointing/AskAgain: rule 2 (over) never holds in 3119 cases
  unreached Dispute/Appointing/AskAgain: rule 3 (hasBegun) never holds in 3119 cases
  unreached Dispute/Awarding/Draft: rule 1 (isAgreed) never holds in 3371 cases
  unreached Dispute/Awarding/Draft: rule 2 (over) never holds in 3371 cases
  unreached Dispute/Awarding/Draft: rule 3 (hasBegun) never holds in 3371 cases
  unreached Dispute/Awarding/Concur: rule 1 (isAgreed) never holds in 3223 cases
  unreached Dispute/Awarding/Concur: rule 2 (over) never holds in 3223 cases
  unreached Dispute/Awarding/Concur: rule 3 (hasBegun) never holds in 3223 cases
  unreached Dispute/Awarding/Third: rule 1 (isAgreed) never holds in 3292 cases
  unreached Dispute/Awarding/Third: rule 2 (over) never holds in 3292 cases
  unreached Dispute/Awarding/Third: rule 3 (hasBegun) never holds in 3292 cases
  unreached Dispute/AppealTime: rule 1 (over) never holds in 151 cases
  unreached Dispute/AppealTime: rule 2 (hasBegun) never holds in 151 cases
  unreached Dispute/Appealed: rule 1 (wasAppealed) never holds in 10 cases
  unreached Dispute/Court: rule 1 (over) never holds in 3303 cases
  unreached Dispute/Court: rule 2 (hasBegun) never holds in 3303 cases
  unreached DoorAskAccess/Shut: rule 1 (opened) never holds in 2 cases
  unreached DoorChangePlan/Shut: rule 1 (opened) never holds in 2 cases
  unreached DoorCounterNotice/Shut: rule 1 (opened) never holds in 2 cases
  unreached DoorGiveUp/Open: rule 1 (closed) never holds in 24 cases
  unreached DoorNeighbourAppeals/Shut: rule 1 (opened) never holds in 2 cases
  unreached DoorOfferTerms/Shut: rule 1 (opened) never holds in 2 cases
  unreached DoorOwnerAppeals/Shut: rule 1 (opened) never holds in 2 cases
  unreached DoorReportDamage/Shut: rule 1 (opened) never holds in 2 cases
  unreached Settlement/Unnotified: rule 1 (over) never holds in 227 cases
  unreached Settlement/Unnotified: rule 2 (wasNotified) never holds in 227 cases
  unreached Settlement/Answering/Answer: rule 1 (extraRefused) never holds in 3369 cases
  unreached Settlement/Answering/Answer: rule 2 (over) never holds in 3369 cases
  unreached Settlement/Answering/Answer: rule 3 (wasNotified) never holds in 3369 cases
  unreached Settlement/Answering/AwaitCounter: rule 1 (wasRefused) never holds in 372 cases
  unreached Settlement/Answering/AwaitCounter: rule 2 (wasAgreed) never holds in 372 cases
  unreached Settlement/Answering/AwaitCounter: rule 3 (over) never holds in 372 cases
  unreached Settlement/Answering/AwaitCounter: rule 4 (wasNotified) never holds in 372 cases
  unreached Settlement/Disputing/AwaitAward: rule 1 (wasAwarded) never holds in 1549 cases
  unreached Settlement/Disputing/AwaitAward: rule 2 (wereOffered) never holds in 1549 cases
  unreached Settlement/Disputing/AwaitAward: rule 3 (over) never holds in 1549 cases
  unreached Settlement/Disputing/AwaitAward: rule 4 (wasNotified) never holds in 1549 cases
  unreached Settlement/Disputing/Sign: rule 1 (awardCame) never holds in 3217 cases
  unreached Settlement/Disputing/Sign: rule 2 (over) never holds in 3217 cases
  unreached Settlement/Disputing/Sign: rule 3 (wasNotified) never holds in 3217 cases
  unreached Settlement/Settled: rule 1 (counterStands) never holds in 355 cases
  unreached Settlement/Settled: rule 2 (over) never holds in 355 cases
  unreached Settlement/Settled: rule 3 (wasNotified) never holds in 355 cases
  unreached Work/Underway/Kind: rule 1 (wasGivenUp) never holds in 179 cases
  unreached Work/Underway/Plan: rule 1 (wasGivenUp) never holds in 81 cases
  unreached Work/Underway/AwaitSettled: rule 1 (isForbidden) never holds in 36 cases
  unreached Work/Underway/AwaitSettled: rule 2 (isSettled) never holds in 36 cases
  unreached Work/Underway/AwaitSettled: rule 3 (wasGivenUp) never holds in 36 cases
  unreached Work/Underway/Version: rule 1 (changed) never holds in 3 cases
  unreached Work/Underway/TakeUp: rule 1 (reopened) never holds in 73 cases
  unreached Work/Underway/TakeUp: rule 2 (wasGivenUp) never holds in 73 cases
  unreached Work/Underway/AwaitStart: rule 1 (reopened) never holds in 18 cases
  unreached Work/Underway/AwaitStart: rule 2 (wasGivenUp) never holds in 18 cases
  unreached Work/Underway/Begin: rule 1 (reopened) never holds in 95 cases
  unreached Work/Underway/Begin: rule 2 (wasGivenUp) never holds in 95 cases
  unreached Work/Underway/Lapsed: rule 1 (wasGivenUp) never holds in 64 cases
  unreached Work/Underway/Finish: rule 1 (wasGivenUp) never holds in 64 cases
  unreached Work/Underway/LastReports: rule 1 (wasGivenUp) never holds in 14 cases
  unreached Work/Underway/Clear: rule 1 (isClear) never holds in 14 cases
  unreached Work/Underway/Clear: rule 2 (wasGivenUp) never holds in 14 cases
  paths-needed: 115 crossings, 0 covered, 115 no path checks; keep 1 of 7 paths: given-up-2
  NEEDED      Access: var neighbour (Unasked → Enter): no path checks it where it is used
  NEEDED      Access: var why (Unasked → Enter): no path checks it where it is used
  NEEDED      Access: var due (Unasked → Notice): no path checks it where it is used
  NEEDED      Access: var heardOwnerGaveUp (Unasked, Notice → Unasked, Notice): no path checks it where it is used
  NEEDED      Change: var n (Unchanged → CloseChange): no path checks it where it is used
  NEEDED      Change: var part (Unchanged → Notify, AwaitChange, AwaitDay, CarryOut): no path checks it where it is used
  NEEDED      Change: var works (Unchanged → Notify, AwaitChange): no path checks it where it is used
  NEEDED      Change: var days (Unchanged → Notify): no path checks it where it is used
  NEEDED      Change: var heardWorksStopped (Unchanged, AwaitChange, AwaitDay, CarryOut → Unchanged, AwaitChange, AwaitDay, CarryOut): no path checks it where it is used
  NEEDED      Change: var how (AwaitChange, CarryOut, CarryOutLate → CloseChange): no path checks it where it is used
  NEEDED      Change: var startAt (AwaitChange → AwaitDay): no path checks it where it is used
  NEEDED      Change: var lapseAt (AwaitChange → CarryOut): no path checks it where it is used
  NEEDED      Change: var agreed (AwaitChange → TellPart, CarryOut): no path checks it where it is used
  NEEDED      Counter: var n (Unasked → Close): no path checks it where it is used
  NEEDED      Counter: var notice (Unasked → InTime, Reply): no path checks it where it is used
  NEEDED      Counter: var works (Unasked → Reply): no path checks it where it is used
  NEEDED      Counter: var servedAt (Unasked → InTime): no path checks it where it is used
  NEEDED      Counter: var heardOwnerGaveUp (Unasked, Reply → Unasked, Reply): no path checks it where it is used
  NEEDED      Counter: var state (InTime, Reply, ReplyLate → Close): no path checks it where it is used
  NEEDED      Counter: var why (InTime, Reply, ReplyLate → Close): no path checks it where it is used
  NEEDED      Damage: var n (Unharmed → Disputed, AwaitDecision, Close): no path checks it where it is used
  NEEDED      Damage: var what (Unharmed → Respond, MakeGood, Accept, RespondLate): no path checks it where it is used
  NEEDED      Damage: var heardOwnerGaveUp (Unharmed, Respond, MakeGood, Accept, AwaitDecision → Unharmed, Respond, MakeGood, Accept, AwaitDecision): no path checks it where it is used
  NEEDED      Damage: var remedy (Respond, AwaitDecision, RespondLate → MakeGood): no path checks it where it is used
  NEEDED      Damage: var matter (Respond, MakeGood, Accept, RespondLate, AcceptLate → Disputed): no path checks it where it is used
  NEEDED      Damage: var how (MakeGood, AwaitDecision → Accept, Close): no path checks it where it is used
  NEEDED      Damage: var respondUntil (BeforeRespond → Respond): no path checks it where it is used
  NEEDED      Damage: var acceptUntil (BeforeAccept → Accept): no path checks it where it is used
  NEEDED      DeskNeighbour: var shownBefore (Quiet, Told, Left → Told): no path checks it where it is used
  NEEDED      DeskNeighbour: var shownTo (Quiet, Told, Left → Told, Left): no path checks it where it is used
  NEEDED      DeskNeighbour: var readTo (Told → Quiet, Note): no path checks it where it is used
  NEEDED      DeskNeighbour: var reply (Told → Note): no path checks it where it is used
  NEEDED      DeskOwner: var shownBefore (Quiet, Told, Left → Told): no path checks it where it is used
  NEEDED      DeskOwner: var shownTo (Quiet, Told, Left → Told, Left): no path checks it where it is used
  NEEDED      DeskOwner: var readTo (Told → Quiet, Note): no path checks it where it is used
  NEEDED      DeskOwner: var reply (Told → Note): no path checks it where it is used
  NEEDED      DeskOwner: var to (Told → Note): no path checks it where it is used
  NEEDED      DeskOwner: var who (Told → Note): no path checks it where it is used
  NEEDED      DeskSurveyor: var shownBefore (Quiet, Told, Left → Told): no path checks it where it is used
  NEEDED      DeskSurveyor: var shownTo (Quiet, Told, Left → Told, Left): no path checks it where it is used
  NEEDED      DeskSurveyor: var readTo (Told → Quiet, Note): no path checks it where it is used
  NEEDED      DeskSurveyor: var reply (Told → Note): no path checks it where it is used
  NEEDED      DeskWorkmen: var shownBefore (Quiet, Told, Left → Told): no path checks it where it is used
  NEEDED      DeskWorkmen: var shownTo (Quiet, Told, Left → Told, Left): no path checks it where it is used
  NEEDED      DeskWorkmen: var readTo (Told → Quiet, Note): no path checks it where it is used
  NEEDED      DeskWorkmen: var reply (Told → Note): no path checks it where it is used
  NEEDED      Dispute: var heardOwnerGaveUp (Undisputed, Appoint, Later, TheirSurveyor, OnBehalf, AskAgain, Draft, Concur, Third, AppealTime, Court → Undisputed, Appoint, Later, TheirSurveyor, OnBehalf, AskAgain, Draft, Concur, Third, AppealTime, Court): no path checks it where it is used
  NEEDED      Dispute: var heardNewDispute (Undisputed, Appoint, Later, TheirSurveyor, OnBehalf, AskAgain, Draft, Concur, Third, AppealTime, Court → Undisputed, Appoint, Later, TheirSurveyor, OnBehalf, AskAgain, Draft, Concur, Third, AppealTime, Court): no path checks it where it is used
  NEEDED      Dispute: var n (Undisputed, Appoint, Later, TheirSurveyor, OnBehalf, AskAgain, Draft, Concur, Third, AppealTime, Court → Appoint, TheirSurveyor, OnBehalf, NoteSurveyors, Draft, Concur, Third, ServeAward, CancelAward, MakeFinal, Appealed, Court): no path checks it where it is used
  NEEDED      Dispute: var ref (Undisputed, Appoint, Later, TheirSurveyor, OnBehalf, AskAgain, Draft, Concur, Third, AppealTime, Court → Appoint, Later, TheirSurveyor, OnBehalf, AskAgain, Draft, Concur, Third, Court): no path checks it where it is used
  NEEDED      Dispute: var matter (Undisputed, Appoint, Later, TheirSurveyor, OnBehalf, AskAgain, Draft, Concur, Third, AppealTime, Court → Appoint, TheirSurveyor, Draft, Concur, Third, Court): no path checks it where it is used
  NEEDED      Dispute: var since (Undisputed, Appoint, Later, TheirSurveyor, OnBehalf, AskAgain, Draft, Concur, Third, AppealTime, Court → Appoint, Later, TheirSurveyor, OnBehalf, AskAgain, Draft, Concur, Third): no path checks it where it is used
  NEEDED      Dispute: var note (Undisputed, Appoint, Later, TheirSurveyor, OnBehalf, AskAgain, Draft, Concur, Third, DraftLate, ConcurLate, ThirdLate, AppealTime, Court → Appoint, Draft, Third): no path checks it where it is used
  NEEDED      Dispute: var heardAgreedAfterAll (Appoint, Later, TheirSurveyor, OnBehalf, AskAgain, Draft, Concur, Third → Appoint, Later, TheirSurveyor, OnBehalf, AskAgain, Draft, Concur, Third): no path checks it where it is used
  NEEDED      Dispute: var ours (Appoint → TheirSurveyor, OnBehalf, NoteSurveyors, Draft, Concur, Third, DraftLate): no path checks it where it is used
  NEEDED      Dispute: var theirSurveyorUntil (BeforeTheirSurveyor → TheirSurveyor): no path checks it where it is used
  NEEDED      Dispute: var theirs (TheirSurveyor, OnBehalf, TheirSurveyorLate → NoteSurveyors, Draft, Joint, Concur, Third): no path checks it where it is used
  NEEDED      Dispute: var draftUntil (BeforeDraft → Draft): no path checks it where it is used
  NEEDED      Dispute: var seen (Draft, Third, Court → ServeAward, CancelAward, MakeFinal): no path checks it where it is used
  NEEDED      Dispute: var ruling (Draft, Third, Court → Concur, Third, ServeAward, CancelAward, MakeFinal, Court): no path checks it where it is used
  NEEDED      Dispute: var terms (Draft, Third, Court → Concur, Third, ServeAward, CancelAward, MakeFinal, Court): no path checks it where it is used
  NEEDED      Dispute: var costs (Draft, Third, Court → Concur, Third, ServeAward, CancelAward, MakeFinal, Court): no path checks it where it is used
  NEEDED      Dispute: var startDays (Draft, Third, Court → Concur, Third, ServeAward, CancelAward, MakeFinal, Court): no path checks it where it is used
  NEEDED      Dispute: var concurUntil (BeforeConcur → Concur): no path checks it where it is used
  NEEDED      Dispute: var thirdUntil (BeforeThird → Third): no path checks it where it is used
  NEEDED      Dispute: var appealWhy (Appealed → Court): no path checks it where it is used
  NEEDED      DoorAskAccess: var neighbour (Open → Pass): no path checks it where it is used
  NEEDED      DoorAskAccess: var why (Open → Pass): no path checks it where it is used
  NEEDED      DoorAskAccess: var emergency (Open → Pass): no path checks it where it is used
  NEEDED      DoorChangePlan: var works (Open → Pass): no path checks it where it is used
  NEEDED      DoorChangePlan: var days (Open → Pass): no path checks it where it is used
  NEEDED      DoorCounterNotice: var who (Open → Pass): no path checks it where it is used
  NEEDED      DoorCounterNotice: var notice (Open → Pass): no path checks it where it is used
  NEEDED      DoorCounterNotice: var works (Open → Pass): no path checks it where it is used
  NEEDED      DoorGiveUp: var why (Open → Pass): no path checks it where it is used
  NEEDED      DoorNeighbourAppeals: var who (Open → Pass): no path checks it where it is used
  NEEDED      DoorNeighbourAppeals: var dispute (Open → Pass): no path checks it where it is used
  NEEDED      DoorNeighbourAppeals: var why (Open → Pass): no path checks it where it is used
  NEEDED      DoorOfferTerms: var notice (Open → Pass): no path checks it where it is used
  NEEDED      DoorOfferTerms: var terms (Open → Pass): no path checks it where it is used
  NEEDED      DoorOfferTerms: var early (Open → Pass): no path checks it where it is used
  NEEDED      DoorOwnerAppeals: var dispute (Open → Pass): no path checks it where it is used
  NEEDED      DoorOwnerAppeals: var why (Open → Pass): no path checks it where it is used
  NEEDED      DoorReportDamage: var who (Open → Pass): no path checks it where it is used
  NEEDED      DoorReportDamage: var what (Open → Pass): no path checks it where it is used
  NEEDED      Settlement: var heardOwnerGaveUp (Unnotified, Answer, AwaitCounter, AwaitAward, Sign, Settled → Answer, AwaitCounter, AwaitAward, Sign, Settled): no path checks it where it is used
  NEEDED      Settlement: var heardNewNotice (Unnotified, Answer, AwaitCounter, AwaitAward, Sign, Settled → Answer, AwaitCounter, AwaitAward, Sign, Settled): no path checks it where it is used
  NEEDED      Settlement: var n (Unnotified, Answer, AwaitCounter, AwaitAward, Sign, Settled → Answer, ServeCounter, AwaitCounter, Disputed, AwaitAward, Sign, Settle, Settled): no path checks it where it is used
  NEEDED      Settlement: var works (Unnotified, Answer, AwaitCounter, AwaitAward, Sign, Settled → Answer, Disputed): no path checks it where it is used
  NEEDED      Settlement: var costShare (Unnotified, Answer, AwaitCounter, AwaitAward, Sign, Settled → Answer, Disputed): no path checks it where it is used
  NEEDED      Settlement: var days (Unnotified, Answer, AwaitCounter, AwaitAward, Sign, Settled → Answer, AnswerLate, Disputed, Settle): no path checks it where it is used
  NEEDED      Settlement: var servedAt (Unnotified, Answer, AwaitCounter, AwaitAward, Sign, Settled → Settle): no path checks it where it is used
  NEEDED      Settlement: var answerUntil (BeforeAnswer → Answer): no path checks it where it is used
  NEEDED      Settlement: var matter (Answer, AnswerLate, AwaitAward, Sign → Disputed): no path checks it where it is used
  NEEDED      Settlement: var how (Answer, AnswerLate, AwaitAward, Sign → Settle): no path checks it where it is used
  NEEDED      Settlement: var ruling (Answer, AnswerLate, AwaitAward, Sign → Settle): no path checks it where it is used
  NEEDED      Settlement: var early (Answer, AnswerLate, AwaitAward, Sign → Settle): no path checks it where it is used
  NEEDED      Settlement: var startDays (Answer, AnswerLate, AwaitAward, Sign → Settle): no path checks it where it is used
  NEEDED      Settlement: var awardedAt (Answer, AnswerLate, AwaitAward, Sign → Settle): no path checks it where it is used
  NEEDED      Settlement: var seen (Answer, AnswerLate, AwaitAward, Sign → Settle): no path checks it where it is used
  NEEDED      Settlement: var terms (Answer, AnswerLate, AwaitAward, Sign → Settle): no path checks it where it is used
  NEEDED      Settlement: var extra (Answer, AnswerLate → ServeCounter): no path checks it where it is used
  NEEDED      Settlement: var offer (AwaitAward → Sign): no path checks it where it is used
  NEEDED      Settlement: var offerEarly (AwaitAward → Sign): no path checks it where it is used
  NEEDED      Settlement: var offeredAt (AwaitAward → Settle): no path checks it where it is used
  NEEDED      Work: var startUnderway (BeginUnderway → Kind): no path checks it where it is used
  NEEDED      Work: var heardOwnerGaveUp (Kind, Plan, AwaitSettled, TakeUp, AwaitStart, Begin, Lapsed, Finish, LastReports, Clear → Plan, AwaitSettled, TakeUp, AwaitStart, Begin, Lapsed, Finish, LastReports, Clear): no path checks it where it is used
  NEEDED      Work: var works (Kind → Plan, Serve, AwaitSettled): no path checks it where it is used
  NEEDED      Work: var days (Plan → Serve, Begin, Lapsed): no path checks it where it is used
  NEEDED      Work: var costShare (Plan → Serve): no path checks it where it is used
  NEEDED      Work: var round (Plan → Serve): no path checks it where it is used
  NEEDED      Work: var startAt (AwaitSettled → AwaitStart): no path checks it where it is used
  NEEDED      Work: var lapseAt (AwaitSettled → Begin): no path checks it where it is used
  NEEDED      Work: var agreed (AwaitSettled → TakeUp, TellVersion, Begin, MarkBegun, Finish): no path checks it where it is used
  NEEDED      Work: var choice (TakeUp, Begin, Lapsed, Finish, BeginLate → MarkOver, Outcome): no path checks it where it is used
  branches: 67 decision branches, 0 taken by a path
  BRANCH      Access/Unasked:wasAsked: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Access/Unasked:over: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Access/Notice:over: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Access/Notice:noticeRan: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Change/Unchanged:wasWanted: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Change/Unchanged:over: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Change/AwaitChange:isForbidden: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Change/AwaitChange:isSettled: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Change/AwaitChange:over: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Change/AwaitDay:reopened: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Change/AwaitDay:over: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Change/AwaitDay:dayCame: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Counter/Unasked:wasServed: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Counter/Unasked:over: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Counter/InTime:inTime: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Counter/InTime:tooLate: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Damage/Unharmed:wasReported: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Damage/Unharmed:over: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Damage/AwaitDecision:isOwed: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Damage/AwaitDecision:isNotOwed: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Damage/AwaitDecision:over: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/Undisputed:over: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/Undisputed:hasBegun: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/Later:isAgreed: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/Later:over: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/Later:hasBegun: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/Later:weekPassed: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/AskAgain:isAgreed: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/AskAgain:over: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/AskAgain:hasBegun: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/AskAgain:weekPassed: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/Joint:one: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/Joint:two: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/AppealTime:over: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/AppealTime:hasBegun: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/AppealTime:timeOver: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/Appealed:wasAppealed: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/Appealed:noAppeal: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Settlement/Unnotified:over: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Settlement/Unnotified:wasNotified: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Settlement/AwaitCounter:wasRefused: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Settlement/AwaitCounter:wasAgreed: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Settlement/AwaitCounter:over: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Settlement/AwaitCounter:wasNotified: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Settlement/AwaitAward:wasAwarded: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Settlement/AwaitAward:wereOffered: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Settlement/AwaitAward:over: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Settlement/AwaitAward:wasNotified: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Settlement/Settled:counterStands: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Settlement/Settled:over: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Settlement/Settled:wasNotified: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Share/Write:taken: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Share/Write:written: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Work/AwaitSettled:isForbidden: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Work/AwaitSettled:isSettled: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Work/AwaitSettled:wasGivenUp: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Work/Version:changed: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Work/Version:asPlanned: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Work/AwaitStart:reopened: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Work/AwaitStart:wasGivenUp: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Work/AwaitStart:dayCame: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Work/LastReports:wasGivenUp: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Work/LastReports:reportsIn: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Work/Clear:isClear: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Work/Clear:wasGivenUp: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Work/Outcome:complete: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Work/Outcome:abandoned: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
LAYERS FAILED: a route or rule finding above (ROUTE/RULE lines); the paths did not run
(the paths, run all the same with CHECK_LAYERS=0:)
PASS       given-up-2 (givenUp)
PASS       given-up-3 (givenUp)
PASS       given-up-4 (givenUp)
PASS       given-up-5 (givenUp)
PASS       given-up-6 (givenUp)
PASS       given-up (givenUp)
PASS       no-notice-needed (noNoticeNeeded)
AMBIGUOUS  given-up-2: its checks also pass on given-up-3, given-up-4, given-up-6 (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  given-up-3: its checks also pass on given-up-2, given-up-4, given-up-5, given-up-6, given-up (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  given-up-4: its checks also pass on given-up-2, given-up-3, given-up-5, given-up-6, given-up (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  given-up-5: its checks also pass on given-up-3, given-up-4, given-up-6 (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  given-up-6: its checks also pass on given-up-2, given-up-3, given-up-4, given-up-5, given-up (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  given-up: its checks also pass on given-up-3, given-up-4, given-up-6 (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
(`done`, with the timers it waits for shortened:)
PASS       done (done)
(`not-allowed`, with the timers it waits for shortened:)
```

**Shortened timers.** The library keeps the source's own times, so run as it is, a path that waits prints `NOT ENDED`. The paths above ran in copies whose timers pass at once (only the clock differs):

- the waits pass at once: every path no deadline ends;

To run them again, compile and check the model as a whole (`formalize3/check.sh model.json <work>`), or make a copy by hand: `node formalize3/compiler/short.ts <work> <copy> waits` (or `deadlines`), then the skill's `check.sh <copy>`.

**Paths on which time passes.** `done` waits for `Work/AwaitStart`, `Work/LastReports`. Each ran in a copy in which just these timers pass at once (`node formalize3/compiler/short.ts <work> <copy> <path>`); run on the library as it is, it prints `NOT ENDED`.

**Ends no test path shows:** `notAllowed`. What passes above says nothing of them.

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
COVER   Work/TakeUp: no run of the library sent reopened: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
COVER   Work/AwaitStart: no run of the library sent reopened: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
COVER   Settlement/Answer: no run of the library sent extraRefused: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
COVER   Settlement/Sign: no run of the library sent awardCame: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
COVER   Settlement/Settled: no run of the library sent counterStands: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
COVER   Change/AwaitDay: no run of the library sent reopened: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
COVER   Change/CarryOut: no run of the library sent deadlinePassed, reopened: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
COVER   Change/CarryOutLate: no run of the library sent yearOver: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
EVENT   Settlement/Unnotified: wasGivenUp → the end over: sent as over
EVENT   Settlement/Answer: wasGivenUp → the end over: sent as over
EVENT   Settlement/AwaitCounter: wasGivenUp → the end over: sent as over
EVENT   Settlement/AwaitAward: wasGivenUp → the end over: sent as over
EVENT   Settlement/Sign: wasGivenUp → the end over: sent as over
EVENT   Settlement/Settled: wasGivenUp → the end over: sent as over
EVENT   Counter/Unasked: wasGivenUp → the end over: sent as over
EVENT   Counter/Reply: wasGivenUp → the end over: sent as over
EVENT   Dispute/Undisputed: wasGivenUp → the end over: sent as over
EVENT   Dispute/Appoint: wasGivenUp → the end over: sent as over
EVENT   Dispute/Later: wasGivenUp → the end over: sent as over
EVENT   Dispute/TheirSurveyor: wasGivenUp → the end over: sent as over
EVENT   Dispute/OnBehalf: wasGivenUp → the end over: sent as over
EVENT   Dispute/AskAgain: wasGivenUp → the end over: sent as over
EVENT   Dispute/Draft: wasGivenUp → the end over: sent as over
EVENT   Dispute/Concur: wasGivenUp → the end over: sent as over
EVENT   Dispute/Third: wasGivenUp → the end over: sent as over
EVENT   Dispute/AppealTime: wasGivenUp → the end over: sent as over
EVENT   Dispute/Court: wasGivenUp → the end over: sent as over
EVENT   Damage/Unharmed: wasGivenUp → the end over: sent as over
EVENT   Damage/Respond: wasGivenUp → the end over: sent as over
EVENT   Damage/MakeGood: wasGivenUp → the end over: sent as over
EVENT   Damage/Accept: wasGivenUp → the end over: sent as over
EVENT   Damage/AwaitDecision: wasGivenUp → the end over: sent as over
EVENT   Access/Unasked: wasGivenUp → the end over: sent as over
EVENT   Access/Notice: wasGivenUp → the end over: sent as over
EVENT   Change/Unchanged: wasStopped → the end over: sent as over
EVENT   Change/AwaitChange: wasStopped → the end over: sent as over
EVENT   Change/AwaitDay: wasStopped → the end over: sent as over
EVENT   Change/CarryOut: wasStopped → the end over: sent as over
```

## Acceptance criteria nothing proves

None: each has a check, a judge or a person (MAPPING.md).

## Review

Three readers who did not write the library read the source and every process as generated, each following one kind of thread to its end: what people say (words), what is promised or bounded (bounds), what the work finds or makes (results).

| round | read | sent to the writer | left open | dropped (quote what is not there) |
| --- | --- | --- | --- | --- |
| 1 | bounds | 6 | 5 | 0 |
| 1 | results | 7 | 4 | 0 |
| 1 | words | 7 | 5 | 0 |
| 2 | bounds | 1 | 2 | 0 |
| 2 | results | 2 | 2 | 0 |
| 2 | words | 3 | 0 | 0 |

Sent to the writer:

- high `Work/BeginUnderway`: Only 5 Settlement, 2 Counter, 3 Dispute and 2 Damage instances are ever started. With two neighbours and two changes the 6th notice is never put to anyone, and a 3rd counter notice, 4th dispute or 3rd damage report is never handled. AwaitSettled, AwaitChange, Damage/AwaitDecision or Clear then wait for ever; a no-effect counter also uses up a slot. (it says: "Your neighbour must let you know in writing within 14 days if they consent to your notice, and you must do the same with any counter notice.") Suggested: Start one instance for every entry of workNotices, counters, disputes and damages as it appears, with no fixed number.
- high `Work/BeginUnderway`: Only 2 Access and 2 Change instances are started. On a third access request the neighbour is told to let people in, but surveyors and workmen are never told they may enter. A third change is recorded and then ignored: no notice goes out, the owner is told nothing, and the run can end as done with it dropped. (it says: "Your neighbour must allow surveyors and workmen access to their property during usual working hours to carry out the building works. They must be given 14 days’ notice except in an emergency.") Suggested: Start one Access and one Change instance for every request, with no fixed number.
- medium `Dispute/Court`: startDays is optional in a changed award, and in the third surveyor's form, and is set to 0 when left out. A court that changes only the costs, after an award allowing the start 90 days later, thereby erases that date, and the works may start as soon as the award is final. (it says: "how and when it will be carried out") Suggested: In the changed and thirdDecided events, keep the previous vars.startDays when the form gives none.
- medium `Work/AwaitSettled`: If a dispute is still open when the notice's year ends and is then closed by a signed agreement, startAt is the notice date plus the planned days, so lapseAt is the already past notice date plus 366 days. Begin expires at once and the owner is forced to serve a new notice. (it says: "If a dispute or appeal is still open when the year ends, it runs to its conclusion and the award or court decision governs when the works happen, without forcing a new notice.") Suggested: When a neighbour's settlement was made after the notice's year had ended, by agreement too, count lapseAt from that settlement; do the same in Change/AwaitChange.
- medium `Dispute/AppealTime`: A neighbour's appeal counts only if the typed name equals params.neighbour exactly. With a difference in case or spacing, both sides are told the works wait for the court, but the appeal is ignored and the award becomes final. A misnamed counter notice is likewise rejected in Counter/InTime as served too late. (it says: "You can appeal against an award at a county court within 14 days of receiving it.") Suggested: Compare names by slug, or have the appeal and counter-notice forms offer the names actually given notice and refuse any other.
- low `Settlement/AwaitAward`: wereOffered and Sign/awardCame treat any award entry of the latest dispute as an award, including one the county court has cancelled. While the surveyors make the new award, terms the owner puts in writing are silently ignored. (it says: "a written agreement reached before the award ends the dispute, and the works go ahead on those terms") Suggested: Have Dispute mark the award as cancelled when the court cancels it, and leave cancelled awards out of both conditions.
- critical `Dispute/Draft, Dispute/Concur, Dispute/Third, Dispute/Court`: In a dispute about a notice, the surveyors, the third surveyor and the court are shown only `matter` (for example "The neighbour did not answer the notice within 14 days.") and any counter notices. The planned works, the planned start and the cost share asked for are in `workNotices` but never reach them, so they rule on the work and who pays without having seen it. (it says: "This is a legal document which says: ⏎ - what work should happen ⏎ - how and when it will be carried out ⏎ - who will pay for which part and how much will be paid (including surveyor’s fees)") Suggested: Put the works, days and costShare of `workNotices` entry `params.ref` into the messages of Draft, Concur, Third and Court.
- high `Work/Begin, Work/MarkBegun, Work/Finish`: These states use `vars.works`, the original plan, and never the settled terms. After an award allowing only a changed version that the owner takes up, workmen are told "The works may be carried out:" followed by the disallowed plan. An award's how-and-when conditions, and counter-notice works the owner consented to through the door form, never reach the workmen at all. (it says: "what work should happen") Suggested: At AwaitSettled, build the works to be carried out from the current settlements' terms plus the agreed counter-notice works, and use that text in TakeUp's sequel, Begin, MarkBegun and Finish.
- high `Work/BeginUnderway`: Only 5 Settlement, 3 Dispute and 2 each of Counter, Damage, Access and Change instances exist, so later records are never taken up. With two neighbours a second change needs a sixth Settlement; a third damage report or counter notice gets no answer and the run can never clear. A third access notice tells the neighbour that workmen will come, but the workmen are never told they may enter. (it says: "protect your neighbour’s property from damage caused by the works, and fix or pay for any damage that is caused") Suggested: Start an instance for every entry as it is written, or refuse the further entry at its door and tell whoever filed it.
- medium `Dispute/Court`: AppealTime moves to Court on the first appeal and passes only that appellant's reason. If the other side also appeals within the 14 days, both sides are told the works wait for the court, but the court never sees the second appeal and the award can be made final without it being heard. (it says: "You need to file an appellant’s notice in a county court, explaining why you’re appealing.") Suggested: Have Court's message list every appeal from `facts/appeals.json` filed in time against this award.
- low `Dispute/ServeAward`: The award served on both sides omits `startDays`, although the surveyors set it and Concur, Third and the settlement's start date use it. Both sides must decide whether to appeal without being shown when the works may start. (it says: "how and when it will be carried out") Suggested: Add the start, in days after the award is final, to the ServeAward and MakeFinal notices.
- low `Settlement/Answering`: On consent, `terms` is `params.works` alone, so the settlement record and the "Settled with" notices drop the cost share the neighbour was asked to pay and consented to. No record of the agreement then says who pays. (it says: "Your neighbour may have to meet a share of the cost if the work needs to be done because of defects or lack of repair.") Suggested: When `costShare` is not empty, include it in the terms set on `consented` and `countered`.
- low `Dispute/NoteSurveyors`: Who is appointed is told to the surveyors and the neighbour, not to the owner. The owner never learns which surveyor the neighbour chose to act against theirs. (it says: "You can appoint a surveyor together or each appoint your own.") Suggested: Add an owner notice naming the appointed surveyors to NoteSurveyors' writes.
- critical `Settlement/Disputing/Disputed`: A notice dispute's `matter` is only why it started ("The neighbour refused consent", or did not answer), and the Draft, Concur, Third and Court messages add only counter notices. The surveyors and the court are never told the planned works, the planned date or the cost share asked, yet must decide what work happens and who pays. (it says: "what work should happen") Suggested: Put the notice's works, planned days and cost share into the `matter` that Disputed writes, or into those four messages.
- critical `Work/Underway/MarkBegun`: Begin, MarkBegun and Finish use the original `vars.works`. After an award that allows only a changed version and is taken up, or after agreed terms or agreed counter-notice works, the workmen are told the original plan "may be carried out" and every neighbour is told it has begun. A neighbour who consented to the plan never hears it changed. (it says: "what work should happen") Suggested: Build the text for Begin, MarkBegun and Finish from the settlements' terms plus agreed counter-notice works, and tell every neighbour and the workmen when a changed version is taken up.
- high `DoorNeighbourAppeals/Open`: The appeal, counter-notice and damage doors take `who` and the number as free input with no check. A name typed differently or a wrong number makes AppealTime ignore a timely appeal while the owner is told the works wait for the court, and Counter/InTime calls a timely counter notice out of time. Nothing tells the neighbour to file again. (it says: "You can appeal against an award at a county court within 14 days of receiving it.") Suggested: Accept these forms only when `who` matches a notified neighbour and the number is that neighbour's notice or dispute, with a message saying what to enter (and check the owner's appeal number likewise).
- high `Work/BeginUnderway`: Only 2 Damage, 2 Access, 2 Change, 2 Counter, 3 Dispute and 5 Settlement instances exist. A third damage report, access notice, change request or counter notice is accepted by its door or form and then read by nobody: the owner is never asked, and Clear or AwaitSettled can wait forever on it. With two neighbours, a second change after a renewed notice, or a third set of notices, leaves a neighbour with a notice and no answer form. (it says: "fix or pay for any damage that is caused") Suggested: Start an instance for every entry written to these facts, or refuse the entry at its door and tell the person.
- high `Dispute/Appointing/NoteSurveyors`: Only the surveyors and the neighbour are told who was appointed. The owner never learns whether the neighbour accepted the joint surveyor or appointed their own, or who that is, although it decides how the award is made and what fees are paid. (it says: "You can appoint a surveyor together or each appoint your own.") Suggested: Add an owner notice in NoteSurveyors naming the appointed surveyors and for whom each acts.
- medium `Settlement/Disputing/AwaitAward`: `wereOffered` and Sign's `awardCame` treat any entry in `awards`, including one the court has cancelled or one not yet final, as the award. After a cancellation the owner can never put agreed terms to the neighbour: the offer is silently ignored while the surveyors write the new award. (it says: "a written agreement reached before the award ends the dispute") Suggested: Have the court's cancellation mark the award as cancelled and let offers through then, and tell the owner when an offer comes too late.
- medium `Dispute/Court`: On `changed`, a court that leaves `startDays` blank, as the form allows, overwrites the award's start delay with 0. The works may then start as soon as the award is final, earlier than the surveyors set. (it says: "then start, no earlier than the date the award sets") Suggested: Keep `vars.startDays` when the court gives none.
- high `Dispute/Undisputed`: One Dispute instance now serves every dispute of its neighbour and lane, but `heardAgreedAfterAll` is set to true by the first `isAgreed` and never cleared, and every `isAgreed` requires `!has(vars.heardAgreedAfterAll)`. In a later dispute in that lane (a refused counter notice after an agreement, a renewed notice, a second change), a signed agreement no longer ends it: the surveyors are still asked to draft, and an award is served and can be appealed although Settlement has recorded the agreement and told them no award is needed. (it says: "Any agreement you reach should be in writing.") Suggested: Remove the `!has(vars.heardAgreedAfterAll)` guard from every `isAgreed` (the test `at >= vars.since` already ties the agreement to the current dispute).
- medium `Counter/Unasked`: Counter now takes one neighbour's counter notices one after another, but `replyUntil` still runs from when each was served. If two are served close together and the first uses its 14 days, the second's deadline has already passed when it is reached. The owner is never shown it, yet the record and the neighbour are told "The owner did not answer within 14 days." and it goes to the surveyors. (it says: "Your neighbour must let you know in writing within 14 days if they consent to your notice, and you must do the same with any counter notice.") Suggested: Show the owner every counter notice when it is served: take each in its own instance, or count a queued one's 14 days from when it is put to the owner and tell the owner of it at service.
- low `Damage/Unharmed`: A neighbour's second damage report waits silently while the first is open, which with surveyors and an appeal can take months. The owner is not told of the further damage until then, and the neighbour is not told that it is queued. (it says: "protect your neighbour’s property from damage caused by the works, and fix or pay for any damage that is caused") Suggested: Have DoorReportDamage write the owner a notice of each report as it is filed, and tell the neighbour that reports are taken one after another.
- medium `Dispute/Appointing and Dispute/Awarding (isAgreed)`: Dispute now serves one dispute after another, but `heardAgreedAfterAll` is never cleared and every `isAgreed` requires `!has(...)`. After one agreed dispute, a later one in the same lane (refused counter notice, renewed notice, next change) ignores the signed agreement: the surveyors are told no award is needed, yet the parties are still asked to appoint and an award is still drafted and served. (it says: "a written agreement reached before the award ends the dispute") Suggested: Drop `!has(vars.heardAgreedAfterAll)` from the `isAgreed` conditions, since `at >= vars.since` already limits them to the current dispute.
- medium `DoorReportDamage/Pass (with Damage/Unharmed)`: One Damage instance per neighbour takes reports one at a time, and the door tells nobody of an accepted report. A second report made while the first is in MakeGood, a dispute or an appeal is not shown to the owner until the first closes, which can take months, and the neighbour gets no word either. (it says: "fix or pay for any damage that is caused") Suggested: Have the door, on accepting a report, notify the owner of what was reported and the neighbour that it was received.
- low `DoorCounterNotice/Pass (with Counter/Unasked)`: A neighbour's second counter notice waits until the first is answered, while its `replyUntil` already runs from service and the owner is told nothing of it. If the first is answered late or left to expire, the owner gets only a fraction of the 14 days for the second before it is recorded as not answered. (it says: "you must do the same with any counter notice") Suggested: Have the door tell the owner of each accepted counter notice and the date by which it must be answered.

What the last round sent back was then checked by code only.

Open, each worth an issue:

- medium `Dispute/Draft`: When a neighbour has consented and only a refused counter notice goes to the surveyors, the ruling choices still speak of the whole work ("none: the work is not allowed"). A surveyor who rejects the additional works with "none" replaces the consented settlement with ruling none. Work/AwaitSettled or Version then ends the planned work as not allowed, or asks the owner to take up a changed version. (it says: "serve a counter notice requesting additional works be done at the same time") Suggested: Mark such a dispute as being about the additional works only, keep the consented works settled whatever the ruling, and word the ruling choices in Draft, Third and Court to match.
- medium `Change/CarryOut`: The owner is asked only when the changed part is done or dropped, and the lapse timer runs until that answer. A part begun within the year but finished after it is recorded as "its notice has lapsed; it needs a new one", and everybody is told so. (it says: "if the works have not begun within a year of the notice, it has lapsed, along with the consent given to it") Suggested: Ask first when the changed part begins, apply lapseAt only until then, and then ask when it is done.
- medium `Work/Clear`: The 14 days for reporting damage run from the main works' Finish, even while a change is still to be built. If the change is carried out after those days, Clear passes as soon as it is closed, and the run ends as done before a neighbour can report damage the changed part caused. (it says: "protect your neighbour’s property from damage caused by the works, and fix or pay for any damage that is caused") Suggested: Wait for every change to close before MarkOver and LastReports, or give a new 14-day window after the last change is carried out.
- low `Dispute/Appointing`: A damage dispute always asks for surveyors to be appointed afresh, even when surveyors are already appointed between the owner and that neighbour. The damage waits on a second round of appointment. (it says: "that is a dispute for the surveyors, appointed then if none are already, and their award settles it") Suggested: When appointments for this neighbour exist, take those surveyors and go straight to Awarding.
- low `Access/Enter`: The access form opens as soon as any notice is given, and Access/Enter tells workmen they may enter after 14 days, or at once in an emergency, without checking that the works have been consented to, awarded or begun. Workmen can be sent in while the neighbour's dispute is still open. (it says: "Your neighbour must allow surveyors and workmen access to their property during usual working hours to carry out the building works.") Suggested: Tell workmen they may enter only once the works have begun; before that, pass the access on to surveyors only.
- medium `Settlement/Sign`: When the neighbour says no to the owner's written terms, declines the form or lets 14 days pass, the machine returns to AwaitAward and writes nothing. The owner is never told that the offer failed, and may believe the dispute is still ending by agreement. (it says: "Any agreement you reach should be in writing.") Suggested: On notSigned and unsigned, write a notice to the owner that the terms were not signed and the surveyors go on.
- medium `Dispute/Court → Awarding`: On `cancel` the process goes straight to Awarding and writes no notice. Neither side is told that the award they were served is cancelled or why, and they hear nothing until a new award arrives, which may be months later. Suggested: Add a state after `cancelled` that tells the owner and the neighbour the award is cancelled, the court's reason, and that the surveyors will make a new one.
- medium `Dispute/Third`: No step has the two surveyors select a third, and no record names who it is, yet the third surveyor is told "ours and theirs selected you as third surveyor". The run reports a selection that never happened, and neither party is told who decides. Suggested: Add a step in which the two surveyors name the third, record the name, tell both parties, and address Third to that person.
- medium `Change/AwaitChange, Change/CloseChange`: Workmen are told of the main works only. When a changed part is consented to or awarded, refused or lapsed, nothing is written to them: CloseChange tells just the owner and neighbours, so those doing the work never learn what extra or different work may, or may not, be built. (it says: "what work should happen") Suggested: Tell the workmen the settled terms when the changed part may start, and what became of it at CloseChange.
- medium `Dispute/Court`: On `cancelled` the dispute goes straight back to Awarding and only the surveyor is asked again. Neither owner nor neighbour is told the court decided, that the award is cancelled or why, so both go on waiting on an appeal that is over. (it says: "Cancelled: the surveyors make a new award") Suggested: Before returning to Awarding, write notices to the owner and the neighbour with the court's decision and reason.
- medium `Dispute/AppealTime`: Only the first appeal is taken into `appealWhy`. If both sides appeal, the second appellant's grounds never reach the court, which decides once and makes the award final. (it says: "You need to file an appellant’s notice in a county court, explaining why you’re appealing.") Suggested: Show the Court every appeal filed against this award, including one filed while the court form is open.
- medium `Damage/Respond`: When the owner accepts the damage and says what they will do, the neighbour is told nothing: the remedy is shown only to the owner. The neighbour hears only after MakeGood is answered, which has no time limit. (it says: "fix or pay for any damage that is caused") Suggested: On `accepted`, write a neighbour notice that the owner accepts and what they will do.
- medium `Work/Underway/Lapsed`: When the year runs out, only the owner is told that the notice and consents have lapsed. Neighbours who were told the matter was settled and the workmen hear nothing unless the owner later answers, and a new notice does not say the old one lapsed. (it says: "it has lapsed, along with the consent given to it") Suggested: On the lapse, write notices to every neighbour and the workmen before asking the owner.
- medium `Change/AwaitChange`: The workmen are never told about a changed part: not that it must wait, not that it is now consented or awarded and on what terms, and CloseChange tells only the owner and neighbours whether it was dropped, forbidden or lapsed. Their only instruction remains the original works. (it says: "Work beyond what was notified and then agreed or awarded needs a new notice and a new written consent or award before it starts.") Suggested: Send the workmen a notice when a change is raised, when it is settled (with its terms) and when it closes.
- medium `Counter/Unasked`: A neighbour's counter notices are now taken one at a time, while `replyUntil` still runs from the day each was served, and the owner learns of a counter notice only from the Reply form. If a second one is served (for example through the answer to the notice and again through the door) while the first is unanswered, the owner is not shown it until the first closes, so it can expire almost at once and be recorded as "The owner did not answer within 14 days." (it says: "Your neighbour must let you know in writing within 14 days if they consent to your notice, and you must do the same with any counter notice.") Suggested: Tell the owner of each counter notice and its deadline as soon as it is served, with a form that can be answered then, or handle each counter notice independently.
- low `Damage/Unharmed`: A neighbour's damage reports are now handled one after another, and a report itself tells the owner nothing. A second report made while the first is in dispute, award or appeal is not put to the owner for as long as that lasts, possibly months. (it says: "protect your neighbour’s property from damage caused by the works, and fix or pay for any damage that is caused") Suggested: Tell the owner of every damage report when it is made, or handle each report independently.
- medium `Settlement/Settle`: A reopened notice overwrites `settlements[n]`. After an agreement or award on the plan, a refused counter notice leads to a new award or agreement that may cover only the counter works, and `agreed` in Work and Change is built from that latest record alone. The earlier conditions or changed-version limit then drop out, so workmen and neighbours can be told the original plan may be built; the surveyors in the second dispute are never shown the earlier terms either. (it says: "what work should happen") Suggested: When a settled notice is reopened, carry the earlier ruling and terms into the new dispute's matter and keep them, including a `part` limit, alongside the new terms in the settlement record.
- low `Work/Finish`: `agreed` is fixed before the works begin, and Finish does not react to a counter notice. With an early start agreed, a neighbour can serve one within the month after the works have begun; if the owner consents, the neighbour is told the works are done at the same time, but the workmen are never told of them. (it says: "serve a counter notice requesting additional works be done at the same time") Suggested: Have a counter answer of `agreed` that arrives after the works have begun send the workmen a notice of the additional works.

## Findings

- untested `cover:Work/TakeUp`: no run of the library sent reopened: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
- untested `cover:Work/AwaitStart`: no run of the library sent reopened: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
- untested `cover:Settlement/Answer`: no run of the library sent extraRefused: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
- untested `cover:Settlement/Sign`: no run of the library sent awardCame: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
- untested `cover:Settlement/Settled`: no run of the library sent counterStands: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
- untested `cover:Change/AwaitDay`: no run of the library sent reopened: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
- untested `cover:Change/CarryOut`: no run of the library sent deadlinePassed, reopened: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
- untested `cover:Change/CarryOutLate`: no run of the library sent yearOver: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
- unchecked `needed:Access`: var neighbour (Unasked → Enter): no path checks it where it is used
- unchecked `needed:Access`: var why (Unasked → Enter): no path checks it where it is used
- unchecked `needed:Access`: var due (Unasked → Notice): no path checks it where it is used
- unchecked `needed:Access`: var heardOwnerGaveUp (Unasked, Notice → Unasked, Notice): no path checks it where it is used
- unchecked `needed:Change`: var n (Unchanged → CloseChange): no path checks it where it is used
- unchecked `needed:Change`: var part (Unchanged → Notify, AwaitChange, AwaitDay, CarryOut): no path checks it where it is used
- unchecked `needed:Change`: var works (Unchanged → Notify, AwaitChange): no path checks it where it is used
- unchecked `needed:Change`: var days (Unchanged → Notify): no path checks it where it is used
- unchecked `needed:Change`: var heardWorksStopped (Unchanged, AwaitChange, AwaitDay, CarryOut → Unchanged, AwaitChange, AwaitDay, CarryOut): no path checks it where it is used
- unchecked `needed:Change`: var how (AwaitChange, CarryOut, CarryOutLate → CloseChange): no path checks it where it is used
- unchecked `needed:Change`: var startAt (AwaitChange → AwaitDay): no path checks it where it is used
- unchecked `needed:Change`: var lapseAt (AwaitChange → CarryOut): no path checks it where it is used
- unchecked `needed:Change`: var agreed (AwaitChange → TellPart, CarryOut): no path checks it where it is used
- unchecked `needed:Counter`: var n (Unasked → Close): no path checks it where it is used
- unchecked `needed:Counter`: var notice (Unasked → InTime, Reply): no path checks it where it is used
- unchecked `needed:Counter`: var works (Unasked → Reply): no path checks it where it is used
- unchecked `needed:Counter`: var servedAt (Unasked → InTime): no path checks it where it is used
- unchecked `needed:Counter`: var heardOwnerGaveUp (Unasked, Reply → Unasked, Reply): no path checks it where it is used
- unchecked `needed:Counter`: var state (InTime, Reply, ReplyLate → Close): no path checks it where it is used
- unchecked `needed:Counter`: var why (InTime, Reply, ReplyLate → Close): no path checks it where it is used
- unchecked `needed:Damage`: var n (Unharmed → Disputed, AwaitDecision, Close): no path checks it where it is used
- unchecked `needed:Damage`: var what (Unharmed → Respond, MakeGood, Accept, RespondLate): no path checks it where it is used
- unchecked `needed:Damage`: var heardOwnerGaveUp (Unharmed, Respond, MakeGood, Accept, AwaitDecision → Unharmed, Respond, MakeGood, Accept, AwaitDecision): no path checks it where it is used
- unchecked `needed:Damage`: var remedy (Respond, AwaitDecision, RespondLate → MakeGood): no path checks it where it is used
- unchecked `needed:Damage`: var matter (Respond, MakeGood, Accept, RespondLate, AcceptLate → Disputed): no path checks it where it is used
- unchecked `needed:Damage`: var how (MakeGood, AwaitDecision → Accept, Close): no path checks it where it is used
- unchecked `needed:Damage`: var respondUntil (BeforeRespond → Respond): no path checks it where it is used
- unchecked `needed:Damage`: var acceptUntil (BeforeAccept → Accept): no path checks it where it is used
- unchecked `needed:DeskNeighbour`: var shownBefore (Quiet, Told, Left → Told): no path checks it where it is used
- unchecked `needed:DeskNeighbour`: var shownTo (Quiet, Told, Left → Told, Left): no path checks it where it is used
- unchecked `needed:DeskNeighbour`: var readTo (Told → Quiet, Note): no path checks it where it is used
- unchecked `needed:DeskNeighbour`: var reply (Told → Note): no path checks it where it is used
- unchecked `needed:DeskOwner`: var shownBefore (Quiet, Told, Left → Told): no path checks it where it is used
- unchecked `needed:DeskOwner`: var shownTo (Quiet, Told, Left → Told, Left): no path checks it where it is used
- unchecked `needed:DeskOwner`: var readTo (Told → Quiet, Note): no path checks it where it is used
- unchecked `needed:DeskOwner`: var reply (Told → Note): no path checks it where it is used
- unchecked `needed:DeskOwner`: var to (Told → Note): no path checks it where it is used
- unchecked `needed:DeskOwner`: var who (Told → Note): no path checks it where it is used
- unchecked `needed:DeskSurveyor`: var shownBefore (Quiet, Told, Left → Told): no path checks it where it is used
- unchecked `needed:DeskSurveyor`: var shownTo (Quiet, Told, Left → Told, Left): no path checks it where it is used
- unchecked `needed:DeskSurveyor`: var readTo (Told → Quiet, Note): no path checks it where it is used
- unchecked `needed:DeskSurveyor`: var reply (Told → Note): no path checks it where it is used
- unchecked `needed:DeskWorkmen`: var shownBefore (Quiet, Told, Left → Told): no path checks it where it is used
- unchecked `needed:DeskWorkmen`: var shownTo (Quiet, Told, Left → Told, Left): no path checks it where it is used
- unchecked `needed:DeskWorkmen`: var readTo (Told → Quiet, Note): no path checks it where it is used
- unchecked `needed:DeskWorkmen`: var reply (Told → Note): no path checks it where it is used
- unchecked `needed:Dispute`: var heardOwnerGaveUp (Undisputed, Appoint, Later, TheirSurveyor, OnBehalf, AskAgain, Draft, Concur, Third, AppealTime, Court → Undisputed, Appoint, Later, TheirSurveyor, OnBehalf, AskAgain, Draft, Concur, Third, AppealTime, Court): no path checks it where it is used
- unchecked `needed:Dispute`: var heardNewDispute (Undisputed, Appoint, Later, TheirSurveyor, OnBehalf, AskAgain, Draft, Concur, Third, AppealTime, Court → Undisputed, Appoint, Later, TheirSurveyor, OnBehalf, AskAgain, Draft, Concur, Third, AppealTime, Court): no path checks it where it is used
- unchecked `needed:Dispute`: var n (Undisputed, Appoint, Later, TheirSurveyor, OnBehalf, AskAgain, Draft, Concur, Third, AppealTime, Court → Appoint, TheirSurveyor, OnBehalf, NoteSurveyors, Draft, Concur, Third, ServeAward, CancelAward, MakeFinal, Appealed, Court): no path checks it where it is used
- unchecked `needed:Dispute`: var ref (Undisputed, Appoint, Later, TheirSurveyor, OnBehalf, AskAgain, Draft, Concur, Third, AppealTime, Court → Appoint, Later, TheirSurveyor, OnBehalf, AskAgain, Draft, Concur, Third, Court): no path checks it where it is used
- unchecked `needed:Dispute`: var matter (Undisputed, Appoint, Later, TheirSurveyor, OnBehalf, AskAgain, Draft, Concur, Third, AppealTime, Court → Appoint, TheirSurveyor, Draft, Concur, Third, Court): no path checks it where it is used
- unchecked `needed:Dispute`: var since (Undisputed, Appoint, Later, TheirSurveyor, OnBehalf, AskAgain, Draft, Concur, Third, AppealTime, Court → Appoint, Later, TheirSurveyor, OnBehalf, AskAgain, Draft, Concur, Third): no path checks it where it is used
- unchecked `needed:Dispute`: var note (Undisputed, Appoint, Later, TheirSurveyor, OnBehalf, AskAgain, Draft, Concur, Third, DraftLate, ConcurLate, ThirdLate, AppealTime, Court → Appoint, Draft, Third): no path checks it where it is used
- unchecked `needed:Dispute`: var heardAgreedAfterAll (Appoint, Later, TheirSurveyor, OnBehalf, AskAgain, Draft, Concur, Third → Appoint, Later, TheirSurveyor, OnBehalf, AskAgain, Draft, Concur, Third): no path checks it where it is used
- unchecked `needed:Dispute`: var ours (Appoint → TheirSurveyor, OnBehalf, NoteSurveyors, Draft, Concur, Third, DraftLate): no path checks it where it is used
- unchecked `needed:Dispute`: var theirSurveyorUntil (BeforeTheirSurveyor → TheirSurveyor): no path checks it where it is used
- unchecked `needed:Dispute`: var theirs (TheirSurveyor, OnBehalf, TheirSurveyorLate → NoteSurveyors, Draft, Joint, Concur, Third): no path checks it where it is used
- unchecked `needed:Dispute`: var draftUntil (BeforeDraft → Draft): no path checks it where it is used
- unchecked `needed:Dispute`: var seen (Draft, Third, Court → ServeAward, CancelAward, MakeFinal): no path checks it where it is used
- unchecked `needed:Dispute`: var ruling (Draft, Third, Court → Concur, Third, ServeAward, CancelAward, MakeFinal, Court): no path checks it where it is used
- unchecked `needed:Dispute`: var terms (Draft, Third, Court → Concur, Third, ServeAward, CancelAward, MakeFinal, Court): no path checks it where it is used
- unchecked `needed:Dispute`: var costs (Draft, Third, Court → Concur, Third, ServeAward, CancelAward, MakeFinal, Court): no path checks it where it is used
- unchecked `needed:Dispute`: var startDays (Draft, Third, Court → Concur, Third, ServeAward, CancelAward, MakeFinal, Court): no path checks it where it is used
- unchecked `needed:Dispute`: var concurUntil (BeforeConcur → Concur): no path checks it where it is used
- unchecked `needed:Dispute`: var thirdUntil (BeforeThird → Third): no path checks it where it is used
- unchecked `needed:Dispute`: var appealWhy (Appealed → Court): no path checks it where it is used
- unchecked `needed:DoorAskAccess`: var neighbour (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorAskAccess`: var why (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorAskAccess`: var emergency (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorChangePlan`: var works (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorChangePlan`: var days (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorCounterNotice`: var who (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorCounterNotice`: var notice (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorCounterNotice`: var works (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorGiveUp`: var why (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorNeighbourAppeals`: var who (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorNeighbourAppeals`: var dispute (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorNeighbourAppeals`: var why (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorOfferTerms`: var notice (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorOfferTerms`: var terms (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorOfferTerms`: var early (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorOwnerAppeals`: var dispute (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorOwnerAppeals`: var why (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorReportDamage`: var who (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorReportDamage`: var what (Open → Pass): no path checks it where it is used
- unchecked `needed:Settlement`: var heardOwnerGaveUp (Unnotified, Answer, AwaitCounter, AwaitAward, Sign, Settled → Answer, AwaitCounter, AwaitAward, Sign, Settled): no path checks it where it is used
- unchecked `needed:Settlement`: var heardNewNotice (Unnotified, Answer, AwaitCounter, AwaitAward, Sign, Settled → Answer, AwaitCounter, AwaitAward, Sign, Settled): no path checks it where it is used
- unchecked `needed:Settlement`: var n (Unnotified, Answer, AwaitCounter, AwaitAward, Sign, Settled → Answer, ServeCounter, AwaitCounter, Disputed, AwaitAward, Sign, Settle, Settled): no path checks it where it is used
- unchecked `needed:Settlement`: var works (Unnotified, Answer, AwaitCounter, AwaitAward, Sign, Settled → Answer, Disputed): no path checks it where it is used
- unchecked `needed:Settlement`: var costShare (Unnotified, Answer, AwaitCounter, AwaitAward, Sign, Settled → Answer, Disputed): no path checks it where it is used
- unchecked `needed:Settlement`: var days (Unnotified, Answer, AwaitCounter, AwaitAward, Sign, Settled → Answer, AnswerLate, Disputed, Settle): no path checks it where it is used
- unchecked `needed:Settlement`: var servedAt (Unnotified, Answer, AwaitCounter, AwaitAward, Sign, Settled → Settle): no path checks it where it is used
- unchecked `needed:Settlement`: var answerUntil (BeforeAnswer → Answer): no path checks it where it is used
- unchecked `needed:Settlement`: var matter (Answer, AnswerLate, AwaitAward, Sign → Disputed): no path checks it where it is used
- unchecked `needed:Settlement`: var how (Answer, AnswerLate, AwaitAward, Sign → Settle): no path checks it where it is used
- unchecked `needed:Settlement`: var ruling (Answer, AnswerLate, AwaitAward, Sign → Settle): no path checks it where it is used
- unchecked `needed:Settlement`: var early (Answer, AnswerLate, AwaitAward, Sign → Settle): no path checks it where it is used
- unchecked `needed:Settlement`: var startDays (Answer, AnswerLate, AwaitAward, Sign → Settle): no path checks it where it is used
- unchecked `needed:Settlement`: var awardedAt (Answer, AnswerLate, AwaitAward, Sign → Settle): no path checks it where it is used
- unchecked `needed:Settlement`: var seen (Answer, AnswerLate, AwaitAward, Sign → Settle): no path checks it where it is used
- unchecked `needed:Settlement`: var terms (Answer, AnswerLate, AwaitAward, Sign → Settle): no path checks it where it is used
- unchecked `needed:Settlement`: var extra (Answer, AnswerLate → ServeCounter): no path checks it where it is used
- unchecked `needed:Settlement`: var offer (AwaitAward → Sign): no path checks it where it is used
- unchecked `needed:Settlement`: var offerEarly (AwaitAward → Sign): no path checks it where it is used
- unchecked `needed:Settlement`: var offeredAt (AwaitAward → Settle): no path checks it where it is used
- unchecked `needed:Work`: var startUnderway (BeginUnderway → Kind): no path checks it where it is used
- unchecked `needed:Work`: var heardOwnerGaveUp (Kind, Plan, AwaitSettled, TakeUp, AwaitStart, Begin, Lapsed, Finish, LastReports, Clear → Plan, AwaitSettled, TakeUp, AwaitStart, Begin, Lapsed, Finish, LastReports, Clear): no path checks it where it is used
- unchecked `needed:Work`: var works (Kind → Plan, Serve, AwaitSettled): no path checks it where it is used
- unchecked `needed:Work`: var days (Plan → Serve, Begin, Lapsed): no path checks it where it is used
- unchecked `needed:Work`: var costShare (Plan → Serve): no path checks it where it is used
- unchecked `needed:Work`: var round (Plan → Serve): no path checks it where it is used
- unchecked `needed:Work`: var startAt (AwaitSettled → AwaitStart): no path checks it where it is used
- unchecked `needed:Work`: var lapseAt (AwaitSettled → Begin): no path checks it where it is used
- unchecked `needed:Work`: var agreed (AwaitSettled → TakeUp, TellVersion, Begin, MarkBegun, Finish): no path checks it where it is used
- unchecked `needed:Work`: var choice (TakeUp, Begin, Lapsed, Finish, BeginLate → MarkOver, Outcome): no path checks it where it is used

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `no-notice-needed` | `noNoticeNeeded` | ends noNoticeNeeded, with Work side by side; 2 answers (speculative) |
| `given-up` | `givenUp` | ends givenUp, with Work, Settlement, Dispute, Counter side by side; 18 answers (speculative) |
| `given-up-2` | `givenUp` | ends givenUp, with Work, Settlement, Dispute side by side; 15 answers (speculative) |
| `given-up-3` | `givenUp` | ends givenUp, with Work side by side; 3 answers (speculative) |
| `given-up-4` | `givenUp` | ends givenUp, with Work side by side; 3 answers (speculative) |
| `given-up-5` | `givenUp` | ends givenUp, with Work side by side; 4 answers (speculative) |
| `given-up-6` | `givenUp` | ends givenUp, with Work side by side; 4 answers (speculative) |
| `done` | `done` | ends done, with Work, Settlement side by side; 22 answers (speculative) |
| `not-allowed` | `notAllowed` | ends notAllowed, with Work, Settlement, Dispute, Counter side by side; 28 answers (speculative) |

Speculative paths dropped after the run (a child's own route, a child stopping short or failing: the replay does not follow children, so such a path is kept only when it passes):

```
not-allowed: NOT ENDED  not-allowed (expected notAllowed; it waits on a form: form told (root.1/Told/told) is open and the path has no answer left for it;form told (root.2/Told/told) is open and the path has no answer left for it;form told (root.3/Told/told) is open and the path has no answer left for it)
```

Notes:
- the walks stopped after 52: out of time
- 52 walks on the engine, 39 with the clock going on: 51 came to an end, 9 are kept as paths

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `i1` | The neighbour has not answered 14 days after the notice, then serves a counter notice on day 20, still within the month. Has the dispute already started, or does the counter notice still count? | Both hold. No written consent within 14 days means the dispute has started. A counter notice served on day 20 is still in time and counts: the owner must answer it in writing within 14 days, and its works are settled with the rest, by written agreement or by the award. The dispute ends early only if the two agree in writing on everything in issue. A counter notice served after the month has no effect as a counter notice. That the two run together is practice, not text. | fact | Settlement/Answer (silent), CounterNotice, Counter/InTime, Counter/Reply; Settlement/Sign |
| `i2` | The neighbour serves a counter notice asking for additional works, and the owner refuses it or says nothing for 14 days. What happens next? | A written consent agrees the counter notice's works, and they are done at the same time. Refusal, or no written consent within 14 days, puts the counter notice's works into dispute resolution, to be decided by the surveyors along with anything else still open. That refusal or silence here leads to a dispute is practice (and the Party Wall etc. Act 1996), not stated in the text. | fact | Counter/Reply, Counter/Close; counterRefused in Settlement |
| `i3` | The wall is shared with two neighbouring owners: one consents in writing, the other refuses. May any work start? | Each affected neighbour gets their own notice and is settled separately, by written consent or by award. One neighbour's consent does not bind the other. Work on the shared wall or affecting both starts only when every affected neighbour is settled. This is practice. | fact | Work/Serve (one notice each), Settlement for each notice; mainSettled |
| `i4` | The neighbour consents in writing one week after the notice. May the owner start at once, or must they wait until 2 months after the notice? | Normally they wait until the planned start, at least 2 months after the notice. They may start earlier only if the neighbour agrees in writing to the earlier date. The early-start exception is practice, not text. | fact | Work/AwaitStart; early in Settlement/Answer and OfferTerms |
| `i5` | A year has passed since the notice and the works have not started, although the neighbour had consented. Can the owner still start? | No: if the works have not begun within a year of the notice, it has lapsed, along with the consent given to it. The owner serves a new notice, answered afresh, or gives the work up. If a dispute or appeal is still open when the year ends, it runs to its conclusion and the award or court decision governs when the works happen, without forcing a new notice. | assume | Work/Begin (yearOver), Work/Lapsed; lapseAt set in Work/AwaitSettled |
| `i6` | The neighbour refused, and before the award is made the two of them come to terms after all. Does the surveyors' process go on to an award? | No award is needed for what they have agreed: a written agreement reached before the award ends the dispute, and the works go ahead on those terms. It must be in writing and cover every point in issue; anything left open still goes to the surveyors. | fact | OfferTerms, Settlement/Sign; agreedAfterAll in Dispute |
| `i7` | The owner and the neighbour each appointed a surveyor, and the two surveyors cannot agree on the award. Who decides? | A third surveyor decides. The two appointed surveyors select the third, who settles the points they cannot agree. The decision forms part of the award and binds both sides, subject to the same appeal. This is practice, not in the text. | fact | Dispute/Concur, Dispute/Third |
| `i8` | The award has just been served on both sides. May the owner start work at once, or only after the 14 days for appeal, and what if one side does appeal? | Wait until the 14 days have passed without an appeal, or, if either side appeals, until the court has decided; then start, no earlier than the date the award sets. The text does not say works are suspended; waiting is the prudent practice. | assume | Dispute/AppealTime, OwnerAppeals, NeighbourAppeals; Work/AwaitStart |
| `i9` | The county court decides the appeal. Where does the work go from each possible decision? | Upheld: the works go ahead under the award. Changed: they go ahead as changed; if the changed version differs from the plan, the owner may carry it out or decline it. Cancelled: the surveyors make a new award, unless the court's ruling means the work cannot be done, in which case the run ends as not allowed as planned; the owner may also give the work up. The court's decision ends the appeal for this process. | fact | Dispute/Court; Work/TakeUp |
| `i10` | The neighbour cannot stop lawful work, so when does a run end as "not allowed as planned"? | Accept the default: a run ends as not allowed as planned only when the final award or the court's decision does not permit the work as planned and the owner does not take up a permitted changed version. A neighbour's refusal or silence alone only starts dispute resolution. | assume | mainForbidden in Work/AwaitSettled; Work/TakeUp; end notAllowed |
| `i11` | Halfway through the works, the owner wants to make the wall taller than was agreed or awarded. Can they simply carry on? | No. Work beyond what was notified and then agreed or awarded needs a new notice and a new written consent or award before it starts. The part already agreed or awarded may continue meanwhile if it can be done separately; that is practice. | fact | ChangePlan, the process Change |
| `i12` | The works are finished but the neighbour says they cracked a wall, and the owner disputes it or has not yet repaired it. Is the work done? | Not yet: the run is done when the works are complete and any damage they caused has been fixed or paid for. If the two disagree about whether the works caused it, the remedy or the sum, that is a dispute for the surveyors, appointed then if none are already, and their award settles it (practice). Once the owner has done what is agreed or awarded, or it is decided that no damage is owed, the run ends as done. | fact | Work/Clear, the process Damage, its disputes in Dispute |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- At most two neighbours take part in one run; each has standing processes that take notices, counter notices, disputes and damage reports as they come, however many.: The engine bounds what lives beside a phase to 16. (source: "2 or more owners")
- The counter notices of one neighbour are put to the owner one after another, each with 14 days from being put; the owner is told of each when it is served.: The same bound; a queued one would else lapse unseen. (source: "you must do the same with any counter notice")
- Changes after the works began are taken one after another, and so are the damage reports of one neighbour.: The same bound; none is lost, and the owner and the neighbour can put several things in one. (source: "Include what you plan on doing")
- The third surveyor is not named in the run: the two surveyors select them outside it.: Only the decision changes where the run goes. (source: "The surveyors will then agree on a ‘party wall award’")

## Assumptions and ambiguities

- Two months are counted as 62 days, a month as 31 and a year as 365; a notice lapses once the 365th day is over.: The engine counts days; so the source's limits are never undercut. (source: "between 2 months and a year")
- A neighbour who answers the notice with a counter notice consents to the works if the additional ones are done.: The source lists the counter notice as an answer of its own beside consent and refusal. (source: "serve a counter notice requesting additional works")
- The owner writes the agreed terms down and the neighbour signs them within 14 days, or the surveyors go on.: An agreement needs both sides in writing; the source does not say who writes it. (source: "Any agreement you reach should be in writing")
- A neighbour has 14 days to appoint a surveyor. A surveyor who writes no award in 60 days or steps back is replaced; a second surveyor silent for 14 days leads to the third.: The source gives no time; without one a silent person would stop the run. (source: "if they refuse or fail to do so themselves")
- After the works end the neighbours have 14 days to report damage. An owner silent for 14 days about a report disputes it; a neighbour silent for 14 days accepts the repair.: The source gives no time for it, and the end `done` needs one. (source: "fix or pay for any damage that is caused")
- Works allowed by an award that became final so late that the notice's year is over lapse a year after the date it sets.: The owner answered that the award then governs; it still needs some end. (source: "how and when it will be carried out")
- Works stopped for good after they began end as given up, once damage is settled.: Damage already caused is still owed. (source: "given up")

## Out of scope

- The rules in Scotland.: The guide covers England and Wales only. (source: "There are different rules in Scotland")
- Planning permission and building regulations approval.: They are other procedures; the form Kind says so. (source: "Party wall agreements are different from planning permission or building regulations approval")
- The explanatory booklet: letter templates and examples.: They help with wording and change no route. (source: "Find letter templates and more information on giving notice in the party wall explanatory booklet")

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 10748 lines of JSON; 20 process(es), 129 leaves (0 agent), 154 states with composites;
- library: 55 generated files, 28461 lines; 9 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Work
sequenceDiagram
  participant Work as Work
  actor role_owner as owner
  participant Shared as Run's shared data
  participant Share as Share
  participant System as Outside systems
  Note over Work: Underway
  Work->>role_owner: Kind: asks kind
  role_owner-->>Work: answers kind
  Shared-->>Work: Kind reads facts/givenUp.json
  Work->>role_owner: Plan: asks plan
  role_owner-->>Work: answers plan
  Shared-->>Work: Plan reads facts/givenUp.json
  Shared-->>Work: Plan reads facts/workNotices.json
  loop each item of [1]
    Work->>+Share: Serve spawns Share (writes, by)
      Share->>System: Write (handler)
    Share-->>-Work: taken | written (Serve joins)
  end
  Shared-->>Work: AwaitSettled reads facts/counterAnswers.json
  Shared-->>Work: AwaitSettled reads facts/counters.json
  Shared-->>Work: AwaitSettled reads facts/givenUp.json
  Shared-->>Work: AwaitSettled reads facts/settlements.json
  Shared-->>Work: AwaitSettled reads facts/workNotices.json
  Shared-->>Work: Version reads facts/settlements.json
  Shared-->>Work: Version reads facts/workNotices.json
  Work->>role_owner: TakeUp: asks takeUp
  role_owner-->>Work: answers takeUp
  Shared-->>Work: TakeUp reads facts/counterAnswers.json
  Shared-->>Work: TakeUp reads facts/counters.json
  Shared-->>Work: TakeUp reads facts/givenUp.json
  Shared-->>Work: TakeUp reads facts/settlements.json
  Shared-->>Work: TakeUp reads facts/workNotices.json
  Shared-->>Work: AwaitStart reads facts/counterAnswers.json
  Shared-->>Work: AwaitStart reads facts/counters.json
  Shared-->>Work: AwaitStart reads facts/givenUp.json
  Shared-->>Work: AwaitStart reads facts/settlements.json
  Shared-->>Work: AwaitStart reads facts/workNotices.json
  loop each item of [1]
    Work->>+Share: TellVersion spawns Share (writes, by)
      Share->>System: Write (handler)
    Share-->>-Work: taken | written (TellVersion joins)
  end
  Work->>role_owner: Begin: asks begin
  role_owner-->>Work: answers begin
  Shared-->>Work: Begin reads facts/counterAnswers.json
  Shared-->>Work: Begin reads facts/counters.json
  Shared-->>Work: Begin reads facts/givenUp.json
  Shared-->>Work: Begin reads facts/settlements.json
  Shared-->>Work: Begin reads facts/workNotices.json
  loop each item of [1]
    Work->>+Share: MarkBegun spawns Share (writes, by)
      Share->>System: Write (handler)
    Share-->>-Work: taken | written (MarkBegun joins)
  end
  Work->>role_owner: Finish: asks finish
  role_owner-->>Work: answers finish
  Shared-->>Work: Finish reads facts/givenUp.json
  Work->>role_owner: Lapsed: asks lapsed
  role_owner-->>Work: answers lapsed
  Shared-->>Work: Lapsed reads facts/givenUp.json
  loop each item of [1]
    Work->>+Share: MarkOver spawns Share (writes, by)
      Share->>System: Write (handler)
    Share-->>-Work: taken | written (MarkOver joins)
  end
  Shared-->>Work: LastReports reads facts/givenUp.json
  Shared-->>Work: Clear reads facts/changeClosed.json
  Shared-->>Work: Clear reads facts/changes.json
  Shared-->>Work: Clear reads facts/counterAnswers.json
  Shared-->>Work: Clear reads facts/counters.json
  Shared-->>Work: Clear reads facts/damageClosed.json
  Shared-->>Work: Clear reads facts/damages.json
  Shared-->>Work: Clear reads facts/givenUp.json
  Shared-->>Work: Clear reads facts/settlements.json
  Shared-->>Work: Clear reads facts/workNotices.json
  Shared-->>Work: Clear reads facts/worksOver.json
  Note over Work: again: TakeUp —reopened→ AwaitSettled
  Note over Work: again: AwaitStart —reopened→ AwaitSettled
  Note over Work: again: TellVersion —versionTold→ AwaitStart
  Note over Work: again: Begin —reopened→ AwaitSettled
  Note over Work: again: Finish —stopped→ MarkOver
  Note over Work: again: Lapsed —renews→ Plan
  loop each item of [1]
    Work->>+Share: TellNoNoticeNeeded spawns Share (writes, by)
      Share->>System: Write (handler)
    Share-->>-Work: taken | written (TellNoNoticeNeeded joins)
  end
  Shared-->>Work: TellGivenUp reads facts/appointments.json
  Shared-->>Work: TellGivenUp reads facts/workNotices.json
  loop each item of [1]
    Work->>+Share: TellGivenUp spawns Share (writes, by)
      Share->>System: Write (handler)
    Share-->>-Work: taken | written (TellGivenUp joins)
  end
  Shared-->>Work: TellNotAllowed reads facts/appointments.json
  Shared-->>Work: TellNotAllowed reads facts/workNotices.json
  loop each item of [1]
    Work->>+Share: TellNotAllowed spawns Share (writes, by)
      Share->>System: Write (handler)
    Share-->>-Work: taken | written (TellNotAllowed joins)
  end
  Shared-->>Work: TellDone reads facts/workNotices.json
  loop each item of [1]
    Work->>+Share: TellDone spawns Share (writes, by)
      Share->>System: Write (handler)
    Share-->>-Work: taken | written (TellDone joins)
  end
  Shared-->>Work: ReadNoNoticeNeeded reads facts/notices.json
  Shared-->>Work: ReadNoNoticeNeeded reads facts/read.json
  Shared-->>Work: ReadGivenUp reads facts/notices.json
  Shared-->>Work: ReadGivenUp reads facts/read.json
  Shared-->>Work: ReadNotAllowed reads facts/notices.json
  Shared-->>Work: ReadNotAllowed reads facts/read.json
  Shared-->>Work: ReadDone reads facts/notices.json
  Shared-->>Work: ReadDone reads facts/read.json
  Note over Work: again: Underway —wasGivenUp→ TellGivenUp
  Note over Work: again: Underway —refused→ TellNotAllowed
  Note over Work: again: Underway —gaveUp→ TellGivenUp
  Note over Work: again: Underway —abandoned→ TellGivenUp
```

