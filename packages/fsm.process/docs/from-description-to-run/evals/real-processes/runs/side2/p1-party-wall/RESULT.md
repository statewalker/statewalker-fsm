# RESULT

Verified with stand-ins, no real agent tried: 20 process(es) compiled by the Formalize3 compiler from `model.json` (10633 lines) into 54 files (26687 lines). 8 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Agreement, AppealPeriod, Counter, Damage, DeskFirstSurveyor, DeskNeighbour, DeskOwner, DeskSecondSurveyor, DeskWorkmen, Dispute, DoorAskAccess, DoorGiveUp, DoorNeighbourAppeals, DoorOwnerAppeals, DoorProposeAgreement, DoorReportDamage, DoorServeCounterNotice, Neighbour, Share, Works
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/Works/process.fsm.json: UntilStart.isAmended "A neighbour and the owner agreed anew." joins two facts ("and the owner agreed"): one event per fact, or the fact they share (chart.md, An event is one fact)
processes/Works/process.fsm.json: Start.isAmended "A neighbour and the owner agreed anew." joins two facts ("and the owner agreed"): one event per fact, or the fact they share (chart.md, An event is one fact)
processes/Agreement/process.fsm.json: Sign.deadlinePassed "The neighbour did not answer within 14 days.": the Cast gives it to (clock), so its subject is the clock, not a role ("The check found …")
processes/Agreement/process.fsm.json: SignLate.saysNothing "The neighbour did not answer within 14 days.": the Cast gives it to (decision), so its subject is the decision, not a role ("The check found …")
processes/Counter/process.fsm.json: OwnerAnswers.deadlinePassed "The owner did not answer within 14 days.": the Cast gives it to (clock), so its subject is the clock, not a role ("The check found …")
processes/Counter/process.fsm.json: OwnerAnswersLate.saysNothing "The owner did not answer within 14 days.": the Cast gives it to (decision), so its subject is the decision, not a role ("The check found …")
processes/Damage/process.fsm.json: Confirm.deadlinePassed "The neighbour did not answer within 14 days.": the Cast gives it to (clock), so its subject is the clock, not a role ("The check found …")
processes/Damage/process.fsm.json: ConfirmLate.saysNothing "The neighbour did not answer within 14 days.": the Cast gives it to (decision), so its subject is the decision, not a role ("The check found …")
MAPPING.md Cast: Told.read has 5 senders (owner (person, starts the run); neighbour (person); first surveyor (person); second surveyor (person); workmen (person)): one sender per event in a state
MAPPING.md Cast: Told.putAside has 5 senders (owner (person, starts the run); neighbour (person); first surveyor (person); second surveyor (person); workmen (person)): one sender per event in a state
MAPPING.md Cast: Told.read has 5 senders (owner (person, starts the run); neighbour (person); first surveyor (person); second surveyor (person); workmen (person)): one sender per event in a state
MAPPING.md Cast: Told.putAside has 5 senders (owner (person, starts the run); neighbour (person); first surveyor (person); second surveyor (person); workmen (person)): one sender per event in a state
MAPPING.md Cast: Told.read has 5 senders (owner (person, starts the run); neighbour (person); first surveyor (person); second surveyor (person); workmen (person)): one sender per event in a state
MAPPING.md Cast: Told.putAside has 5 senders (owner (person, starts the run); neighbour (person); first surveyor (person); second surveyor (person); workmen (person)): one sender per event in a state
MAPPING.md Cast: Told.read has 5 senders (owner (person, starts the run); neighbour (person); first surveyor (person); second surveyor (person); workmen (person)): one sender per event in a state
MAPPING.md Cast: Told.putAside has 5 senders (owner (person, starts the run); neighbour (person); first surveyor (person); second surveyor (person); workmen (person)): one sender per event in a state
MAPPING.md Cast: Told.read has 5 senders (owner (person, starts the run); neighbour (person); first surveyor (person); second surveyor (person); workmen (person)): one sender per event in a state
MAPPING.md Cast: Told.putAside has 5 senders (owner (person, starts the run); neighbour (person); first surveyor (person); second surveyor (person); workmen (person)): one sender per event in a state
processes/Dispute/process.fsm.json: NeighbourAppoints.appointsNobody "The neighbour appointed nobody within 10 days.": the Cast gives it to (clock), so its subject is the clock, not a role ("The check found …")
MAPPING.md Cast: Open.spoke has 2 senders (owner (person, starts the run); neighbour (person)): one sender per event in a state
MAPPING.md Cast: Open.spoke has 2 senders (owner (person, starts the run); neighbour (person)): one sender per event in a state
MAPPING.md Cast: Open.spoke has 2 senders (owner (person, starts the run); neighbour (person)): one sender per event in a state
MAPPING.md Cast: Open.spoke has 2 senders (owner (person, starts the run); neighbour (person)): one sender per event in a state
MAPPING.md Cast: Open.spoke has 2 senders (owner (person, starts the run); neighbour (person)): one sender per event in a state
MAPPING.md Cast: Open.spoke has 2 senders (owner (person, starts the run); neighbour (person)): one sender per event in a state
MAPPING.md Cast: Open.spoke has 2 senders (owner (person, starts the run); neighbour (person)): one sender per event in a state
processes/Neighbour/process.fsm.json: Answer.deadlinePassed "The neighbour did not respond within 14 days.": the Cast gives it to (clock), so its subject is the clock, not a role ("The check found …")
processes/Neighbour/process.fsm.json: AnswerLate.staysSilent "The neighbour did not respond within 14 days.": the Cast gives it to (decision), so its subject is the decision, not a role ("The check found …")
routes: ok (Agreement 17 pairs, 6 covering routes; AppealPeriod 5 pairs, 2 covering routes; Counter 15 pairs, 6 covering routes; Damage 20 pairs, 9 covering routes; DeskFirstSurveyor 8 pairs, 3 covering routes; DeskNeighbour 8 pairs, 3 covering routes; DeskOwner 8 pairs, 3 covering routes; DeskSecondSurveyor 8 pairs, 3 covering routes; DeskWorkmen 8 pairs, 3 covering routes; Dispute 87 pairs, 39 covering routes; DoorAskAccess 6 pairs, 3 covering routes; DoorGiveUp 6 pairs, 3 covering routes; DoorNeighbourAppeals 6 pairs, 3 covering routes; DoorOwnerAppeals 6 pairs, 3 covering routes; DoorProposeAgreement 6 pairs, 3 covering routes; DoorReportDamage 6 pairs, 3 covering routes; DoorServeCounterNotice 6 pairs, 3 covering routes; Neighbour 15 pairs, 7 covering routes; Share 2 pairs, 2 covering routes; Works 68 pairs, 33 covering routes; 17 ms)
RULE  GAP         Agreement/Next: 18 of 18 cases match no rule with every form answered and no re-ask, e.g. name="x"; round=0
RULE  GAP         AppealPeriod/Next: 10 of 10 cases match no rule with every form answered and no re-ask, e.g. name="x"
RULE  GAP         Counter/Next: 18 of 18 cases match no rule with every form answered and no re-ask, e.g. name="x"; round=0
RULE  GAP         Damage/Next: 10 of 10 cases match no rule with every form answered and no re-ask, e.g. name="x"
RULE  GAP         Damage/Arbitrating/Ruling: 7 of 7 cases match no rule with every form answered and no re-ask, e.g. key=""
RULE  GAP         DeskFirstSurveyor/Quiet: 32 of 32 cases match no rule with every form answered and no re-ask, e.g. readTo=absent; seat=1
RULE  GAP         DeskFirstSurveyor/Left: 27 of 27 cases match no rule with every form answered and no re-ask, e.g. shownTo=0; seat=1
RULE  GAP         DeskNeighbour/Quiet: 32 of 32 cases match no rule with every form answered and no re-ask, e.g. readTo=absent; seat=1
RULE  GAP         DeskNeighbour/Left: 27 of 27 cases match no rule with every form answered and no re-ask, e.g. shownTo=0; seat=1
RULE  GAP         DeskOwner/Quiet: 32 of 32 cases match no rule with every form answered and no re-ask, e.g. readTo=absent; seat=1
RULE  GAP         DeskOwner/Left: 27 of 27 cases match no rule with every form answered and no re-ask, e.g. shownTo=0; seat=1
RULE  GAP         DeskSecondSurveyor/Quiet: 32 of 32 cases match no rule with every form answered and no re-ask, e.g. readTo=absent; seat=1
RULE  GAP         DeskSecondSurveyor/Left: 27 of 27 cases match no rule with every form answered and no re-ask, e.g. shownTo=0; seat=1
RULE  GAP         DeskWorkmen/Quiet: 32 of 32 cases match no rule with every form answered and no re-ask, e.g. readTo=absent; seat=1
RULE  GAP         DeskWorkmen/Left: 27 of 27 cases match no rule with every form answered and no re-ask, e.g. shownTo=0; seat=1
RULE  GAP         Dispute/Next: 18 of 18 cases match no rule with every form answered and no re-ask, e.g. name="x"; round=0
RULE  GAP         DoorAskAccess/Shut: 2 of 2 cases match no rule with every form answered and no re-ask, e.g. no input
RULE  DECLINE     DoorAskAccess/Open: 11 cases decline a form no rule takes (the engine asks it again), e.g. open declined
RULE  GAP         DoorGiveUp/Shut: 2 of 2 cases match no rule with every form answered and no re-ask, e.g. no input
RULE  DECLINE     DoorGiveUp/Open: 5 cases decline a form no rule takes (the engine asks it again), e.g. open declined
RULE  GAP         DoorNeighbourAppeals/Shut: 2 of 2 cases match no rule with every form answered and no re-ask, e.g. no input
RULE  DECLINE     DoorNeighbourAppeals/Open: 11 cases decline a form no rule takes (the engine asks it again), e.g. open declined
RULE  GAP         DoorOwnerAppeals/Shut: 2 of 2 cases match no rule with every form answered and no re-ask, e.g. no input
RULE  DECLINE     DoorOwnerAppeals/Open: 7 cases decline a form no rule takes (the engine asks it again), e.g. open declined
RULE  GAP         DoorProposeAgreement/Shut: 2 of 2 cases match no rule with every form answered and no re-ask, e.g. no input
RULE  DECLINE     DoorProposeAgreement/Open: 11 cases decline a form no rule takes (the engine asks it again), e.g. open declined
RULE  GAP         DoorReportDamage/Shut: 2 of 2 cases match no rule with every form answered and no re-ask, e.g. no input
RULE  DECLINE     DoorReportDamage/Open: 7 cases decline a form no rule takes (the engine asks it again), e.g. open declined
RULE  GAP         DoorServeCounterNotice/Shut: 2 of 2 cases match no rule with every form answered and no re-ask, e.g. no input
RULE  DECLINE     DoorServeCounterNotice/Open: 11 cases decline a form no rule takes (the engine asks it again), e.g. open declined
RULE  NO CASE     Works/Notifying/Notice: gaveUpInstead: no case makes its rule hold (when [("facts/gaveUp.json" in shared ? parse(shared["facts/gaveUp.json"]) : {})].exists(it, has(it.by))); it reads derived values together: give a case in processes/cases.json, or fix the rule; nor with the data its witness route leaves (Works/Notice: no answer its form schema allows takes gaveUpInstead)
RULE  GAP         Works/Building/Settling/TakeDate: 96 of 96 cases match no rule with every form answered and no re-ask, e.g. heardOwnerGaveUp=absent; heardNothingPermitted=absent; maxNoticeDays=365; neighbours=[{"name":"Ada Berg","property":"12 Mill Lane"},{"name":"Tom Lind","property":"16 Mill Lane"}]
RULE  GAP         Works/BeginBuilding: 414 of 414 cases match no rule with every form answered and no re-ask, e.g. neighbours=[{"name":"Ada Berg","property":"12 Mill Lane"},{"name":"Tom Lind","property":"16 Mill Lane"}]; owner="Mira Holt"; answerDays=14; counterDays=31; maxNoticeDays=365
RULE  SET FAILS   Works/BeginBuilding: beginBuilding: its when holds but its set or reason fails in 414 cases, e.g. neighbours=[{"name":"Ada Berg","property":"12 Mill Lane"},{"name":"Tom Lind","property":"16 Mill Lane"}]; owner="Mira Holt"; answerDays=14; counterDays=31; maxNoticeDays=365: No such key: round

>    1 | (params.neighbours).map(item, {"process": "Neighbour", "key": "building-neighbour-" + slug(
cases: 34 finding(s) (128 table leaves, 34363 cases, 52 from cases.json; 1174 ms)
  warning   NO CASE Agreement/Next: isProposed: no case makes its rule hold (when ("facts/proposals.json" in shared ? parse(shared["facts/proposals.json"]) : []).filter(p, p.name == params.name && p.rou); it reads params.name, params.round together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Agreement/Next: over: no case makes its rule hold (when [("facts/started.json" in shared ? parse(shared["facts/started.json"]) : {})].exists(it, has(it.by))); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Agreement/Sign: cameTooLate: no case makes its rule hold (when [("facts/started.json" in shared ? parse(shared["facts/started.json"]) : {})].exists(it, has(it.by))); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE AppealPeriod/Next: isMade: no case makes its rule hold (when ("facts/awards.json" in shared ? parse(shared["facts/awards.json"]) : []).filter(a, a.name == params.name && !(a.ref in ); it reads params.name together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE AppealPeriod/Next: over: no case makes its rule hold (when ("by" in ("facts/reportsOver.json" in shared ? parse(shared["facts/reportsOver.json"]) : {})) && ("facts/damages.json" i); it reads params.name together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Counter/Next: isServed: no case makes its rule hold (when ("facts/counterNotices.json" in shared ? parse(shared["facts/counterNotices.json"]) : []).filter(c, c.name == params.nam); it reads params.name, params.round together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Counter/Next: over: no case makes its rule hold (when [("facts/started.json" in shared ? parse(shared["facts/started.json"]) : {})].exists(it, has(it.by))); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Counter/InTime: alreadySettled: no case makes its rule hold (when params.key in ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {})); it reads params.key together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Counter/OwnerAnswers: needsNoAnswer: no case makes its rule hold (when [(string(params.key) in ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {}) ? ("facts/settled.js); it reads params.key together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Damage/Next: isReportedNow: no case makes its rule hold (when ("facts/damages.json" in shared ? parse(shared["facts/damages.json"]) : []).filter(d, d.name == params.name && !(string(); it reads params.name together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Damage/Next: over: no case makes its rule hold (when ("by" in ("facts/reportsOver.json" in shared ? parse(shared["facts/reportsOver.json"]) : {})) && ("facts/damages.json" i); it reads params.name together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Damage/Arbitrating/Ruling: isRuledOn: no case makes its rule hold (when [(string(vars.key) in ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {}) ? ("facts/settled.json); it reads vars.key together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE DeskFirstSurveyor/Quiet: news: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "first surveyor" && x.se); it reads params.seat, vars.readTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/Works is code (a trigger): no table to derive its input from)
  warning   NO CASE DeskFirstSurveyor/Told: more: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "first surveyor" && x.se); it reads params.seat, vars.shownTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/Works is code (a trigger): no table to derive its input from)
  warning   NO CASE DeskFirstSurveyor/Left: more: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "first surveyor" && x.se); it reads params.seat, vars.shownTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/Works is code (a trigger): no table to derive its input from)
  warning   NO CASE DeskNeighbour/Quiet: news: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "neighbour" && x.seat ==); it reads params.seat, vars.readTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/Works is code (a trigger): no table to derive its input from)
  warning   NO CASE DeskNeighbour/Told: more: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "neighbour" && x.seat ==); it reads params.seat, vars.shownTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/Works is code (a trigger): no table to derive its input from)
  warning   NO CASE DeskNeighbour/Left: more: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "neighbour" && x.seat ==); it reads params.seat, vars.shownTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/Works is code (a trigger): no table to derive its input from)
  warning   NO CASE DeskOwner/Quiet: news: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "owner" && x.seat == par); it reads params.seat, vars.readTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/Works is code (a trigger): no table to derive its input from)
  warning   NO CASE DeskOwner/Told: more: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "owner" && x.seat == par); it reads params.seat, vars.shownTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/Works is code (a trigger): no table to derive its input from)
  warning   NO CASE DeskOwner/Left: more: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "owner" && x.seat == par); it reads params.seat, vars.shownTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/Works is code (a trigger): no table to derive its input from)
  warning   NO CASE DeskSecondSurveyor/Quiet: news: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "second surveyor" && x.s); it reads params.seat, vars.readTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/Works is code (a trigger): no table to derive its input from)
  warning   NO CASE DeskSecondSurveyor/Told: more: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "second surveyor" && x.s); it reads params.seat, vars.shownTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/Works is code (a trigger): no table to derive its input from)
  warning   NO CASE DeskSecondSurveyor/Left: more: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "second surveyor" && x.s); it reads params.seat, vars.shownTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/Works is code (a trigger): no table to derive its input from)
  warning   NO CASE DeskWorkmen/Quiet: news: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "workmen" && x.seat == p); it reads params.seat, vars.readTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/Works is code (a trigger): no table to derive its input from)
  warning   NO CASE DeskWorkmen/Told: more: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "workmen" && x.seat == p); it reads params.seat, vars.shownTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/Works is code (a trigger): no table to derive its input from)
  warning   NO CASE DeskWorkmen/Left: more: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "workmen" && x.seat == p); it reads params.seat, vars.shownTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/Works is code (a trigger): no table to derive its input from)
  warning   NO CASE Dispute/Next: isRaised: no case makes its rule hold (when ("facts/disputes.json" in shared ? parse(shared["facts/disputes.json"]) : []).filter(d, d.name == params.name && (d.abou); it reads params.name, params.round together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Dispute/Next: over: no case makes its rule hold (when ("by" in ("facts/reportsOver.json" in shared ? parse(shared["facts/reportsOver.json"]) : {})) && ("facts/damages.json" i); it reads params.name together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Dispute/Appointing/OwnerAppoints: isSettled: no case makes its rule hold (when [(string(vars.key) in ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {}) ? ("facts/settled.json); it reads vars.key, vars.heardKeySettled, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Dispute/Appointing/NeighbourAppoints: isSettled: no case makes its rule hold (when [(string(vars.key) in ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {}) ? ("facts/settled.json); it reads vars.key, vars.heardKeySettled, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Dispute/Appointing/AppointForThem: isSettled: no case makes its rule hold (when [(string(vars.key) in ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {}) ? ("facts/settled.json); it reads vars.key, vars.heardKeySettled, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Dispute/Appointing/PickThird: isSettled: no case makes its rule hold (when [(string(vars.key) in ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {}) ? ("facts/settled.json); it reads vars.key, vars.heardKeySettled, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Dispute/Appointing/ConfirmThird: isSettled: no case makes its rule hold (when [(string(vars.key) in ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {}) ? ("facts/settled.json); it reads vars.key, vars.heardKeySettled, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Dispute/Appointing/ThirdOpen: isSettled: no case makes its rule hold (when [(string(vars.key) in ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {}) ? ("facts/settled.json); it reads vars.key, vars.heardKeySettled, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Dispute/Awarding/Draft: isSettled: no case makes its rule hold (when [(string(vars.key) in ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {}) ? ("facts/settled.json); it reads vars.key, vars.heardKeySettled, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Dispute/Awarding/Check: isSettled: no case makes its rule hold (when [(string(vars.key) in ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {}) ? ("facts/settled.json); it reads vars.key, vars.heardKeySettled, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Dispute/Awarding/Decide: isSettled: no case makes its rule hold (when [(string(vars.key) in ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {}) ? ("facts/settled.json); it reads vars.key, vars.heardKeySettled, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Dispute/Awarding/AwardOpen: isSettled: no case makes its rule hold (when [(string(vars.key) in ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {}) ? ("facts/settled.json); it reads vars.key, vars.heardKeySettled, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Dispute/Appealing/AppealWindow: isAppealed: no case makes its rule hold (when ("facts/appeals.json" in shared ? parse(shared["facts/appeals.json"]) : []).exists(it, it.n > (has(vars.heardAwardAppeal); it reads vars.heardAwardAppealed, params.name together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Dispute/Appealing/AppealWindow: isSettled: no case makes its rule hold (when [(string(vars.key) in ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {}) ? ("facts/settled.json); it reads vars.key, vars.heardKeySettled, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Dispute/Appealing/Court: isSettled: no case makes its rule hold (when [(string(vars.key) in ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {}) ? ("facts/settled.json); it reads vars.key, vars.heardKeySettled, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE DoorAskAccess/Shut: opened: no case makes its rule hold (when [("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})].exists(it, has(it.by))); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/Works is code (a trigger): no table to derive its input from)
  warning   NO CASE DoorAskAccess/Open: closed: no case makes its rule hold (when [("facts/closed.json" in shared ? parse(shared["facts/closed.json"]) : {})].exists(it, has(it.by))); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/Works is code (a trigger): no table to derive its input from)
  warning   NO CASE DoorGiveUp/Shut: opened: no case makes its rule hold (when [("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})].exists(it, has(it.by))); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/Works is code (a trigger): no table to derive its input from)
  warning   NO CASE DoorGiveUp/Open: closed: no case makes its rule hold (when ("by" in ("facts/finished.json" in shared ? parse(shared["facts/finished.json"]) : {})) || ("by" in ("facts/gaveUp.json"); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/Works is code (a trigger): no table to derive its input from)
  warning   NO CASE DoorNeighbourAppeals/Shut: opened: no case makes its rule hold (when size(("facts/awards.json" in shared ? parse(shared["facts/awards.json"]) : [])) > 0); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/Works is code (a trigger): no table to derive its input from)
  warning   NO CASE DoorNeighbourAppeals/Open: closed: no case makes its rule hold (when [("facts/closed.json" in shared ? parse(shared["facts/closed.json"]) : {})].exists(it, has(it.by))); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/Works is code (a trigger): no table to derive its input from)
  warning   NO CASE DoorOwnerAppeals/Shut: opened: no case makes its rule hold (when size(("facts/awards.json" in shared ? parse(shared["facts/awards.json"]) : [])) > 0); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/Works is code (a trigger): no table to derive its input from)
  warning   NO CASE DoorOwnerAppeals/Open: closed: no case makes its rule hold (when [("facts/closed.json" in shared ? parse(shared["facts/closed.json"]) : {})].exists(it, has(it.by))); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/Works is code (a trigger): no table to derive its input from)
  warning   NO CASE DoorProposeAgreement/Shut: opened: no case makes its rule hold (when [("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})].exists(it, has(it.by))); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/Works is code (a trigger): no table to derive its input from)
  warning   NO CASE DoorProposeAgreement/Open: closed: no case makes its rule hold (when [("facts/started.json" in shared ? parse(shared["facts/started.json"]) : {})].exists(it, has(it.by))); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/Works is code (a trigger): no table to derive its input from)
  warning   NO CASE DoorReportDamage/Shut: opened: no case makes its rule hold (when [("facts/started.json" in shared ? parse(shared["facts/started.json"]) : {})].exists(it, has(it.by))); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/Works is code (a trigger): no table to derive its input from)
  warning   NO CASE DoorReportDamage/Open: closed: no case makes its rule hold (when [("facts/reportsOver.json" in shared ? parse(shared["facts/reportsOver.json"]) : {})].exists(it, has(it.by))); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/Works is code (a trigger): no table to derive its input from)
  warning   NO CASE DoorServeCounterNotice/Shut: opened: no case makes its rule hold (when [("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})].exists(it, has(it.by))); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/Works is code (a trigger): no table to derive its input from)
  warning   NO CASE DoorServeCounterNotice/Open: closed: no case makes its rule hold (when [("facts/started.json" in shared ? parse(shared["facts/started.json"]) : {})].exists(it, has(it.by))); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/Works is code (a trigger): no table to derive its input from)
  warning   NO CASE Neighbour/Answer: settledElsewhere: no case makes its rule hold (when [(string(params.key) in ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {}) ? ("facts/settled.js); it reads params.key, vars.heardKeySettled, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Neighbour/CountersOpen: settledElsewhere: no case makes its rule hold (when [(string(params.key) in ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {}) ? ("facts/settled.js); it reads params.key, vars.heardKeySettled, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Neighbour/AdditionsAgreed: contested: no case makes its rule hold (when ("facts/counterNotices.json" in shared ? parse(shared["facts/counterNotices.json"]) : []).exists(c, c.name == params.nam); it reads params.name, params.round together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Works/Building/Settling/TakeDate: isDated: no case makes its rule hold (when [("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})].exists(it, has(it.by))); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Works/Building/Settling/TakeDate: wasGivenUp: no case makes its rule hold (when [("facts/gaveUp.json" in shared ? parse(shared["facts/gaveUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(vars.); it reads vars.heardOwnerGaveUp together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Works/Building/Settling/TakeDate: isForbidden: no case makes its rule hold (when !has(vars.heardNothingPermitted) && (("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}))); it reads vars.heardNothingPermitted, params.neighbours together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Works/Building/Settling/Gather: allSettled: no case makes its rule hold (when ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) && params.neighbours.all(n, (n.name ); it reads params.neighbours together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Works/Building/Settling/Gather: wasGivenUp: no case makes its rule hold (when [("facts/gaveUp.json" in shared ? parse(shared["facts/gaveUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(vars.); it reads vars.heardOwnerGaveUp together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Works/Building/Settling/Gather: isForbidden: no case makes its rule hold (when !has(vars.heardNothingPermitted) && (("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}))); it reads vars.heardNothingPermitted, params.neighbours together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Works/Building/Settling/UntilStart: isAmended: no case makes its rule hold (when ("facts/amendments.json" in shared ? parse(shared["facts/amendments.json"]) : []).exists(it, it.n > (has(vars.heardTerms); it reads vars.heardTermsAmended together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Works/Building/Settling/UntilStart: wasGivenUp: no case makes its rule hold (when [("facts/gaveUp.json" in shared ? parse(shared["facts/gaveUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(vars.); it reads vars.heardOwnerGaveUp together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Works/Building/Settling/UntilStart: isForbidden: no case makes its rule hold (when !has(vars.heardNothingPermitted) && (("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}))); it reads vars.heardNothingPermitted, params.neighbours together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Works/Building/Settling/Start: isAmended: no case makes its rule hold (when ("facts/amendments.json" in shared ? parse(shared["facts/amendments.json"]) : []).exists(it, it.n > (has(vars.heardTerms); it reads vars.heardTermsAmended together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Works/Building/Settling/Start: wasGivenUp: no case makes its rule hold (when [("facts/gaveUp.json" in shared ? parse(shared["facts/gaveUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(vars.); it reads vars.heardOwnerGaveUp together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Works/Building/Settling/Start: isForbidden: no case makes its rule hold (when !has(vars.heardNothingPermitted) && (("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}))); it reads vars.heardNothingPermitted, params.neighbours together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Works/Building/Working/Finish: wasStopped: no case makes its rule hold (when [("facts/gaveUp.json" in shared ? parse(shared["facts/gaveUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(vars.); it reads vars.heardOwnerGaveUp together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  warning   NO CASE Works/BeginBuilding: beginBuilding: no case makes its rule hold (when true); unproved: the witness route's data could not be built (Works/GiveNotice: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"round": ("by" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) ? int(("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {}).round) + 1 : 1, "what": vars.what, "days": vars.days, "share": vars.costShare}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 2, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you notice of building work: " + string((vars.what)) + ". It is to start " + string(string((vars.days))) + " days from today. " + string((vars.costShare) == "" ? "The owner pays for the work." : "You are asked to share the cost: " + (vars.costShare)) + " You have 14 days to answer in writing, and a month to serve a counter notice for additional works."}})
                                                                                                                                                                                                                                                                                                                                                                                                                                                        ^)
  unreached Agreement/Next: rule 1 (isProposed) never holds in 18 cases
  unreached Agreement/Next: rule 2 (over) never holds in 18 cases
  unreached Agreement/Sign: rule 1 (cameTooLate) never holds in 113 cases
  unreached AppealPeriod/Next: rule 1 (isMade) never holds in 10 cases
  unreached AppealPeriod/Next: rule 2 (over) never holds in 10 cases
  unreached Counter/Next: rule 1 (isServed) never holds in 18 cases
  unreached Counter/Next: rule 2 (over) never holds in 18 cases
  unreached Counter/InTime: rule 2 (alreadySettled) never holds in 45 cases
  unreached Counter/OwnerAnswers: rule 1 (needsNoAnswer) never holds in 165 cases
  unreached Damage/Next: rule 1 (isReportedNow) never holds in 10 cases
  unreached Damage/Next: rule 2 (over) never holds in 10 cases
  unreached Damage/Arbitrating/Ruling: rule 1 (isRuledOn) never holds in 7 cases
  unreached DeskFirstSurveyor/Quiet: rule 1 (news) never holds in 32 cases
  unreached DeskFirstSurveyor/Told: rule 1 (more) never holds in 272 cases
  unreached DeskFirstSurveyor/Left: rule 1 (more) never holds in 27 cases
  unreached DeskNeighbour/Quiet: rule 1 (news) never holds in 32 cases
  unreached DeskNeighbour/Told: rule 1 (more) never holds in 272 cases
  unreached DeskNeighbour/Left: rule 1 (more) never holds in 27 cases
  unreached DeskOwner/Quiet: rule 1 (news) never holds in 32 cases
  unreached DeskOwner/Told: rule 1 (more) never holds in 108 cases
  unreached DeskOwner/Left: rule 1 (more) never holds in 27 cases
  unreached DeskSecondSurveyor/Quiet: rule 1 (news) never holds in 32 cases
  unreached DeskSecondSurveyor/Told: rule 1 (more) never holds in 272 cases
  unreached DeskSecondSurveyor/Left: rule 1 (more) never holds in 27 cases
  unreached DeskWorkmen/Quiet: rule 1 (news) never holds in 32 cases
  unreached DeskWorkmen/Told: rule 1 (more) never holds in 272 cases
  unreached DeskWorkmen/Left: rule 1 (more) never holds in 27 cases
  unreached Dispute/Next: rule 1 (isRaised) never holds in 18 cases
  unreached Dispute/Next: rule 2 (over) never holds in 18 cases
  unreached Dispute/Appointing/OwnerAppoints: rule 1 (isSettled) never holds in 943 cases
  unreached Dispute/Appointing/NeighbourAppoints: rule 1 (isSettled) never holds in 2721 cases
  unreached Dispute/Appointing/AppointForThem: rule 1 (isSettled) never holds in 943 cases
  unreached Dispute/Appointing/PickThird: rule 1 (isSettled) never holds in 2418 cases
  unreached Dispute/Appointing/ConfirmThird: rule 1 (isSettled) never holds in 2059 cases
  unreached Dispute/Appointing/ThirdOpen: rule 1 (isSettled) never holds in 469 cases
  unreached Dispute/Awarding/Draft: rule 1 (isSettled) never holds in 3215 cases
  unreached Dispute/Awarding/Check: rule 1 (isSettled) never holds in 595 cases
  unreached Dispute/Awarding/Decide: rule 1 (isSettled) never holds in 3164 cases
  unreached Dispute/Awarding/AwardOpen: rule 1 (isSettled) never holds in 487 cases
  unreached Dispute/Appealing/AppealWindow: rule 1 (isAppealed) never holds in 179 cases
  unreached Dispute/Appealing/AppealWindow: rule 2 (isSettled) never holds in 179 cases
  unreached Dispute/Appealing/Court: rule 1 (isSettled) never holds in 3252 cases
  unreached DoorAskAccess/Shut: rule 1 (opened) never holds in 2 cases
  unreached DoorAskAccess/Open: rule 1 (closed) never holds in 54 cases
  unreached DoorGiveUp/Shut: rule 1 (opened) never holds in 2 cases
  unreached DoorGiveUp/Open: rule 1 (closed) never holds in 24 cases
  unreached DoorNeighbourAppeals/Shut: rule 1 (opened) never holds in 2 cases
  unreached DoorNeighbourAppeals/Open: rule 1 (closed) never holds in 54 cases
  unreached DoorOwnerAppeals/Shut: rule 1 (opened) never holds in 2 cases
  unreached DoorOwnerAppeals/Open: rule 1 (closed) never holds in 36 cases
  unreached DoorProposeAgreement/Shut: rule 1 (opened) never holds in 2 cases
  unreached DoorProposeAgreement/Open: rule 1 (closed) never holds in 54 cases
  unreached DoorReportDamage/Shut: rule 1 (opened) never holds in 2 cases
  unreached DoorReportDamage/Open: rule 1 (closed) never holds in 36 cases
  unreached DoorServeCounterNotice/Shut: rule 1 (opened) never holds in 2 cases
  unreached DoorServeCounterNotice/Open: rule 1 (closed) never holds in 54 cases
  unreached Neighbour/Answer: rule 1 (settledElsewhere) never holds in 3157 cases
  unreached Neighbour/CountersOpen: rule 2 (settledElsewhere) never holds in 137 cases
  unreached Neighbour/AdditionsAgreed: rule 1 (contested) never holds in 18 cases
  unreached Works/Notifying/Notice: rule 1 (gaveUpInstead) never holds in 2940 cases
  unreached Works/Building/Settling/TakeDate: rule 1 (isDated) never holds in 96 cases
  unreached Works/Building/Settling/TakeDate: rule 2 (wasGivenUp) never holds in 96 cases
  unreached Works/Building/Settling/TakeDate: rule 3 (isForbidden) never holds in 96 cases
  unreached Works/Building/Settling/Gather: rule 1 (allSettled) never holds in 48 cases
  unreached Works/Building/Settling/Gather: rule 2 (wasGivenUp) never holds in 48 cases
  unreached Works/Building/Settling/Gather: rule 3 (isForbidden) never holds in 48 cases
  unreached Works/Building/Settling/UntilStart: rule 1 (isAmended) never holds in 109 cases
  unreached Works/Building/Settling/UntilStart: rule 2 (wasGivenUp) never holds in 109 cases
  unreached Works/Building/Settling/UntilStart: rule 3 (isForbidden) never holds in 109 cases
  unreached Works/Building/Settling/Start: rule 1 (isAmended) never holds in 1993 cases
  unreached Works/Building/Settling/Start: rule 2 (wasGivenUp) never holds in 1993 cases
  unreached Works/Building/Settling/Start: rule 3 (isForbidden) never holds in 1993 cases
  unreached Works/Building/Working/Finish: rule 1 (wasStopped) never holds in 93 cases
  unreached Works/BeginBuilding: rule 1 (beginBuilding) holds only where an earlier rule holds first in 414 cases
  paths-needed: 91 crossings, 0 covered, 91 no path checks; keep 1 of 8 paths: given-up-2
  NEEDED      Agreement: var number (Next → NoteSigned, NoteUnsigned): no path checks it where it is used
  NEEDED      Agreement: var terms (Next → Sign, NoteAgreement, Amend): no path checks it where it is used
  NEEDED      Agreement: var startDay (Next → Sign, NoteAgreement, Amend): no path checks it where it is used
  NEEDED      Agreement: var refusal (Sign, SignLate → NoteUnsigned): no path checks it where it is used
  NEEDED      AppealPeriod: var ref (Next → ClosePeriod): no path checks it where it is used
  NEEDED      AppealPeriod: var closesAt (Next → Period): no path checks it where it is used
  NEEDED      Counter: var number (Next → NoteLate, NoteAnswer): no path checks it where it is used
  NEEDED      Counter: var works (Next → NoteLate, OwnerAnswers, NoteAnswer): no path checks it where it is used
  NEEDED      Counter: var benefit (Next → OwnerAnswers): no path checks it where it is used
  NEEDED      Counter: var servedAt (Next → InTime): no path checks it where it is used
  NEEDED      Counter: var replyBy (Next → OwnerAnswers): no path checks it where it is used
  NEEDED      Counter: var voidWhy (InTime, OwnerAnswers → NoteLate): no path checks it where it is used
  NEEDED      Counter: var agreed (OwnerAnswers, OwnerAnswersLate → NoteAnswer): no path checks it where it is used
  NEEDED      Counter: var why (OwnerAnswers, OwnerAnswersLate → NoteAnswer): no path checks it where it is used
  NEEDED      Damage: var number (Next → Close): no path checks it where it is used
  NEEDED      Damage: var what (Next → PutRight, Confirm, DamageToSurveyors): no path checks it where it is used
  NEEDED      Damage: var key (Next → DamageToSurveyors, Ruling): no path checks it where it is used
  NEEDED      Damage: var ruling (Next, Ruling → PutRight, Ruled): no path checks it where it is used
  NEEDED      Damage: var missing (Next, PutRight, Confirm, ConfirmLate, Ruling → PutRight, DamageToSurveyors): no path checks it where it is used
  NEEDED      Damage: var how (PutRight, Ruling → Confirm, Close): no path checks it where it is used
  NEEDED      Damage: var owed (Ruling → Owed): no path checks it where it is used
  NEEDED      DeskFirstSurveyor: var shownBefore (Quiet, Told, Left → Told): no path checks it where it is used
  NEEDED      DeskFirstSurveyor: var shownTo (Quiet, Told, Left → Told, Left): no path checks it where it is used
  NEEDED      DeskFirstSurveyor: var readTo (Told → Quiet, Note): no path checks it where it is used
  NEEDED      DeskFirstSurveyor: var reply (Told → Note): no path checks it where it is used
  NEEDED      DeskNeighbour: var shownBefore (Quiet, Told, Left → Told): no path checks it where it is used
  NEEDED      DeskNeighbour: var shownTo (Quiet, Told, Left → Told, Left): no path checks it where it is used
  NEEDED      DeskNeighbour: var readTo (Told → Quiet, Note): no path checks it where it is used
  NEEDED      DeskNeighbour: var reply (Told → Note): no path checks it where it is used
  NEEDED      DeskOwner: var shownBefore (Quiet, Told, Left → Told): no path checks it where it is used
  NEEDED      DeskOwner: var shownTo (Quiet, Told, Left → Told, Left): no path checks it where it is used
  NEEDED      DeskOwner: var readTo (Told → Quiet, Note): no path checks it where it is used
  NEEDED      DeskSecondSurveyor: var shownBefore (Quiet, Told, Left → Told): no path checks it where it is used
  NEEDED      DeskSecondSurveyor: var shownTo (Quiet, Told, Left → Told, Left): no path checks it where it is used
  NEEDED      DeskSecondSurveyor: var readTo (Told → Quiet, Note): no path checks it where it is used
  NEEDED      DeskSecondSurveyor: var reply (Told → Note): no path checks it where it is used
  NEEDED      DeskWorkmen: var shownBefore (Quiet, Told, Left → Told): no path checks it where it is used
  NEEDED      DeskWorkmen: var shownTo (Quiet, Told, Left → Told, Left): no path checks it where it is used
  NEEDED      DeskWorkmen: var readTo (Told → Quiet, Note): no path checks it where it is used
  NEEDED      DeskWorkmen: var reply (Told → Note): no path checks it where it is used
  NEEDED      Dispute: var key (Next → OwnerAppoints, NeighbourAppoints, AppointForThem, PickThird, ConfirmThird, ThirdOpen, Draft, Check, Decide, AwardOpen, Award, AppealWindow, Court, NoteCancelled, Final): no path checks it where it is used
  NEEDED      Dispute: var number (Next → Award, Court, NoteCancelled): no path checks it where it is used
  NEEDED      Dispute: var about (Next → WhatRemains, Draft, Decide, Award, Court, Final): no path checks it where it is used
  NEEDED      Dispute: var subject (Next → OwnerAppoints, NeighbourAppoints, PickThird, ConfirmThird, Draft, Check, Decide, Court): no path checks it where it is used
  NEEDED      Dispute: var knownFirst (Next → Known): no path checks it where it is used
  NEEDED      Dispute: var knownSecond (Next → Known): no path checks it where it is used
  NEEDED      Dispute: var knownThird (Next → Known): no path checks it where it is used
  NEEDED      Dispute: var first (Known, OwnerAppoints → NeighbourAppoints, AppointForThem, PickThird, ConfirmThird, ThirdOpen, Appointed, Draft, Check, Decide, AwardOpen): no path checks it where it is used
  NEEDED      Dispute: var second (Known, NeighbourAppoints, AppointForThem → PickThird, ConfirmThird, ThirdOpen, Appointed, Draft, Check, Decide, AwardOpen): no path checks it where it is used
  NEEDED      Dispute: var third (Known, NeighbourAppoints, PickThird → PickThird, ConfirmThird, Appointed, Check, Decide, AwardOpen): no path checks it where it is used
  NEEDED      Dispute: var terms (Known, Draft, Decide, Court → Check, Decide, Award, Court, Final): no path checks it where it is used
  NEEDED      Dispute: var remark (Known, ConfirmThird, Check, Court → PickThird, Draft, Decide): no path checks it where it is used
  NEEDED      Dispute: var granted (Known, Draft, Decide, Court → Check, Decide, Award, Court, Final): no path checks it where it is used
  NEEDED      Dispute: var workDay (Known, Draft, Decide, Court → Court, Final): no path checks it where it is used
  NEEDED      Dispute: var heardKeySettled (OwnerAppoints, NeighbourAppoints, AppointForThem, PickThird, ConfirmThird, ThirdOpen, Draft, Check, Decide, AwardOpen, AppealWindow, Court → OwnerAppoints, NeighbourAppoints, AppointForThem, PickThird, ConfirmThird, ThirdOpen, Draft, Check, Decide, AwardOpen, AppealWindow, Court): no path checks it where it is used
  NEEDED      Dispute: var together (OwnerAppoints → NeighbourAppoints): no path checks it where it is used
  NEEDED      Dispute: var stage (PickThird, ConfirmThird, PickThirdLate, ConfirmThirdLate, Draft, Check, Decide, DraftLate, CheckLate, DecideLate → ThirdOpen, AwardOpen): no path checks it where it is used
  NEEDED      Dispute: var courtWhy (Court → NoteCancelled): no path checks it where it is used
  NEEDED      DoorAskAccess: var neighbour (Open → Pass): no path checks it where it is used
  NEEDED      DoorAskAccess: var visitors (Open → Pass): no path checks it where it is used
  NEEDED      DoorAskAccess: var emergency (Open → Pass): no path checks it where it is used
  NEEDED      DoorGiveUp: var why (Open → Pass): no path checks it where it is used
  NEEDED      DoorNeighbourAppeals: var who (Open → Pass): no path checks it where it is used
  NEEDED      DoorNeighbourAppeals: var award (Open → Pass): no path checks it where it is used
  NEEDED      DoorNeighbourAppeals: var why (Open → Pass): no path checks it where it is used
  NEEDED      DoorOwnerAppeals: var award (Open → Pass): no path checks it where it is used
  NEEDED      DoorOwnerAppeals: var why (Open → Pass): no path checks it where it is used
  NEEDED      DoorProposeAgreement: var neighbour (Open → Pass): no path checks it where it is used
  NEEDED      DoorProposeAgreement: var terms (Open → Pass): no path checks it where it is used
  NEEDED      DoorProposeAgreement: var startDay (Open → Pass): no path checks it where it is used
  NEEDED      DoorReportDamage: var who (Open → Pass): no path checks it where it is used
  NEEDED      DoorReportDamage: var what (Open → Pass): no path checks it where it is used
  NEEDED      DoorServeCounterNotice: var who (Open → Pass): no path checks it where it is used
  NEEDED      DoorServeCounterNotice: var works (Open → Pass): no path checks it where it is used
  NEEDED      DoorServeCounterNotice: var benefit (Open → Pass): no path checks it where it is used
  NEEDED      Neighbour: var heardKeySettled (Answer, CountersOpen → CountersOpen): no path checks it where it is used
  NEEDED      Neighbour: var from (Answer, AnswerLate → NoteConsent): no path checks it where it is used
  NEEDED      Neighbour: var subject (Answer, AdditionsAgreed, AnswerLate → ToSurveyors): no path checks it where it is used
  NEEDED      Works: var ending (Notice, TakeDate, Gather, UntilStart, Start, DamageOpen → HowEnded, CloseMinor, CloseDone, CloseGivenUp, CloseForbidden): no path checks it where it is used
  NEEDED      Works: var what (Notice → GiveNotice, ShareStart, Finish): no path checks it where it is used
  NEEDED      Works: var days (Notice → GiveNotice): no path checks it where it is used
  NEEDED      Works: var costShare (Notice → GiveNotice): no path checks it where it is used
  NEEDED      Works: var why (Notice, Start, StartLate → ShareGivingUp): no path checks it where it is used
  NEEDED      Works: var lapseAt (TakeDate → Gather, Start): no path checks it where it is used
  NEEDED      Works: var heardOwnerGaveUp (TakeDate, Gather, UntilStart, Start, Finish → TakeDate, Gather, UntilStart, Start, Finish): no path checks it where it is used
  NEEDED      Works: var heardNothingPermitted (TakeDate, Gather, UntilStart, Start → TakeDate, Gather, UntilStart, Start): no path checks it where it is used
  NEEDED      Works: var startAt (Gather → UntilStart): no path checks it where it is used
  NEEDED      Works: var terms (Gather → Start, ShareStart, Finish): no path checks it where it is used
  NEEDED      Works: var heardTermsAmended (UntilStart, Start → UntilStart, Start): no path checks it where it is used
  NEEDED      Works: var note (Finish → ShareFinish): no path checks it where it is used
  NEEDED      Works: var startBuilding (BeginBuilding → TakeDate): no path checks it where it is used
  branches: 45 decision branches, 0 taken by a path
  BRANCH      Agreement/Next:isProposed: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Agreement/Next:over: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      AppealPeriod/Next:isMade: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      AppealPeriod/Next:over: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Counter/Next:isServed: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Counter/Next:over: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Counter/InTime:late: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Counter/InTime:alreadySettled: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Counter/InTime:inTime: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Damage/Next:isReportedNow: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Damage/Next:over: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Damage/Ruled:isRuled: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Damage/Ruled:notRuled: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Damage/Owed:nothingOwed: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Damage/Owed:somethingOwed: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/Next:isRaised: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/Next:over: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/Known:known: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/Known:none: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/WhatRemains:mustSettle: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/WhatRemains:canGiveUp: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/AppealWindow:isAppealed: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/AppealWindow:isSettled: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/AppealWindow:noAppeal: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Neighbour/CountersOpen:noneWaits: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Neighbour/CountersOpen:settledElsewhere: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Neighbour/AdditionsAgreed:contested: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Neighbour/AdditionsAgreed:nothingOpen: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Share/Write:taken: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Share/Write:written: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Works/TakeDate:isDated: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Works/TakeDate:wasGivenUp: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Works/TakeDate:isForbidden: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Works/Gather:allSettled: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Works/Gather:wasGivenUp: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Works/Gather:isForbidden: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Works/Gather:hasLapsed: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Works/UntilStart:isAmended: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Works/UntilStart:wasGivenUp: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Works/UntilStart:isForbidden: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Works/UntilStart:dateCame: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Works/HowEnded:wasMinor: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Works/HowEnded:wasAbandoned: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Works/HowEnded:wasFinished: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Works/HowEnded:wasForbidden: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
LAYERS FAILED: a route or rule finding above (ROUTE/RULE lines); the paths did not run
(the paths, run all the same with CHECK_LAYERS=0:)
PASS       given-up-2 (givenUp)
PASS       given-up-3 (givenUp)
PASS       given-up-4 (givenUp)
PASS       given-up-5 (givenUp)
PASS       given-up-6 (givenUp)
PASS       given-up (givenUp)
PASS       no-notice-needed (noNoticeNeeded)
PASS       not-allowed (notAllowed)
AMBIGUOUS  given-up-2: its checks also pass on given-up-3, given-up-4, given-up-5, given-up-6, given-up (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  given-up-3: its checks also pass on given-up-2, given-up-4, given-up-5, given-up-6, given-up (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  given-up-4: its checks also pass on given-up-2, given-up-3, given-up-5, given-up-6, given-up (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  given-up-5: its checks also pass on given-up-2, given-up-3, given-up-4, given-up-6, given-up (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  given-up-6: its checks also pass on given-up-2, given-up-3, given-up-4, given-up-5, given-up (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  given-up: its checks also pass on given-up-2, given-up-3, given-up-4, given-up-5, given-up-6 (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
```

**Shortened timers.** The library keeps the source's own times, so run as it is, a path that waits prints `NOT ENDED`. The paths above ran in copies whose timers pass at once (only the clock differs):

- the waits pass at once: every path no deadline ends;

To run them again, compile and check the model as a whole (`formalize3/check.sh model.json <work>`), or make a copy by hand: `node formalize3/compiler/short.ts <work> <copy> waits` (or `deadlines`), then the skill's `check.sh <copy>`.

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
COVER   Works/Notice: no run of the library sent gaveUpInstead: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
COVER   Works/UntilStart: no run of the library sent isAmended: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
COVER   Works/Start: no run of the library sent isAmended: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
COVER   Neighbour/AdditionsAgreed: no run of the library sent contested: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
COVER   Counter/InTime: no run of the library sent late: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
COVER   Counter/OwnerAnswers: no run of the library sent needsNoAnswer: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
COVER   Agreement/Sign: no run of the library sent cameTooLate: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
COVER   Dispute/Known: no run of the library sent known: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
COVER   Dispute/NeighbourAppoints: no run of the library sent appointsOwn: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
COVER   Dispute/Court: no run of the library sent changes: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
COVER   Dispute/ThirdOpen: no run of the library sent asksSecond: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
COVER   Damage/Owed: no run of the library sent nothingOwed: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
PHASE   Works/Ending: dissolved into its parent: its steps share no cell of their own (1 cross it) (a composite groups states that share cells)
EVENT   Neighbour/Answer: isAgreed → the end settledElsewhere: sent as settledElsewhere
EVENT   Neighbour/CountersOpen: isAgreed → the end settledElsewhere: sent as settledElsewhere
EVENT   Neighbour/NoteConsent: isConsented → the end consented: sent as consented
EVENT   Neighbour/NoteConsent: cameSecond → the end settledElsewhere: sent as settledElsewhere
EVENT   Neighbour/ToSurveyors: isDisputed → the end inDispute: sent as inDispute
EVENT   Counter/Next: hasStarted → the end over: sent as over
EVENT   Agreement/Next: hasStarted → the end over: sent as over
EVENT   Dispute/Next: allSettledNow → the end over: sent as over
EVENT   Dispute/Quit: isGivenUp → the end dropped: sent as dropped
EVENT   AppealPeriod/Next: noneComes → the end over: sent as over
EVENT   Damage/Next: nothingComes → the end over: sent as over
```

## Acceptance criteria nothing proves

None: each has a check, a judge or a person (MAPPING.md).

## Review

Three readers who did not write the library read the source and every process as generated, each following one kind of thread to its end: what people say (words), what is promised or bounded (bounds), what the work finds or makes (results).

| round | read | sent to the writer | left open | dropped (quote what is not there) |
| --- | --- | --- | --- | --- |
| 1 | bounds | 4 | 3 | 0 |
| 1 | results | 5 | 6 | 0 |
| 1 | words | 7 | 5 | 0 |
| 2 | bounds | 1 | 2 | 0 |
| 2 | results | 2 | 2 | 0 |
| 2 | words | 2 | 0 | 0 |

Sent to the writer:

- high `Dispute/Award`: The award notices are built with `string(string(("")))`, so both owners read "Award , between you and …" and are never told its number, which both appeal doors require. A guessed wrong number is dropped with no reply, or, at DoorOwnerAppeals, lands on another dispute's award, so the intended award becomes final after 14 days and the work may start. (it says: "You can appeal against an award at a county court within 14 days of receiving it.") Suggested: Put the award's number in `facts/awards.json` into both notices, and tell the appellant when a number matches no award of theirs.
- high `Works/BeginBuilding`: Only 4 Damage and 4 Dispute storylines are started, while reports and disputes are unlimited. A 5th damage report is never asked about, so Working/DamageOpen waits for ever; a 5th dispute (for example two on the works and three on damage) gets no surveyors, so its neighbour or damage is never settled. (it says: "protect your neighbour’s property from damage caused by the works, and fix or pay for any damage that is caused") Suggested: Start a storyline for each new entry of damages and disputes instead of a fixed four.
- medium `Dispute/Court`: If the county court declines the form, the `upholds` event records `unanswered` and goes to Final. The appealed award is then settled as if the court had decided it, and the work may start while the appeal is undecided. (it says: "You need to file an appellant’s notice in a county court, explaining why you’re appealing.") Suggested: Keep the appeal open on `declined` (make the question not declinable, or ask again), so that nothing becomes final until the court decides.
- medium `DoorOwnerAppeals/Pass`: Neither appeal door checks that the award is still within its 14 days (or is the dispute's latest). A late appeal is recorded and both owners are told "Nothing starts until the county court has decided" ("not final"), but Dispute/AppealWindow has already closed, no court is asked and the work goes ahead; DoorNeighbourAppeals/Pass does the same. (it says: "You can appeal against an award at a county court within 14 days of receiving it.") Suggested: Record the appeal only while that award's 14 days run, and otherwise tell the appellant it is too late.
- high `Dispute/Award`: The award notices are written as "Award " + string(""), so neither owner nor neighbour is ever told the award's number. Both appeal doors require that number and write nothing, not even a reply, when it does not match, so an owner who guesses wrong believes they appealed while the award becomes final after 14 days. (it says: "You can appeal against an award at a county court within 14 days of receiving it.") Suggested: Put the award's number (the one `awards` will give it) into both award notices.
- high `Works/BeginBuilding`: Only 3 Counter, 3 Agreement, 4 Damage and 4 Dispute slots are started, and each handles one entry. A 5th damage report or dispute, or a 4th counter notice, is never handled, so DamageOpen or CountersOpen waits on it for ever or until the notice lapses. A 4th proposed agreement, which TellUnsigned invites, never reaches the neighbour and the owner is not told. (it says: "fix or pay for any damage that is caused") Suggested: Start a handler for every entry as it arrives, for example by having each slot take the next entry when it finishes, with no fixed count.
- high `DoorOwnerAppeals/Pass`: Both appeal doors stay open until the run closes and record any appeal against any existing award, however old. An appeal made after the 14 days, or after the award was settled, tells both sides "Nothing starts until the county court has decided" or "It is not final", but no state reads it: no court is asked and the work starts. (it says: "You can appeal against an award at a county court within 14 days of receiving it.") Suggested: Accept an appeal only while the award's appeal window is open (and it is the latest award of its dispute), and otherwise tell the sender it was not lodged and why.
- high `Agreement/Sign`: Once a neighbour has consented, a proposal the owner then signs (for example for an earlier start) hits `overtaken` at once. The neighbour is never asked and the owner is told nothing, so a written agreement to start earlier cannot be made after consent. (it says: "They wait for the start date in the notice unless the neighbour agrees in writing to an earlier one.") Suggested: Let an agreement still be put to a neighbour who is settled by consent and amend the settled terms and start day, and tell the owner whenever a proposal is dropped.
- low `Works/Building`: When the notice lapses, `hasLapsed` or `ranOut` goes back to Notifying without telling any neighbour or surveyor. Neighbours who consented or received an award are not told it no longer holds, and surveyors with open tasks are simply dropped, until and unless a new notice is given. Suggested: Write notices to the neighbours and appointed surveyors that the notice has lapsed before asking the owner for a new one.
- high `Dispute/Award`: The award notice to both owners reads "Award , between you and …": the number is `string(string(("")))`, always empty, yet both appeal doors require it. A wrong guess by a neighbour is silently dropped. With two awards, the owner's wrong guess attaches the appeal to the other dispute, and the intended award becomes final. (it says: "You can appeal against an award at a county court within 14 days of receiving it.") Suggested: Put the award's own number (its `n` in `awards`) into both notices, or have the appeal doors offer the appellant's open awards.
- high `DoorNeighbourAppeals, DoorServeCounterNotice, DoorProposeAgreement`: The neighbour's name is free text and later matched exactly. A misspelt appeal writes nothing and tells nobody. A misspelt proposal gets no Agreement. A misspelt counter notice is put to the owner but ignored by Neighbour/CountersOpen and NoteConsent, so the neighbour is settled without the additional works, even refused ones. (it says: "serve a counter notice requesting additional works be done at the same time") Suggested: Offer the known neighbour names as the only choices (also in DoorAskAccess and DoorReportDamage), or reject an unknown name and tell the speaker.
- high `Neighbour/ToSurveyors`: The dispute subject says only that the neighbour refused or was silent, and no surveyor or court message reads the notice's `what` or `share`. Surveyors are asked how much of the planned work is permitted and who pays, without ever being told what the work is or what share the owner asks. (it says: "what work should happen") Suggested: Put the notice's planned work and cost share into the dispute subject, or into the surveyors' and court's messages.
- high `Agreement/Sign`: Once a neighbour has consented or has an award, `settled` exists, so a later proposal (such as an earlier start both now accept) ends `overtaken` at once. The neighbour is never asked, the owner is never told, and the work waits for the old date. (it says: "They wait for the start date in the notice unless the neighbour agrees in writing to an earlier one.") Suggested: Let a written agreement signed after consent or award, and before the work starts, replace the terms and start day in `settled`; otherwise tell the owner it cannot.
- high `DoorOwnerAppeals/Pass, DoorNeighbourAppeals/Pass`: An appeal filed after the 14 days, or against a superseded award, is accepted, and both owners are told that nothing starts until the county court has decided. The Dispute no longer listens, no court is asked, and Works can offer the start and begin the work. (it says: "You can appeal against an award at a county court within 14 days of receiving it.") Suggested: Accept an appeal only while that award's appeal window or court step is open, and otherwise tell the appellant it is too late.
- high `Dispute/Appealing`: When the court cancels an award, the run goes straight back to Awarding and writes no notice. Neither owner is told that the award they received is cancelled or why; only the surveyors see the court's reason. (it says: "The court can uphold, change or cancel (rescind) the award") Suggested: On `cancels`, tell the owner and the neighbour that the award is cancelled, why, and that a fresh one will be made.
- medium `Dispute/Award`: The start day a surveyor or the court sets is kept only in `workDay`, not in the award's terms. The second surveyor agrees without seeing it, and neither owner is told it with the award, so they cannot appeal against it. (it says: "how and when it will be carried out") Suggested: Add the start day to the award text shown in Check, Decide, Court and the award notices.
- low `Counter/NoteLate`: NoteLate now tells only the neighbour that a counter notice does not count, whereas the former TellLate also told the owner. For a late or already-settled notice, the owner has just been told by the door "You have 14 days to consent in writing", and is then never asked and never told that it is void. (it says: "A counter notice must be served within a month of the first notice.") Suggested: Add an owner notice to NoteLate's writes saying that the counter notice does not count and needs no answer.
- high `Counter/NoteLate`: NoteLate now writes a notice to the neighbour only; the owner's notice the old TellLate wrote is gone. When a counter notice is late, or comes after the neighbour is settled, the owner has already been told by the door "You have 14 days to consent in writing" and is never told that it does not count and no question will come. (it says: "A counter notice must be served within a month of the first notice.") Suggested: Have NoteLate also write an owner notice saying that this counter notice does not count, why, and that no answer is needed.
- low `Agreement/NoteUnsigned`: On `cameTooLate` the owner is told "Everything goes on as before; you can propose another", but the work has started and DoorProposeAgreement is closed. The neighbour, whose question is withdrawn, is told nothing. (it says: "Any agreement you reach should be in writing.") Suggested: When the work has started, say to both that the proposal lapsed unsigned because the work began, without inviting another.
- high `Counter/NoteLate`: The rewrite dropped the notice to the owner that the old TellLate gave. A counter notice served late, or after the neighbour is settled, leaves the owner holding the door's "You have 14 days to consent in writing" and never told it does not count. The same happens when `needsNoAnswer` takes away the owner's open question, and then the neighbour is also given the month-or-settled reason although the owner was never told anything. (it says: "A counter notice must be served within a month of the first notice.") Suggested: Add an owner notice to NoteLate's writes saying that this neighbour's counter notice (the works) does not count, why, and that no answer is needed.
- medium `DoorNeighbourAppeals/Pass, DoorOwnerAppeals/Pass`: The earlier late-appeal finding is only partly put right: the doors test no 14 days, only that the award is not yet settled, so while the court is deciding one side's appeal the other side can appeal after day 14. Both are told it is lodged, but Dispute/Court leaves it out of the appeal shown to the court by its `p.at <= a.at + 14 days` filter, so the appellant waits for a ruling on reasons nobody reads. (it says: "You can appeal against an award at a county court within 14 days of receiving it.") Suggested: Have both doors refuse an appeal made more than 14 days after the award's `at`, with the existing "not lodged" notice.

What the last round sent back was then checked by code only.

Open, each worth an issue:

- medium `Works/BeginBuilding`: Only 3 Counter storylines are started for each notice, and late counter notices use them up too. A 4th counter notice (for example two from each of two neighbours) is never put to the owner, although they were told they have 14 days to consent; if it was in time, Neighbour/CountersOpen waits for its answer until the notice lapses. (it says: "you must do the same with any counter notice") Suggested: Start a Counter storyline for every counter notice served.
- medium `Works/BeginBuilding`: Only 3 Agreement storylines are started for each notice, across all neighbours. A 4th proposal is written to `proposals` but never put to the neighbour and the owner hears nothing, although Agreement/TellUnsigned told them "you can propose another"; a real agreement can then not end the dispute. (it says: "Any agreement you reach should be in writing.") Suggested: Start an Agreement storyline for every proposal made.
- medium `Counter/OwnerAnswers`: Silence at day 14 starts a dispute whose award can be made before the month for a counter notice ends. A counter notice served after that award but before it is final passes InTime; if the owner refuses or stays silent, the neighbour is told surveyors will settle it, but no surveyor is ever asked and Dispute/Final settles the old award. (it says: "A counter notice must be served within a month of the first notice.") Suggested: When a contested counter notice arrives after the award was drafted or made, send the dispute back to Awarding so the award covers it before it becomes final.
- medium `DoorProposeAgreement/Pass`: The neighbour's name is free text. A proposal whose name does not match exactly is written to `proposals`, filtered out by Agreement/Asleep, and nobody is told. An appeal by a neighbour whose typed name differs from the award's name is likewise silently discarded by DoorNeighbourAppeals/Pass, and a counter notice under a differing name is left out of that neighbour's settlement. (it says: "Any agreement you reach should be in writing.") Suggested: Restrict the name to the listed neighbours, or tell the sender at once that nothing was recorded.
- medium `Dispute/Draft`: The messages of the surveyors, the court, OwnerAppoints and Agreement/Sign list every counter notice of the neighbour as additional works, including one Counter/TellLate told both does not count, and they never say whether the owner consented. A surveyor, told the award covers additional works, can then award late works, or reopen ones already agreed. (it says: "A counter notice must be served within a month of the first notice.") Suggested: List only counter notices served in time, each with the owner's answer from `additions`.
- medium `Counter/OwnerAnswers`: Counter does not watch whether the neighbour gets settled, or an award written, while the owner's answer is open or before the counter notice arrives in the appeal window. A refusal or silence then tells the neighbour "surveyors will settle them" although no surveyor or state will take the works up again, and the award or agreement stands without them. (it says: "serve a counter notice requesting additional works be done at the same time") Suggested: Have Counter and the Dispute react to each other: send a contested counter notice back into an award not yet final, or tell both truthfully that the works are not covered.
- medium `Dispute/Court`: If the county court declines the task, the event is `upholds` with courtVerdict "unanswered", which nothing reads. The award goes to Final and both are told it is settled by award, although the appeal was never decided, and the work may start. (it says: "You can appeal against an award at a county court within 14 days of receiving it.") Suggested: Keep the appeal open (ask the court again) when it gives no decision, and tell both owners.
- medium `Dispute/Appealing`: When the court cancels an award, the dispute goes straight back to Awarding and only the first surveyor sees the reason. Neither the owner nor the neighbour is told that the award they received is cancelled; their last word is the award and the appeal. (it says: "You can appeal against an award at a county court within 14 days of receiving it.") Suggested: On `cancels`, write notices to both owners with the court's reasons before returning to Awarding.
- medium `Dispute/Decide`: The award's start day is kept apart from its terms and is not shown to the second or third surveyor or the court. If the third surveyor leaves the optional start day empty, workDay is reset to the notice's day, so a later start the first surveyor set is lost without anyone seeing it, and the work may start early. (it says: "how and when it will be carried out") Suggested: Show the drafted start day to the checker, third surveyor, court and both owners, and keep it (vars.workDay) when Decide gives none.
- medium `Works/BeginBuilding`: Only 3 Counter, 3 Agreement, 4 Damage and 4 Dispute instances exist, while the doors accept any number. A 4th counter notice is never put to the owner and blocks CountersOpen, a 4th proposal is silently never put to the neighbour, and a 5th damage can never be closed, so the run cannot finish. Suggested: Start an instance for every entry as it appears, or refuse the entry and tell the speaker once the limit is reached.
- medium `Dispute/Awarding`: The surveyor, court and agreement messages list every counter notice of the neighbour, including ones already rejected as too late, and never read `additions`. The surveyors cannot tell which additional works the owner consented to, which were refused and why, and which do not count. (it says: "Written consent adds the works to what is agreed") Suggested: List only counter notices served in time, each with the owner's answer and reason from `additions`.
- medium `Counter/OwnerAnswers`: This task does not hear that the two have settled by written agreement, additional works included. It stays open, and on refusal or 14 days' silence the neighbour is told the owner has not consented and surveyors will settle the works, although no dispute remains. Suggested: Leave OwnerAnswers when `settled` holds this key, and send no such notice.
- medium `Dispute/Appealing/Court`: A court that declines the task counts as `upholds`: the appealed award is written as settled and both are told so, though the court decided nothing and the appellant's reasons went unanswered. (it says: "The court can uphold, change or cancel (rescind) the award") Suggested: Make the decision non-declinable, or keep the appeal open and ask the court again.
- medium `Dispute/Appointing/OwnerAppoints`: Declining OwnerAppoints, AppointForThem, ThirdOpen or AwardOpen over planned work, or declining Works/Finish, gives the whole building work up and tells neighbours and workmen. None of these messages says that declining does that. Suggested: State in each message that declining gives the work up, or take giving up only from an explicit answer.
- medium `Counter/OwnerAnswers`: A neighbour's counter notices are now asked one at a time, but each 14-day limit still runs from when that notice was served. If the first stays open until its limit, a second one served soon after is first asked with almost no time or an expired deadline, and is recorded as "The owner did not answer within 14 days." and sent to the surveyors, although the owner never had a form to consent on. (it says: "Your neighbour must let you know in writing within 14 days if they consent to your notice, and you must do the same with any counter notice.") Suggested: Put every unanswered counter notice to the owner as soon as it is served (one instance or one ask per notice, or one ask covering all pending ones), so each gets its full 14 days.
- low `DoorOwnerAppeals/Pass`: The 14-day fix is incomplete while a court case is pending: neither appeal door (DoorNeighbourAppeals/Pass too) checks the time, only that nothing is settled yet. A second side's appeal made after its 14 days is recorded and both are told of it as lodged, but Dispute/Court leaves it out of what the court sees, and the appellant is never told it was too late. (it says: "You can appeal against an award at a county court within 14 days of receiving it.") Suggested: Have the doors compare the award's time plus 14 days with the time of the appeal (or write a follow-up notice for an appeal filed late), and tell the appellant it is too late.
- medium `Counter/Next`: Counter notices of one neighbour are now asked one at a time, but each one's replyBy still runs from when it was served. If two are served close together and the owner leaves the first unanswered, the second is first put to the owner with its 14 days all but over. It is then recorded as "The owner did not answer within 14 days" and sent to surveyors, although the owner had no way to consent to it. (it says: "you must do the same with any counter notice") Suggested: Ask every served counter notice without waiting for the one before, or put all unanswered ones into the same question.
- medium `Counter/OwnerAnswers`: A counter notice served in time, whose answer is still open when the two sign an agreement or an award settles them (`needsNoAnswer`), goes to NoteLate. The neighbour is told it "does not count" because it counts only within a month and until settled, and it is recorded so, although it was in time and the agreement they signed listed its works. (it says: "A counter notice must be served within a month of the first notice.") Suggested: Give `needsNoAnswer` its own note and notice to both sides, saying that the agreement or award now covers the counter notice, not that it was invalid.

## Findings

- untested `cover:Works/Notice`: no run of the library sent gaveUpInstead: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
- untested `cover:Works/UntilStart`: no run of the library sent isAmended: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
- untested `cover:Works/Start`: no run of the library sent isAmended: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
- untested `cover:Neighbour/AdditionsAgreed`: no run of the library sent contested: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
- untested `cover:Counter/InTime`: no run of the library sent late: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
- untested `cover:Counter/OwnerAnswers`: no run of the library sent needsNoAnswer: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
- untested `cover:Agreement/Sign`: no run of the library sent cameTooLate: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
- untested `cover:Dispute/Known`: no run of the library sent known: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
- untested `cover:Dispute/NeighbourAppoints`: no run of the library sent appointsOwn: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
- untested `cover:Dispute/Court`: no run of the library sent changes: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
- untested `cover:Dispute/ThirdOpen`: no run of the library sent asksSecond: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
- untested `cover:Damage/Owed`: no run of the library sent nothingOwed: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
- unchecked `needed:Agreement`: var number (Next → NoteSigned, NoteUnsigned): no path checks it where it is used
- unchecked `needed:Agreement`: var terms (Next → Sign, NoteAgreement, Amend): no path checks it where it is used
- unchecked `needed:Agreement`: var startDay (Next → Sign, NoteAgreement, Amend): no path checks it where it is used
- unchecked `needed:Agreement`: var refusal (Sign, SignLate → NoteUnsigned): no path checks it where it is used
- unchecked `needed:AppealPeriod`: var ref (Next → ClosePeriod): no path checks it where it is used
- unchecked `needed:AppealPeriod`: var closesAt (Next → Period): no path checks it where it is used
- unchecked `needed:Counter`: var number (Next → NoteLate, NoteAnswer): no path checks it where it is used
- unchecked `needed:Counter`: var works (Next → NoteLate, OwnerAnswers, NoteAnswer): no path checks it where it is used
- unchecked `needed:Counter`: var benefit (Next → OwnerAnswers): no path checks it where it is used
- unchecked `needed:Counter`: var servedAt (Next → InTime): no path checks it where it is used
- unchecked `needed:Counter`: var replyBy (Next → OwnerAnswers): no path checks it where it is used
- unchecked `needed:Counter`: var voidWhy (InTime, OwnerAnswers → NoteLate): no path checks it where it is used
- unchecked `needed:Counter`: var agreed (OwnerAnswers, OwnerAnswersLate → NoteAnswer): no path checks it where it is used
- unchecked `needed:Counter`: var why (OwnerAnswers, OwnerAnswersLate → NoteAnswer): no path checks it where it is used
- unchecked `needed:Damage`: var number (Next → Close): no path checks it where it is used
- unchecked `needed:Damage`: var what (Next → PutRight, Confirm, DamageToSurveyors): no path checks it where it is used
- unchecked `needed:Damage`: var key (Next → DamageToSurveyors, Ruling): no path checks it where it is used
- unchecked `needed:Damage`: var ruling (Next, Ruling → PutRight, Ruled): no path checks it where it is used
- unchecked `needed:Damage`: var missing (Next, PutRight, Confirm, ConfirmLate, Ruling → PutRight, DamageToSurveyors): no path checks it where it is used
- unchecked `needed:Damage`: var how (PutRight, Ruling → Confirm, Close): no path checks it where it is used
- unchecked `needed:Damage`: var owed (Ruling → Owed): no path checks it where it is used
- unchecked `needed:DeskFirstSurveyor`: var shownBefore (Quiet, Told, Left → Told): no path checks it where it is used
- unchecked `needed:DeskFirstSurveyor`: var shownTo (Quiet, Told, Left → Told, Left): no path checks it where it is used
- unchecked `needed:DeskFirstSurveyor`: var readTo (Told → Quiet, Note): no path checks it where it is used
- unchecked `needed:DeskFirstSurveyor`: var reply (Told → Note): no path checks it where it is used
- unchecked `needed:DeskNeighbour`: var shownBefore (Quiet, Told, Left → Told): no path checks it where it is used
- unchecked `needed:DeskNeighbour`: var shownTo (Quiet, Told, Left → Told, Left): no path checks it where it is used
- unchecked `needed:DeskNeighbour`: var readTo (Told → Quiet, Note): no path checks it where it is used
- unchecked `needed:DeskNeighbour`: var reply (Told → Note): no path checks it where it is used
- unchecked `needed:DeskOwner`: var shownBefore (Quiet, Told, Left → Told): no path checks it where it is used
- unchecked `needed:DeskOwner`: var shownTo (Quiet, Told, Left → Told, Left): no path checks it where it is used
- unchecked `needed:DeskOwner`: var readTo (Told → Quiet, Note): no path checks it where it is used
- unchecked `needed:DeskSecondSurveyor`: var shownBefore (Quiet, Told, Left → Told): no path checks it where it is used
- unchecked `needed:DeskSecondSurveyor`: var shownTo (Quiet, Told, Left → Told, Left): no path checks it where it is used
- unchecked `needed:DeskSecondSurveyor`: var readTo (Told → Quiet, Note): no path checks it where it is used
- unchecked `needed:DeskSecondSurveyor`: var reply (Told → Note): no path checks it where it is used
- unchecked `needed:DeskWorkmen`: var shownBefore (Quiet, Told, Left → Told): no path checks it where it is used
- unchecked `needed:DeskWorkmen`: var shownTo (Quiet, Told, Left → Told, Left): no path checks it where it is used
- unchecked `needed:DeskWorkmen`: var readTo (Told → Quiet, Note): no path checks it where it is used
- unchecked `needed:DeskWorkmen`: var reply (Told → Note): no path checks it where it is used
- unchecked `needed:Dispute`: var key (Next → OwnerAppoints, NeighbourAppoints, AppointForThem, PickThird, ConfirmThird, ThirdOpen, Draft, Check, Decide, AwardOpen, Award, AppealWindow, Court, NoteCancelled, Final): no path checks it where it is used
- unchecked `needed:Dispute`: var number (Next → Award, Court, NoteCancelled): no path checks it where it is used
- unchecked `needed:Dispute`: var about (Next → WhatRemains, Draft, Decide, Award, Court, Final): no path checks it where it is used
- unchecked `needed:Dispute`: var subject (Next → OwnerAppoints, NeighbourAppoints, PickThird, ConfirmThird, Draft, Check, Decide, Court): no path checks it where it is used
- unchecked `needed:Dispute`: var knownFirst (Next → Known): no path checks it where it is used
- unchecked `needed:Dispute`: var knownSecond (Next → Known): no path checks it where it is used
- unchecked `needed:Dispute`: var knownThird (Next → Known): no path checks it where it is used
- unchecked `needed:Dispute`: var first (Known, OwnerAppoints → NeighbourAppoints, AppointForThem, PickThird, ConfirmThird, ThirdOpen, Appointed, Draft, Check, Decide, AwardOpen): no path checks it where it is used
- unchecked `needed:Dispute`: var second (Known, NeighbourAppoints, AppointForThem → PickThird, ConfirmThird, ThirdOpen, Appointed, Draft, Check, Decide, AwardOpen): no path checks it where it is used
- unchecked `needed:Dispute`: var third (Known, NeighbourAppoints, PickThird → PickThird, ConfirmThird, Appointed, Check, Decide, AwardOpen): no path checks it where it is used
- unchecked `needed:Dispute`: var terms (Known, Draft, Decide, Court → Check, Decide, Award, Court, Final): no path checks it where it is used
- unchecked `needed:Dispute`: var remark (Known, ConfirmThird, Check, Court → PickThird, Draft, Decide): no path checks it where it is used
- unchecked `needed:Dispute`: var granted (Known, Draft, Decide, Court → Check, Decide, Award, Court, Final): no path checks it where it is used
- unchecked `needed:Dispute`: var workDay (Known, Draft, Decide, Court → Court, Final): no path checks it where it is used
- unchecked `needed:Dispute`: var heardKeySettled (OwnerAppoints, NeighbourAppoints, AppointForThem, PickThird, ConfirmThird, ThirdOpen, Draft, Check, Decide, AwardOpen, AppealWindow, Court → OwnerAppoints, NeighbourAppoints, AppointForThem, PickThird, ConfirmThird, ThirdOpen, Draft, Check, Decide, AwardOpen, AppealWindow, Court): no path checks it where it is used
- unchecked `needed:Dispute`: var together (OwnerAppoints → NeighbourAppoints): no path checks it where it is used
- unchecked `needed:Dispute`: var stage (PickThird, ConfirmThird, PickThirdLate, ConfirmThirdLate, Draft, Check, Decide, DraftLate, CheckLate, DecideLate → ThirdOpen, AwardOpen): no path checks it where it is used
- unchecked `needed:Dispute`: var courtWhy (Court → NoteCancelled): no path checks it where it is used
- unchecked `needed:DoorAskAccess`: var neighbour (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorAskAccess`: var visitors (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorAskAccess`: var emergency (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorGiveUp`: var why (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorNeighbourAppeals`: var who (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorNeighbourAppeals`: var award (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorNeighbourAppeals`: var why (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorOwnerAppeals`: var award (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorOwnerAppeals`: var why (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorProposeAgreement`: var neighbour (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorProposeAgreement`: var terms (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorProposeAgreement`: var startDay (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorReportDamage`: var who (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorReportDamage`: var what (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorServeCounterNotice`: var who (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorServeCounterNotice`: var works (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorServeCounterNotice`: var benefit (Open → Pass): no path checks it where it is used
- unchecked `needed:Neighbour`: var heardKeySettled (Answer, CountersOpen → CountersOpen): no path checks it where it is used
- unchecked `needed:Neighbour`: var from (Answer, AnswerLate → NoteConsent): no path checks it where it is used
- unchecked `needed:Neighbour`: var subject (Answer, AdditionsAgreed, AnswerLate → ToSurveyors): no path checks it where it is used
- unchecked `needed:Works`: var ending (Notice, TakeDate, Gather, UntilStart, Start, DamageOpen → HowEnded, CloseMinor, CloseDone, CloseGivenUp, CloseForbidden): no path checks it where it is used
- unchecked `needed:Works`: var what (Notice → GiveNotice, ShareStart, Finish): no path checks it where it is used
- unchecked `needed:Works`: var days (Notice → GiveNotice): no path checks it where it is used
- unchecked `needed:Works`: var costShare (Notice → GiveNotice): no path checks it where it is used
- unchecked `needed:Works`: var why (Notice, Start, StartLate → ShareGivingUp): no path checks it where it is used
- unchecked `needed:Works`: var lapseAt (TakeDate → Gather, Start): no path checks it where it is used
- unchecked `needed:Works`: var heardOwnerGaveUp (TakeDate, Gather, UntilStart, Start, Finish → TakeDate, Gather, UntilStart, Start, Finish): no path checks it where it is used
- unchecked `needed:Works`: var heardNothingPermitted (TakeDate, Gather, UntilStart, Start → TakeDate, Gather, UntilStart, Start): no path checks it where it is used
- unchecked `needed:Works`: var startAt (Gather → UntilStart): no path checks it where it is used
- unchecked `needed:Works`: var terms (Gather → Start, ShareStart, Finish): no path checks it where it is used
- unchecked `needed:Works`: var heardTermsAmended (UntilStart, Start → UntilStart, Start): no path checks it where it is used
- unchecked `needed:Works`: var note (Finish → ShareFinish): no path checks it where it is used
- unchecked `needed:Works`: var startBuilding (BeginBuilding → TakeDate): no path checks it where it is used

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `no-notice-needed` | `noNoticeNeeded` | ends noNoticeNeeded, with Works side by side; 2 answers (speculative) |
| `given-up` | `givenUp` | ends givenUp, with Works, Neighbour, Dispute, Agreement side by side; 18 answers (speculative) |
| `not-allowed` | `notAllowed` | ends notAllowed, with Works, Neighbour, Dispute, AppealPeriod side by side; 16 answers (speculative) |
| `given-up-2` | `givenUp` | ends givenUp, with Works, Neighbour, Dispute side by side; 18 answers (speculative) |
| `given-up-3` | `givenUp` | ends givenUp, with Works, Neighbour, Dispute, Agreement side by side; 16 answers (speculative) |
| `given-up-4` | `givenUp` | ends givenUp, with Works side by side; 5 answers (speculative) |
| `given-up-5` | `givenUp` | ends givenUp, with Works, Neighbour, Dispute side by side; 13 answers (speculative) |
| `given-up-6` | `givenUp` | ends givenUp, with Works, Neighbour, Dispute side by side; 18 answers (speculative) |

Notes:
- the walks stopped after 57: out of time
- 57 walks on the engine, 43 with the clock going on: 57 came to an end, 8 are kept as paths

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `i1` | The wall is shared with two neighbours. One consents in writing, the other refuses. Does each neighbour follow their own route, and may any of the work start before both are settled? | Yes. Each affected neighbour gets their own notice and follows their own route to written consent, written agreement or an award, and the notifiable work waits until every one of them is settled. The text says "You must tell your neighbours" and that a neighbour can consent or refuse; handling each separately and holding the work until all are settled is practice, not text. | fact | One Neighbour process per neighbour; condition everyoneSettled before Works/UntilStart. |
| `i2` | The neighbour consents in writing after 5 days, and the notice gave a start date 2 months away. May the owner start at once, or must they wait for that date? | They wait for the start date in the notice unless the neighbour agrees in writing to an earlier one. The text requires notice "between 2 months and a year before you plan to start"; that the neighbour may waive this in writing is practice (it matches the 1996 Act), not text. | fact | Neighbour/Answer (earliest), Gather sets startAt, Works/UntilStart. |
| `i3` | On day 14 the neighbour has not consented or refused. The dispute process would start, yet a counter notice may be served within a month. If a counter notice arrives on day 20, which route does the run take? | Silence at day 14 starts the dispute process ("The dispute resolution process will also start if they do not respond to your notice within the given time"), and a counter notice served within a month is still accepted. One change to your default: the owner agreeing to the counter notice does not by itself end the dispute, because the neighbour has not consented to the original work. It ends only if both sides agree in writing on the original work and the additions; otherwise both go to the surveyors. How the two time limits combine is practice, not text. | fact | Neighbour/Answer deadline, Counter/InTime, Agreement/Sign. |
| `i4` | The neighbour serves a counter notice asking for additional works. The owner refuses it, or says nothing for 14 days. What happens next? | A refusal, or no written consent within 14 days, puts the counter notice requests into dispute and to the surveyors, who settle them in the award along with anything else unresolved. Written consent adds the works to what is agreed, and the neighbour is settled only if the original work is also consented to or agreed in writing. The text says "you must do the same with any counter notice"; treating silence or refusal as a dispute is practice. | fact | Counter/OwnerAnswers and its deadline, Neighbour/AdditionsAgreed, the message of Dispute/Draft. |
| `i5` | The neighbour has refused, but before the award is made the two sides talk and reach a written agreement. Does that end the dispute, or must the surveyors still make an award? | A written agreement covering all the disputed points, made before the award, ends the dispute and the work goes ahead on the agreed terms. The text says "Any agreement you reach should be in writing" and requires a surveyor only if you "cannot agree"; applying this mid-dispute is practice. An oral understanding does not end it. | fact | Door ProposeAgreement, process Agreement; Dispute ends on keySettled. |
| `i6` | A dispute has started and the neighbour neither joins in appointing a surveyor nor names their own. How long does the owner wait before appointing one on the neighbour's behalf? | The owner asks the neighbour in writing to appoint and allows 10 days. On a refusal, or once the 10 days pass, the owner appoints a surveyor for them, who cannot be the owner ("You cannot act as your own surveyor"). The text gives the right ("if they refuse or fail to do so themselves"); the 10 days is practice, taken from the 1996 Act. | fact | Dispute/NeighbourAppoints (10 days), Dispute/AppointForThem. |
| `i7` | Each side has appointed its own surveyor, and the two cannot agree on the award. Who decides? | A third surveyor decides the points the two cannot agree, and the award is then made. This is practice, not text: under the 1996 Act the two surveyors select the third one at the start, before any disagreement, and either surveyor or either owner may then refer the dispute to them. | fact | Dispute/PickThird, ConfirmThird, Decide. |
| `i8` | The award has been received and nobody has appealed yet. May the work start straight away, or must it wait until the 14 days have passed and any appeal, by either side, is decided? | Either owner may appeal. I would accept holding the work until the 14 days have passed without an appeal, or until any appeal is decided. The text only gives the right to appeal "within 14 days of receiving it" and does not say work is barred meanwhile, but a careful owner does not start work that the court may change. | assume | Doors OwnerAppeals and NeighbourAppeals, Dispute/AppealWindow. |
| `i9` | An appeal reaches the county court. Which decisions can it give, and where does each lead? | The court can uphold, change or cancel (rescind) the award; this is practice, as the text only says you can appeal. Upheld or changed, the work follows the award as it then stands. One change to your default: cancelling an award does not by itself forbid the work. The matter goes back to the surveyors for a fresh award, unless the owners agree in writing or the owner gives up. The run ends as not allowed as planned only if the court's decision rules the work out. | fact | Dispute/Court: cancels leads back to Awarding, rulesOut to notAllowed (condition nothingPermitted). |
| `i10` | The award permits the work only in a changed form, or refuses part of it. Does the run end as not allowed as planned, or can the owner carry on with what the award permits? | The owner may carry out what the award (or court) permits, or give up, and the run ends as not allowed as planned only when none of the planned work is permitted. This fits the text's three endings ("done, given up, or not allowed as planned") and its statement that neighbours "can affect how and when your works are carried out". | assume | Works/Start; condition nothingPermitted. |
| `i11` | The dispute drags on, or the owner delays, and a year passes after the notice without the work starting. Can the work still start on that notice? | No. A notice lapses if the work has not started within a year of it, so the owner serves a new notice and each neighbour answers afresh, or gives up. The text says "between 2 months and a year before you plan to start"; the lapse is practice (the 1996 Act's 12 months). Work started in time does not lapse merely because it runs past the year. | fact | Works/Gather and Works/Start lapse to Works/Notice; the round of each notice. |
| `i12` | The building is finished, but the neighbour reports a crack caused by the works and it has not been fixed or paid for. Is the run done, and who decides if the two disagree about the damage? | The run is not done while damage caused by the works is neither fixed nor paid for ("fix or pay for any damage that is caused"). If the owners disagree about it, the surveyors decide by award, appointed for this if there are none yet, with the same 14-day appeal. Using the surveyors for this is practice, not text. | fact | Process Damage, Works/DamageOpen, Dispute about damage. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- At most two neighbours in one run; what one neighbour raises more than once (counter notices, agreements, damage) is handled one after another.: A run keeps a bounded number of lives and people side by side; both owners are told of each as it comes, and none is lost. (source: "Party walls stand on the land of 2 or more owners")

## Assumptions and ambiguities

- Two months are counted as 62 days, a month as 31, a year as 365.: The longest any two months or month can be, so that the notice is never short. (source: "between 2 months and a year")
- A counter notice is served before the neighbour consents.: A written consent settles the neighbour; what they want added must be known by then. (source: "A counter notice must be served within a month of the first notice.")
- The two owners may still agree in writing until the work starts, also on other terms or an earlier start than a consent or an award gave.: What both sign serves both, and an earlier start needs the neighbour's written consent only. (source: "Any agreement you reach should be in writing.")
- The neighbours have 14 days after the work ends to report damage.: Damage often shows once the work is finished, and the source gives no time. (source: "fix or pay for any damage that is caused")
- A neighbour who does not answer within 14 days whether damage is put right is taken to accept it.: The damage was fixed or paid for as the owner says; otherwise silence would keep the run open for ever. (source: "fix or pay for any damage that is caused")
- A surveyor silent for 28 days is asked again or replaced, as the owner decides.: The source gives surveyors no time. (source: "The surveyors will then agree on a")

## Out of scope

- The rules in Scotland.: The guide covers England and Wales only. (source: "There are different rules in Scotland.")
- Planning permission and building regulations approval.: The guide only says that they are something else. (source: "Party wall agreements are different from planning permission or building regulations approval.")
- Letter templates and the explanatory booklet.: They are further reading; no route depends on them. (source: "Find letter templates and more information on giving notice in the party wall explanatory booklet.")

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 10633 lines of JSON; 20 process(es), 128 leaves (0 agent), 157 states with composites;
- library: 54 generated files, 26687 lines; 8 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Works
sequenceDiagram
  participant Works as Works
  actor role_owner as owner
  participant Shared as Run's shared data
  participant Share as Share
  participant System as Outside systems
  Note over Works: Notifying
  Works->>role_owner: Notice: asks notice
  role_owner-->>Works: answers notice
  Shared-->>Works: Notice reads facts/gaveUp.json
  Shared-->>Works: Notice reads facts/notice.json
  Shared-->>Works: GiveNotice reads facts/notice.json
  loop each item of [1]
    Works->>+Share: GiveNotice spawns Share (writes, by)
      Share->>System: Write (handler)
    Share-->>-Works: taken | written (GiveNotice joins)
  end
  loop each item of [1]
    Works->>+Share: ShareGivingUp spawns Share (writes, by)
      Share->>System: Write (handler)
    Share-->>-Works: taken | written (ShareGivingUp joins)
  end
  Shared-->>Works: BeginBuilding reads facts/notice.json
  loop each item of [1]
    Works->>+Share: CloseMinor spawns Share (writes, by)
      Share->>System: Write (handler)
    Share-->>-Works: taken | written (CloseMinor joins)
  end
  loop each item of [1]
    Works->>+Share: CloseGivenUp spawns Share (writes, by)
      Share->>System: Write (handler)
    Share-->>-Works: taken | written (CloseGivenUp joins)
  end
  loop each item of [1]
    Works->>+Share: CloseDone spawns Share (writes, by)
      Share->>System: Write (handler)
    Share-->>-Works: taken | written (CloseDone joins)
  end
  loop each item of [1]
    Works->>+Share: CloseForbidden spawns Share (writes, by)
      Share->>System: Write (handler)
    Share-->>-Works: taken | written (CloseForbidden joins)
  end
  Note over Works: Building
  Note over Works: Settling
  Shared-->>Works: TakeDate reads facts/gaveUp.json
  Shared-->>Works: TakeDate reads facts/notice.json
  Shared-->>Works: TakeDate reads facts/settled.json
  Shared-->>Works: Gather reads facts/amendments.json
  Shared-->>Works: Gather reads facts/gaveUp.json
  Shared-->>Works: Gather reads facts/notice.json
  Shared-->>Works: Gather reads facts/settled.json
  Shared-->>Works: ShareLapse reads facts/notice.json
  Shared-->>Works: ShareLapse reads facts/surveyors.json
  loop each item of [1]
    Works->>+Share: ShareLapse spawns Share (writes, by)
      Share->>System: Write (handler)
    Share-->>-Works: taken | written (ShareLapse joins)
  end
  Shared-->>Works: UntilStart reads facts/amendments.json
  Shared-->>Works: UntilStart reads facts/gaveUp.json
  Shared-->>Works: UntilStart reads facts/notice.json
  Shared-->>Works: UntilStart reads facts/settled.json
  Works->>role_owner: Start: asks start
  role_owner-->>Works: answers start
  Shared-->>Works: Start reads facts/amendments.json
  Shared-->>Works: Start reads facts/gaveUp.json
  Shared-->>Works: Start reads facts/notice.json
  Shared-->>Works: Start reads facts/settled.json
  loop each item of [1]
    Works->>+Share: ShareStart spawns Share (writes, by)
      Share->>System: Write (handler)
    Share-->>-Works: taken | written (ShareStart joins)
  end
  Note over Works: again: UntilStart —isAmended→ Gather
  Note over Works: again: Start —isAmended→ Gather
  Note over Works: again: StartLate —ranOut→ ShareLapse
  Note over Works: Working
  Works->>role_owner: Finish: asks finish
  role_owner-->>Works: answers finish
  Shared-->>Works: Finish reads facts/gaveUp.json
  loop each item of [1]
    Works->>+Share: ShareFinish spawns Share (writes, by)
      Share->>System: Write (handler)
    Share-->>-Works: taken | written (ShareFinish joins)
  end
  loop each item of [1]
    Works->>+Share: ShareStopping spawns Share (writes, by)
      Share->>System: Write (handler)
    Share-->>-Works: taken | written (ShareStopping joins)
  end
  loop each item of [1]
    Works->>+Share: CloseReports spawns Share (writes, by)
      Share->>System: Write (handler)
    Share-->>-Works: taken | written (CloseReports joins)
  end
  Shared-->>Works: DamageOpen reads facts/damages.json
  Shared-->>Works: DamageOpen reads facts/gaveUp.json
  Shared-->>Works: DamageOpen reads facts/repaired.json
  Note over Works: again: ShareFinish —isFinished→ Reports
  Note over Works: again: ShareStopping —isStopped→ Reports
  loop each item of [1]
    Works->>+Share: TellNoNoticeNeeded spawns Share (writes, by)
      Share->>System: Write (handler)
    Share-->>-Works: taken | written (TellNoNoticeNeeded joins)
  end
  Shared-->>Works: TellGivenUp reads facts/notice.json
  Shared-->>Works: TellGivenUp reads facts/surveyors.json
  loop each item of [1]
    Works->>+Share: TellGivenUp spawns Share (writes, by)
      Share->>System: Write (handler)
    Share-->>-Works: taken | written (TellGivenUp joins)
  end
  loop each item of [1]
    Works->>+Share: TellWorkDone spawns Share (writes, by)
      Share->>System: Write (handler)
    Share-->>-Works: taken | written (TellWorkDone joins)
  end
  loop each item of [1]
    Works->>+Share: TellNotAllowed spawns Share (writes, by)
      Share->>System: Write (handler)
    Share-->>-Works: taken | written (TellNotAllowed joins)
  end
  Shared-->>Works: ReadNoNoticeNeeded reads facts/notices.json
  Shared-->>Works: ReadNoNoticeNeeded reads facts/read.json
  Shared-->>Works: ReadGivenUp reads facts/notices.json
  Shared-->>Works: ReadGivenUp reads facts/read.json
  Shared-->>Works: ReadWorkDone reads facts/notices.json
  Shared-->>Works: ReadWorkDone reads facts/read.json
  Shared-->>Works: ReadNotAllowed reads facts/notices.json
  Shared-->>Works: ReadNotAllowed reads facts/read.json
  Note over Works: again: Notifying —gaveUpInstead→ HowEnded
  Note over Works: again: ShareGivingUp —isGivenUp→ HowEnded
  Note over Works: again: Building —wasGivenUp→ HowEnded
  Note over Works: again: Building —isForbidden→ HowEnded
  Note over Works: again: Building —stops→ ShareGivingUp
  Note over Works: again: Building —isLapsed→ Notifying
  Note over Works: again: Building —noneOpen→ HowEnded
```

