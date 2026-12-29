# RESULT

Verified with stand-ins, no real agent tried: 14 process(es) compiled by the Formalize3 compiler from `model.json` (8638 lines) into 39 files (22263 lines). 4 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Access, AppealRight, Damage, DeskNeighbour, DeskOwner, DeskSurveyor, Dispute, DoorAskAccess, DoorGiveUp, DoorReportDamage, LastLook, Neighbour, PartyWallWork, Share
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/DoorAskAccess/process.fsm.json: Open.spoke "The owner gives notice that surveyors or workmen need access to a neighbour's property." joins two facts ("or"): one event per fact, or the fact they share (chart.md, An event is one fact)
MAPPING.md Cast: Told.read has 3 senders (owner (person, starts the run); neighbour (person); surveyor (person)): one sender per event in a state
MAPPING.md Cast: Told.putAside has 3 senders (owner (person, starts the run); neighbour (person); surveyor (person)): one sender per event in a state
MAPPING.md Cast: Told.read has 3 senders (owner (person, starts the run); neighbour (person); surveyor (person)): one sender per event in a state
MAPPING.md Cast: Told.putAside has 3 senders (owner (person, starts the run); neighbour (person); surveyor (person)): one sender per event in a state
MAPPING.md Cast: Told.read has 3 senders (owner (person, starts the run); neighbour (person); surveyor (person)): one sender per event in a state
MAPPING.md Cast: Told.putAside has 3 senders (owner (person, starts the run); neighbour (person); surveyor (person)): one sender per event in a state
processes/Dispute/process.fsm.json: PickThird.deadlinePassed "The surveyor did not answer within 14 days.": the Cast gives it to (clock), so its subject is the clock, not a role ("The check found …")
processes/Dispute/process.fsm.json: AgreeThird.deadlinePassed "The surveyor did not answer within 14 days.": the Cast gives it to (clock), so its subject is the clock, not a role ("The check found …")
processes/Dispute/process.fsm.json: Draft.deadlinePassed "The surveyor did not answer within 14 days.": the Cast gives it to (clock), so its subject is the clock, not a role ("The check found …")
processes/Dispute/process.fsm.json: Second.deadlinePassed "The surveyor did not answer within 14 days.": the Cast gives it to (clock), so its subject is the clock, not a role ("The check found …")
processes/Dispute/process.fsm.json: Third.deadlinePassed "The surveyor did not answer within 14 days.": the Cast gives it to (clock), so its subject is the clock, not a role ("The check found …")
processes/Dispute/process.fsm.json: PickThirdLate.surveyorSilent "The surveyor did not answer within 14 days.": the Cast gives it to (decision), so its subject is the decision, not a role ("The check found …")
processes/Dispute/process.fsm.json: AgreeThirdLate.surveyorSilent "The surveyor did not answer within 14 days.": the Cast gives it to (decision), so its subject is the decision, not a role ("The check found …")
processes/Dispute/process.fsm.json: DraftLate.surveyorSilent "The surveyor did not answer within 14 days.": the Cast gives it to (decision), so its subject is the decision, not a role ("The check found …")
processes/Dispute/process.fsm.json: SecondLate.surveyorSilent "The surveyor did not answer within 14 days.": the Cast gives it to (decision), so its subject is the decision, not a role ("The check found …")
processes/Dispute/process.fsm.json: ThirdLate.surveyorSilent "The surveyor did not answer within 14 days.": the Cast gives it to (decision), so its subject is the decision, not a role ("The check found …")
MAPPING.md Cast: Open.spoke has 2 senders (owner (person, starts the run); neighbour (person)): one sender per event in a state
MAPPING.md Cast: Open.spoke has 2 senders (owner (person, starts the run); neighbour (person)): one sender per event in a state
MAPPING.md Cast: Open.spoke has 2 senders (owner (person, starts the run); neighbour (person)): one sender per event in a state
processes/PartyWallWork/process.fsm.json: Abandon.alreadyAbandoned "The owner had given it up before.": the Cast gives it to (join), so its subject is the join, not a role ("The check found …")
routes: ok (Access 6 pairs, 2 covering routes; AppealRight 14 pairs, 6 covering routes; Damage 22 pairs, 7 covering routes; DeskNeighbour 8 pairs, 3 covering routes; DeskOwner 8 pairs, 3 covering routes; DeskSurveyor 8 pairs, 3 covering routes; Dispute 94 pairs, 43 covering routes; DoorAskAccess 6 pairs, 3 covering routes; DoorGiveUp 6 pairs, 3 covering routes; DoorReportDamage 6 pairs, 3 covering routes; LastLook 7 pairs, 3 covering routes; Neighbour 34 pairs, 14 covering routes; PartyWallWork 69 pairs, 29 covering routes; Share 2 pairs, 2 covering routes; 18 ms)
RULE  GAP         Access/Asleep: 10 of 14 cases match no rule with every form answered and no re-ask, e.g. nth=-1
RULE  SET FAILS   Access/Asleep: awake: its when holds but its set or reason fails in 6 cases, e.g. nth=-1: No such key: index out of bounds, index -2 < 0

>    1 | ("facts/access.json" in shared ? parse(shared["facts/access.jso
RULE  GAP         Damage/Asleep: 10 of 14 cases match no rule with every form answered and no re-ask, e.g. nth=-1
RULE  SET FAILS   Damage/Asleep: awake: its when holds but its set or reason fails in 6 cases, e.g. nth=-1: No such key: index out of bounds, index -2 < 0

>    1 | "damage" + string(("facts/damages.json" in shared ? parse(share
RULE  GAP         Damage/Contesting/AwaitDecision: 7 of 7 cases match no rule with every form answered and no re-ask, e.g. number=""
RULE  GAP         DeskNeighbour/Quiet: 32 of 32 cases match no rule with every form answered and no re-ask, e.g. readTo=absent; seat=1
RULE  GAP         DeskNeighbour/Left: 27 of 27 cases match no rule with every form answered and no re-ask, e.g. shownTo=0; seat=1
RULE  GAP         DeskOwner/Quiet: 32 of 32 cases match no rule with every form answered and no re-ask, e.g. readTo=absent; seat=1
RULE  GAP         DeskOwner/Left: 27 of 27 cases match no rule with every form answered and no re-ask, e.g. shownTo=0; seat=1
RULE  GAP         DeskSurveyor/Quiet: 32 of 32 cases match no rule with every form answered and no re-ask, e.g. readTo=absent; seat=1
RULE  GAP         DeskSurveyor/Left: 27 of 27 cases match no rule with every form answered and no re-ask, e.g. shownTo=0; seat=1
RULE  GAP         Dispute/Asleep: 18 of 23 cases match no rule with every form answered and no re-ask, e.g. nth=-1; owner=""
RULE  SET FAILS   Dispute/Asleep: awake: its when holds but its set or reason fails in 13 cases, e.g. nth=-1; owner="": No such key: index out of bounds, index -2 < 0

>    1 | ("facts/disputes.json" in shared ? parse(shared["facts/disputes
RULE  GAP         DoorAskAccess/Shut: 2 of 2 cases match no rule with every form answered and no re-ask, e.g. no input
RULE  DECLINE     DoorAskAccess/Open: 11 cases decline a form no rule takes (the engine asks it again), e.g. open declined
RULE  GAP         DoorGiveUp/Shut: 2 of 2 cases match no rule with every form answered and no re-ask, e.g. no input
RULE  DECLINE     DoorGiveUp/Open: 5 cases decline a form no rule takes (the engine asks it again), e.g. open declined
RULE  GAP         DoorReportDamage/Shut: 2 of 2 cases match no rule with every form answered and no re-ask, e.g. no input
RULE  DECLINE     DoorReportDamage/Open: 7 cases decline a form no rule takes (the engine asks it again), e.g. open declined
RULE  GAP         Neighbour/Hear: 7 of 7 cases match no rule with every form answered and no re-ask, e.g. key="x"
RULE  NO CASE     PartyWallWork/Planning/Plan: gaveUpPlanning: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by))); it reads derived values together: give a case in processes/cases.json, or fix the rule; nor with the data its witness route leaves (PartyWallWork/Plan: no answer its form schema allows takes gaveUpPlanning)
RULE  GAP         PartyWallWork/Underway/BeginAgreeing: 34 of 34 cases match no rule with every form answered and no re-ask, e.g. neighbours=[{"id":"ada","name":"Ada Berg"},{"id":"jon","name":"Jon Reed"}]; owner="Tom Lind"; counterDays=30
RULE  SET FAILS   PartyWallWork/Underway/BeginAgreeing: beginAgreeing: its when holds but its set or reason fails in 34 cases, e.g. neighbours=[{"id":"ada","name":"Ada Berg"},{"id":"jon","name":"Jon Reed"}]; owner="Tom Lind"; counterDays=30: No such key: mark

>    1 | (params.neighbours).map(item, {"process": "Neighbour", "key": "agreeing-neighbour-" + slug(s
RULE  GAP         PartyWallWork/Underway/Building/DamageOpen: 2 of 2 cases match no rule with every form answered and no re-ask, e.g. no input
cases: 24 finding(s) (118 table leaves, 33892 cases, 59 from cases.json; 1032 ms)
  warning   NO CASE Damage/Contesting/AwaitDecision: decisionKnown: no case makes its rule hold (when [(string(params.number) in ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {}) ? ("facts/settled); it reads params.number together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE Damage/Contesting/WhatIsOwed: ownerOwes: no case makes its rule hold (when ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {})[params.number].result == "owed"); it reads params.number together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE DeskNeighbour/Quiet: news: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "neighbour" && x.seat ==); it reads params.seat, vars.readTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/PartyWallWork is code (a trigger): no table to derive its input from)
  warning   NO CASE DeskNeighbour/Told: more: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "neighbour" && x.seat ==); it reads params.seat, vars.shownTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/PartyWallWork is code (a trigger): no table to derive its input from)
  warning   NO CASE DeskNeighbour/Left: more: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "neighbour" && x.seat ==); it reads params.seat, vars.shownTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/PartyWallWork is code (a trigger): no table to derive its input from)
  warning   NO CASE DeskOwner/Quiet: news: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "owner" && x.seat == par); it reads params.seat, vars.readTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/PartyWallWork is code (a trigger): no table to derive its input from)
  warning   NO CASE DeskOwner/Told: more: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "owner" && x.seat == par); it reads params.seat, vars.shownTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/PartyWallWork is code (a trigger): no table to derive its input from)
  warning   NO CASE DeskOwner/Left: more: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "owner" && x.seat == par); it reads params.seat, vars.shownTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/PartyWallWork is code (a trigger): no table to derive its input from)
  warning   NO CASE DeskSurveyor/Quiet: news: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "surveyor" && x.seat == ); it reads params.seat, vars.readTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/PartyWallWork is code (a trigger): no table to derive its input from)
  warning   NO CASE DeskSurveyor/Told: more: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "surveyor" && x.seat == ); it reads params.seat, vars.shownTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/PartyWallWork is code (a trigger): no table to derive its input from)
  warning   NO CASE DeskSurveyor/Left: more: no case makes its rule hold (when ("facts/notices.json" in shared ? parse(shared["facts/notices.json"]) : []).exists(x, x.role == "surveyor" && x.seat == ); it reads params.seat, vars.shownTo together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/PartyWallWork is code (a trigger): no table to derive its input from)
  warning   NO CASE Dispute/Appointing/OwnerAppoints: settledFirst: no case makes its rule hold (when [(string(params.key) in ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {}) ? ("facts/settled.js); it reads params.key, vars.heardSettledHere, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE Dispute/Appointing/NeighbourAppoints: settledFirst: no case makes its rule hold (when [(string(params.key) in ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {}) ? ("facts/settled.js); it reads params.key, vars.heardSettledHere, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE Dispute/Appointing/AppointForThem: settledFirst: no case makes its rule hold (when [(string(params.key) in ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {}) ? ("facts/settled.js); it reads params.key, vars.heardSettledHere, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE Dispute/Awarding/PickThird: settledFirst: no case makes its rule hold (when [(string(params.key) in ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {}) ? ("facts/settled.js); it reads params.key, vars.heardSettledHere, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE Dispute/Awarding/AgreeThird: settledFirst: no case makes its rule hold (when [(string(params.key) in ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {}) ? ("facts/settled.js); it reads params.key, vars.heardSettledHere, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE Dispute/Awarding/Draft: counterHeard: no case makes its rule hold (when [(string(params.key) in ("facts/counters.json" in shared ? parse(shared["facts/counters.json"]) : {}) ? ("facts/counters); it reads params.key, vars.heardCounterCame, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE Dispute/Awarding/Draft: settledFirst: no case makes its rule hold (when [(string(params.key) in ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {}) ? ("facts/settled.js); it reads params.key, vars.heardSettledHere, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE Dispute/Awarding/Second: counterHeard: no case makes its rule hold (when [(string(params.key) in ("facts/counters.json" in shared ? parse(shared["facts/counters.json"]) : {}) ? ("facts/counters); it reads params.key, vars.heardCounterCame, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE Dispute/Awarding/Second: settledFirst: no case makes its rule hold (when [(string(params.key) in ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {}) ? ("facts/settled.js); it reads params.key, vars.heardSettledHere, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE Dispute/Awarding/Third: counterHeard: no case makes its rule hold (when [(string(params.key) in ("facts/counters.json" in shared ? parse(shared["facts/counters.json"]) : {}) ? ("facts/counters); it reads params.key, vars.heardCounterCame, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE Dispute/Awarding/Third: settledFirst: no case makes its rule hold (when [(string(params.key) in ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {}) ? ("facts/settled.js); it reads params.key, vars.heardSettledHere, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE Dispute/Awarding/Appealable/Window: wasAppealed: no case makes its rule hold (when [(string(params.key + "/" + string(vars.number)) in ("facts/appeals.json" in shared ? parse(shared["facts/appeals.json"]); it reads params.key, vars.number together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE Dispute/Awarding/Appealable/Window: settledFirst: no case makes its rule hold (when [(string(params.key) in ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {}) ? ("facts/settled.js); it reads params.key, vars.heardSettledHere, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE Dispute/Awarding/Court: settledFirst: no case makes its rule hold (when [(string(params.key) in ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {}) ? ("facts/settled.js); it reads params.key, vars.heardSettledHere, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE Dispute/Awarding/CourtTerms: settledFirst: no case makes its rule hold (when [(string(params.key) in ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {}) ? ("facts/settled.js); it reads params.key, vars.heardSettledHere, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE Dispute/Awarding/Silent: counterHeard: no case makes its rule hold (when [(string(params.key) in ("facts/counters.json" in shared ? parse(shared["facts/counters.json"]) : {}) ? ("facts/counters); it reads params.key, vars.heardCounterCame, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE Dispute/Awarding/Silent: settledFirst: no case makes its rule hold (when [(string(params.key) in ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {}) ? ("facts/settled.js); it reads params.key, vars.heardSettledHere, params.self together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE DoorAskAccess/Shut: opened: no case makes its rule hold (when [("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})].exists(it, has(it.by))); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/PartyWallWork is code (a trigger): no table to derive its input from)
  warning   NO CASE DoorAskAccess/Open: closed: no case makes its rule hold (when (("state" in ("facts/work.json" in shared ? parse(shared["facts/work.json"]) : {})) && ("facts/work.json" in shared ? pa); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/PartyWallWork is code (a trigger): no table to derive its input from)
  warning   NO CASE DoorGiveUp/Shut: opened: no case makes its rule hold (when [("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})].exists(it, has(it.by))); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/PartyWallWork is code (a trigger): no table to derive its input from)
  warning   NO CASE DoorGiveUp/Open: closed: no case makes its rule hold (when [("facts/work.json" in shared ? parse(shared["facts/work.json"]) : {})].exists(it, has(it.by) && (it.state != "started")); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/PartyWallWork is code (a trigger): no table to derive its input from)
  warning   NO CASE DoorReportDamage/Shut: opened: no case makes its rule hold (when [("facts/work.json" in shared ? parse(shared["facts/work.json"]) : {})].exists(it, has(it.by))); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/PartyWallWork is code (a trigger): no table to derive its input from)
  warning   NO CASE DoorReportDamage/Open: closed: no case makes its rule hold (when (("state" in ("facts/work.json" in shared ? parse(shared["facts/work.json"]) : {})) && ("facts/work.json" in shared ? pa); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/PartyWallWork is code (a trigger): no table to derive its input from)
  warning   NO CASE Neighbour/Countering/OwnerAnswer: settledOver: no case makes its rule hold (when [(string(params.key) in ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {}) ? ("facts/settled.js); it reads params.key together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE Neighbour/Countering/AfterCounter: stillDisputed: no case makes its rule hold (when ("facts/disputes.json" in shared ? parse(shared["facts/disputes.json"]) : []).exists(d, d.key == params.key)); it reads params.key together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE Neighbour/Disputing/MayCounter: counteredBefore: no case makes its rule hold (when params.key in ("facts/counters.json" in shared ? parse(shared["facts/counters.json"]) : {})); it reads params.key together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE Neighbour/Disputing/LateCounter: settledOver: no case makes its rule hold (when [(string(params.key) in ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {}) ? ("facts/settled.js); it reads params.key together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE Neighbour/Disputing/LateCounter: awardIsOut: no case makes its rule hold (when [(string(params.key) in ("facts/award.json" in shared ? parse(shared["facts/award.json"]) : {}) ? ("facts/award.json" in); it reads params.key together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE Neighbour/Hear: settledOver: no case makes its rule hold (when [(string(params.key) in ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {}) ? ("facts/settled.js); it reads params.key together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE PartyWallWork/Underway/BeginAgreeing: beginAgreeing: no case makes its rule hold (when true); unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE PartyWallWork/Underway/Agreeing/Gather: everyoneSettled: no case makes its rule hold (when ("mark" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})) && params.neighbours.all(n, (n.id ); it reads params.neighbours together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE PartyWallWork/Underway/Agreeing/Gather: gaveUp: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardIsGivenUp together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE PartyWallWork/Underway/Agreeing/Gather: forbidden: no case makes its rule hold (when !has(vars.heardNotAllowedAtAll) && (("mark" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})); it reads vars.heardNotAllowedAtAll, params.neighbours together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE PartyWallWork/Underway/Agreeing/Weigh: changedWork: no case makes its rule hold (when params.neighbours.exists(n, ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {})[n.id + "-" + ("f); it reads params.neighbours together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE PartyWallWork/Underway/Agreeing/AcceptChange: gaveUp: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardIsGivenUp together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE PartyWallWork/Underway/Agreeing/AcceptChange: forbidden: no case makes its rule hold (when !has(vars.heardNotAllowedAtAll) && (("mark" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})); it reads vars.heardNotAllowedAtAll, params.neighbours together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE PartyWallWork/Underway/Agreeing/Early: earlyAgreed: no case makes its rule hold (when params.neighbours.all(n, ("facts/settled.json" in shared ? parse(shared["facts/settled.json"]) : {})[n.id + "-" + ("fact); it reads params.neighbours together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE PartyWallWork/Underway/Agreeing/Period: gaveUp: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardIsGivenUp together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE PartyWallWork/Underway/Agreeing/Period: forbidden: no case makes its rule hold (when !has(vars.heardNotAllowedAtAll) && (("mark" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})); it reads vars.heardNotAllowedAtAll, params.neighbours together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE PartyWallWork/Underway/Agreeing/Start: gaveUp: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by) && it.by != (has(var); it reads vars.heardIsGivenUp together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE PartyWallWork/Underway/Agreeing/Start: forbidden: no case makes its rule hold (when !has(vars.heardNotAllowedAtAll) && (("mark" in ("facts/notice.json" in shared ? parse(shared["facts/notice.json"]) : {})); it reads vars.heardNotAllowedAtAll, params.neighbours together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE PartyWallWork/Underway/Building/Finish: gaveUpBuilding: no case makes its rule hold (when [("facts/givenUp.json" in shared ? parse(shared["facts/givenUp.json"]) : {})].exists(it, has(it.by))); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  warning   NO CASE PartyWallWork/Underway/Building/DamageOpen: nothingOpen: no case makes its rule hold (when ("state" in ("facts/work.json" in shared ? parse(shared["facts/work.json"]) : {})) && ("facts/work.json" in shared ? par); it reads derived values together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (PartyWallWork/Serve: its entry fails on the simulated data: spawn (item 0).parameters.writes: No such key: name

>    1 | [{"fact": "notice", "form": "value", "value": {"mark": "r" + string(vars.round), "work": vars.works, "costs": vars.costs, "inDays": vars.inDays}}] + (params.neighbours).map(item, {"fact": "notices", "form": "list", "seats": 3, "value": {"role": "neighbour", "who": string(item.name), "text": string(params.owner) + " gives you written notice of building work at your shared wall or boundary, planned to start in " + string(string((vars.inDays))) + " days: " + string((vars.works)) + ". Costs: " + string((vars.costs)) + ". You are asked for a written answer within 14 days, and may ask for additional works within a month. An earlier notice, if you had one, no longer counts."}})
                                                                                                                                                                                                                                                                                              ^)
  unreached Access/Asleep: rule 2 (awake) holds only where an earlier rule holds first in 14 cases
  unreached Damage/Asleep: rule 2 (awake) holds only where an earlier rule holds first in 14 cases
  unreached Damage/Contesting/AwaitDecision: rule 1 (decisionKnown) never holds in 7 cases
  unreached Damage/Contesting/WhatIsOwed: rule 1 (ownerOwes) never holds in 10 cases
  unreached DeskNeighbour/Quiet: rule 1 (news) never holds in 32 cases
  unreached DeskNeighbour/Told: rule 1 (more) never holds in 272 cases
  unreached DeskNeighbour/Left: rule 1 (more) never holds in 27 cases
  unreached DeskOwner/Quiet: rule 1 (news) never holds in 32 cases
  unreached DeskOwner/Told: rule 1 (more) never holds in 108 cases
  unreached DeskOwner/Left: rule 1 (more) never holds in 27 cases
  unreached DeskSurveyor/Quiet: rule 1 (news) never holds in 32 cases
  unreached DeskSurveyor/Told: rule 1 (more) never holds in 272 cases
  unreached DeskSurveyor/Left: rule 1 (more) never holds in 27 cases
  unreached Dispute/Asleep: rule 2 (awake) holds only where an earlier rule holds first in 23 cases
  unreached Dispute/Appointing/OwnerAppoints: rule 1 (settledFirst) never holds in 943 cases
  unreached Dispute/Appointing/NeighbourAppoints: rule 1 (settledFirst) never holds in 2721 cases
  unreached Dispute/Appointing/AppointForThem: rule 1 (settledFirst) never holds in 943 cases
  unreached Dispute/Awarding/PickThird: rule 1 (settledFirst) never holds in 2418 cases
  unreached Dispute/Awarding/AgreeThird: rule 1 (settledFirst) never holds in 595 cases
  unreached Dispute/Awarding/Draft: rule 1 (counterHeard) never holds in 3207 cases
  unreached Dispute/Awarding/Draft: rule 2 (settledFirst) never holds in 3207 cases
  unreached Dispute/Awarding/Second: rule 1 (counterHeard) never holds in 1595 cases
  unreached Dispute/Awarding/Second: rule 2 (settledFirst) never holds in 1595 cases
  unreached Dispute/Awarding/Third: rule 1 (counterHeard) never holds in 3176 cases
  unreached Dispute/Awarding/Third: rule 2 (settledFirst) never holds in 3176 cases
  unreached Dispute/Awarding/Appealable/Window: rule 1 (wasAppealed) never holds in 63 cases
  unreached Dispute/Awarding/Appealable/Window: rule 2 (settledFirst) never holds in 63 cases
  unreached Dispute/Awarding/Court: rule 1 (settledFirst) never holds in 409 cases
  unreached Dispute/Awarding/CourtTerms: rule 1 (settledFirst) never holds in 3124 cases
  unreached Dispute/Awarding/Silent: rule 1 (counterHeard) never holds in 1428 cases
  unreached Dispute/Awarding/Silent: rule 2 (settledFirst) never holds in 1428 cases
  unreached DoorAskAccess/Shut: rule 1 (opened) never holds in 2 cases
  unreached DoorAskAccess/Open: rule 1 (closed) never holds in 54 cases
  unreached DoorGiveUp/Shut: rule 1 (opened) never holds in 2 cases
  unreached DoorGiveUp/Open: rule 1 (closed) never holds in 24 cases
  unreached DoorReportDamage/Shut: rule 1 (opened) never holds in 2 cases
  unreached DoorReportDamage/Open: rule 1 (closed) never holds in 36 cases
  unreached Neighbour/Countering/OwnerAnswer: rule 1 (settledOver) never holds in 71 cases
  unreached Neighbour/Countering/AfterCounter: rule 2 (stillDisputed) never holds in 37 cases
  unreached Neighbour/Disputing/MayCounter: rule 1 (counteredBefore) never holds in 10 cases
  unreached Neighbour/Disputing/LateCounter: rule 1 (settledOver) never holds in 3176 cases
  unreached Neighbour/Disputing/LateCounter: rule 2 (awardIsOut) never holds in 3176 cases
  unreached Neighbour/Hear: rule 1 (settledOver) never holds in 7 cases
  unreached PartyWallWork/Planning/Plan: rule 1 (gaveUpPlanning) never holds in 3104 cases
  unreached PartyWallWork/Underway/BeginAgreeing: rule 1 (beginAgreeing) holds only where an earlier rule holds first in 34 cases
  unreached PartyWallWork/Underway/Agreeing/Gather: rule 1 (everyoneSettled) never holds in 48 cases
  unreached PartyWallWork/Underway/Agreeing/Gather: rule 2 (gaveUp) never holds in 48 cases
  unreached PartyWallWork/Underway/Agreeing/Gather: rule 3 (forbidden) never holds in 48 cases
  unreached PartyWallWork/Underway/Agreeing/Weigh: rule 1 (changedWork) never holds in 6 cases
  unreached PartyWallWork/Underway/Agreeing/AcceptChange: rule 1 (gaveUp) never holds in 319 cases
  unreached PartyWallWork/Underway/Agreeing/AcceptChange: rule 2 (forbidden) never holds in 319 cases
  unreached PartyWallWork/Underway/Agreeing/Early: rule 1 (earlyAgreed) never holds in 6 cases
  unreached PartyWallWork/Underway/Agreeing/Period: rule 1 (gaveUp) never holds in 40 cases
  unreached PartyWallWork/Underway/Agreeing/Period: rule 2 (forbidden) never holds in 40 cases
  unreached PartyWallWork/Underway/Agreeing/Start: rule 1 (gaveUp) never holds in 171 cases
  unreached PartyWallWork/Underway/Agreeing/Start: rule 2 (forbidden) never holds in 171 cases
  unreached PartyWallWork/Underway/Building/Finish: rule 1 (gaveUpBuilding) never holds in 37 cases
  unreached PartyWallWork/Underway/Building/DamageOpen: rule 1 (nothingOpen) never holds in 2 cases
  paths-needed: 64 crossings, 0 covered, 64 no path checks; keep 1 of 4 paths: given-up-2
  NEEDED      Access: var emergency (Asleep → Urgent): no path checks it where it is used
  NEEDED      Access: var openAt (Asleep → Notice14): no path checks it where it is used
  NEEDED      AppealRight: var why (OwnerMayAppeal, NeighbourMayAppeal, OwnerMayAppealLate, NeighbourMayAppealLate → File): no path checks it where it is used
  NEEDED      Damage: var why (OwnerReplies, Confirm, ConfirmLate, AwaitDecision → PutRight, NotConfirmed, Contest): no path checks it where it is used
  NEEDED      Damage: var owed (OwnerReplies, AwaitDecision → PutRight, Confirm, NotConfirmed): no path checks it where it is used
  NEEDED      Damage: var how (PutRight, AwaitDecision → Confirm, CloseDamage): no path checks it where it is used
  NEEDED      Damage: var silent (Confirm, ConfirmLate → NotConfirmed): no path checks it where it is used
  NEEDED      DeskNeighbour: var shownBefore (Quiet, Told, Left → Told): no path checks it where it is used
  NEEDED      DeskNeighbour: var shownTo (Quiet, Told, Left → Told, Left): no path checks it where it is used
  NEEDED      DeskNeighbour: var readTo (Told → Quiet, Note): no path checks it where it is used
  NEEDED      DeskNeighbour: var reply (Told → Note): no path checks it where it is used
  NEEDED      DeskOwner: var shownBefore (Quiet, Told, Left → Told): no path checks it where it is used
  NEEDED      DeskOwner: var shownTo (Quiet, Told, Left → Told, Left): no path checks it where it is used
  NEEDED      DeskOwner: var readTo (Told → Quiet, Note): no path checks it where it is used
  NEEDED      DeskSurveyor: var shownBefore (Quiet, Told, Left → Told): no path checks it where it is used
  NEEDED      DeskSurveyor: var shownTo (Quiet, Told, Left → Told, Left): no path checks it where it is used
  NEEDED      DeskSurveyor: var readTo (Told → Quiet, Note): no path checks it where it is used
  NEEDED      DeskSurveyor: var reply (Told → Note): no path checks it where it is used
  NEEDED      Dispute: var heardSettledHere (OwnerAppoints, NeighbourAppoints, AppointForThem, PickThird, AgreeThird, Draft, Second, Third, Window, Court, CourtTerms, Silent → OwnerAppoints, NeighbourAppoints, AppointForThem, PickThird, AgreeThird, Draft, Second, Third, Window, Court, CourtTerms, Silent): no path checks it where it is used
  NEEDED      Dispute: var how (OwnerAppoints → NeighbourAppoints): no path checks it where it is used
  NEEDED      Dispute: var first (OwnerAppoints → NeighbourAppoints, AppointForThem, NoteAppointed, PickThird, AgreeThird, Draft, Second, Third): no path checks it where it is used
  NEEDED      Dispute: var joint (NeighbourAppoints, NeighbourAppointsLate → NoteAppointed, HowMany, OneOrTwo): no path checks it where it is used
  NEEDED      Dispute: var second (NeighbourAppoints, AppointForThem, NeighbourAppointsLate → NoteAppointed, PickThird, AgreeThird, Second, Third): no path checks it where it is used
  NEEDED      Dispute: var third (PickThird → AgreeThird): no path checks it where it is used
  NEEDED      Dispute: var waitingFor (PickThird, AgreeThird, Draft, Second, Third, Court, CourtTerms, PickThirdLate, AgreeThirdLate, DraftLate, SecondLate, ThirdLate, CourtLate, CourtTermsLate → Silent, Resume): no path checks it where it is used
  NEEDED      Dispute: var thirdNote (AgreeThird → PickThird): no path checks it where it is used
  NEEDED      Dispute: var heardCounterCame (Draft, Second, Third, Silent → Draft, Second, Third, Silent): no path checks it where it is used
  NEEDED      Dispute: var result (Draft, Third, CourtTerms → Second, Third, ServeAward, Court, Settle): no path checks it where it is used
  NEEDED      Dispute: var terms (Draft, Third, CourtTerms → Second, Third, ServeAward, Court, Settle): no path checks it where it is used
  NEEDED      Dispute: var costs (Draft, Third, CourtTerms → Second, Third, ServeAward, Court, Settle): no path checks it where it is used
  NEEDED      Dispute: var number (Draft, Third → Draft, Third, ServeAward, BeginAppealable, Window, Court): no path checks it where it is used
  NEEDED      Dispute: var points (Second → Third): no path checks it where it is used
  NEEDED      Dispute: var startAppealable (BeginAppealable → Window): no path checks it where it is used
  NEEDED      Dispute: var courtSays (Court, CourtLate → Draft, CourtTerms): no path checks it where it is used
  NEEDED      DoorAskAccess: var neighbour (Open → Pass): no path checks it where it is used
  NEEDED      DoorAskAccess: var visitors (Open → Pass): no path checks it where it is used
  NEEDED      DoorAskAccess: var emergency (Open → Pass): no path checks it where it is used
  NEEDED      DoorGiveUp: var why (Open → Pass): no path checks it where it is used
  NEEDED      DoorReportDamage: var who (Open → Pass): no path checks it where it is used
  NEEDED      DoorReportDamage: var what (Open → Pass): no path checks it where it is used
  NEEDED      LastLook: var what (Look, LookLate → Report): no path checks it where it is used
  NEEDED      Neighbour: var consents (Answer, LateCounter, LateCounterLate, AnswerLate → ServeCounter, OwnerAnswer, NoteReply, AfterCounter): no path checks it where it is used
  NEEDED      Neighbour: var early (Answer, LateCounter, LateCounterLate, AnswerLate → Agree): no path checks it where it is used
  NEEDED      Neighbour: var additional (Answer, LateCounter, LateCounterLate, AnswerLate → ServeCounter, OwnerAnswer, NoteReply, AfterCounter, Agree): no path checks it where it is used
  NEEDED      Neighbour: var why (Answer, AfterCounter, LateCounter, LateCounterLate, AnswerLate → OpenDispute, LateCounter): no path checks it where it is used
  NEEDED      Neighbour: var words (Answer, LateCounter, AnswerLate → ServeCounter, OwnerAnswer, NoteReply, Agree, OpenDispute, LateCounter): no path checks it where it is used
  NEEDED      Neighbour: var reply (OwnerAnswer, OwnerAnswerLate → NoteReply, AfterCounter): no path checks it where it is used
  NEEDED      PartyWallWork: var works (Plan → Serve, NoteNotice, Start, Finish, NoteLapse): no path checks it where it is used
  NEEDED      PartyWallWork: var inDays (Plan → Serve, NoteNotice): no path checks it where it is used
  NEEDED      PartyWallWork: var costs (Plan → Serve, NoteNotice): no path checks it where it is used
  NEEDED      PartyWallWork: var round (Plan → Serve): no path checks it where it is used
  NEEDED      PartyWallWork: var why (Plan, AcceptChange, Start, StartLate → Abandon): no path checks it where it is used
  NEEDED      PartyWallWork: var earliestAt (NoteNotice → Period): no path checks it where it is used
  NEEDED      PartyWallWork: var lapsesAt (NoteNotice → Gather, Start): no path checks it where it is used
  NEEDED      PartyWallWork: var lapsed (NoteNotice, NoteLapse → Plan): no path checks it where it is used
  NEEDED      PartyWallWork: var startAgreeing (BeginAgreeing → Gather): no path checks it where it is used
  NEEDED      PartyWallWork: var heardIsGivenUp (Gather, AcceptChange, Period, Start → Gather, AcceptChange, Period, Start): no path checks it where it is used
  NEEDED      PartyWallWork: var heardNotAllowedAtAll (Gather, AcceptChange, Period, Start → Gather, AcceptChange, Period, Start): no path checks it where it is used
  NEEDED      PartyWallWork: var startBuilding (BeginBuilding → Finish): no path checks it where it is used
  NEEDED      PartyWallWork: var ending (Finish → Close, HowEnded): no path checks it where it is used
  NEEDED      PartyWallWork: var startUnderway (BeginUnderway → Gather): no path checks it where it is used
  NEEDED      PartyWallWork: parameter neighbour of LastLook (LastLooks → LastLook/Look, LastLook/Report): no path checks it where it is used
  NEEDED      PartyWallWork: parameter owner of LastLook (LastLooks → LastLook/Look): no path checks it where it is used
  NEEDED      PartyWallWork: parameter self of LastLook (LastLooks → LastLook/Report): no path checks it where it is used
  branches: 42 decision branches, 0 taken by a path
  BRANCH      Access/Urgent:atOnce: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Access/Urgent:withNotice: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      AppealRight/Side:ownersRight: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      AppealRight/Side:neighboursRight: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Damage/NotConfirmed:noAwardYet: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Damage/NotConfirmed:leftOpen: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Damage/NotConfirmed:stillMissing: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Damage/WhatIsOwed:ownerOwes: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Damage/WhatIsOwed:nothingOwed: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/HowMany:oneSurveyor: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/HowMany:twoSurveyors: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/OneOrTwo:byOne: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/OneOrTwo:byTwo: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/Window:wasAppealed: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/Window:settledFirst: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/Window:notAppealed: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/Resume:backPickThird: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/Resume:backAgreeThird: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/Resume:backDraft: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/Resume:backSecond: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/Resume:backThird: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Dispute/Resume:backCourt: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Neighbour/AfterCounter:allAgreed: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Neighbour/AfterCounter:stillDisputed: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Neighbour/AfterCounter:nowDisputed: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Neighbour/MayCounter:counteredBefore: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Neighbour/MayCounter:notYet: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      PartyWallWork/Gather:everyoneSettled: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      PartyWallWork/Gather:gaveUp: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      PartyWallWork/Gather:forbidden: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      PartyWallWork/Gather:noticeLapsed: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      PartyWallWork/Weigh:changedWork: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      PartyWallWork/Weigh:sameWork: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      PartyWallWork/Early:earlyAgreed: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      PartyWallWork/Early:fullPeriod: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      PartyWallWork/Period:gaveUp: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      PartyWallWork/Period:forbidden: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      PartyWallWork/Period:periodRun: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      PartyWallWork/HowEnded:wasFinished: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      PartyWallWork/HowEnded:wasStopped: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Share/Write:taken: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Share/Write:written: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
LAYERS FAILED: a route or rule finding above (ROUTE/RULE lines); the paths did not run
(the paths, run all the same with CHECK_LAYERS=0:)
PASS       given-up-2 (givenUp)
PASS       given-up (givenUp)
PASS       no-notice-needed (noNoticeNeeded)
PASS       not-allowed (notAllowed)
AMBIGUOUS  given-up-2: its checks also pass on given-up (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  given-up: its checks also pass on given-up-2 (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
```

**Shortened timers.** The library keeps the source's own times, so run as it is, a path that waits prints `NOT ENDED`. The paths above ran in copies whose timers pass at once (only the clock differs):

- the waits pass at once: every path no deadline ends;

To run them again, compile and check the model as a whole (`formalize3/check.sh model.json <work>`), or make a copy by hand: `node formalize3/compiler/short.ts <work> <copy> waits` (or `deadlines`), then the skill's `check.sh <copy>`.

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
COVER   PartyWallWork/Plan: no run of the library sent gaveUpPlanning: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
COVER   PartyWallWork/Weigh: no run of the library sent changedWork: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
COVER   PartyWallWork/AcceptChange: no run of the library sent acceptedChange, refusedChange: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
COVER   PartyWallWork/Early: no run of the library sent earlyAgreed: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
COVER   Neighbour/AfterCounter: no run of the library sent stillDisputed: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
COVER   Neighbour/LateCounter: no run of the library sent settledOver, awardIsOut: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
COVER   Dispute/Resume: no run of the library sent backSecond: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
COVER   AppealRight/OwnerMayAppeal: no run of the library sent deadlinePassed: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
COVER   AppealRight/OwnerMayAppealLate: no run of the library sent timeRanOut: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
COVER   Damage/NotConfirmed: no run of the library sent leftOpen, stillMissing: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
COVER   Damage/AwaitDecision: no run of the library sent decisionKnown: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
COVER   Damage/WhatIsOwed: no run of the library sent ownerOwes, nothingOwed: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
COVER   Access/Urgent: no run of the library sent atOnce: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
EVENT   Neighbour/OwnerAnswer: pointSettled → the end settledOver: sent as settledOver
EVENT   Neighbour/Agree: isAgreed → the end settledOver: sent as settledOver
EVENT   Neighbour/Agree: decidedBefore → the end settledOver: sent as settledOver
EVENT   Neighbour/LateCounter: pointSettled → the end settledOver: sent as settledOver
EVENT   Neighbour/Hear: pointSettled → the end settledOver: sent as settledOver
EVENT   Dispute/Settle: awardStands → the end decided: sent as decided
EVENT   Dispute/FallAway: surveyorsKnow → the end agreedFirst: sent as agreedFirst
EVENT   AppealRight/OwnerMayAppeal: leavesIt → the end notAppealed: sent as notAppealed
EVENT   AppealRight/NeighbourMayAppeal: leavesIt → the end notAppealed: sent as notAppealed
EVENT   AppealRight/File: isFiled → the end wasFiled: sent as wasFiled
EVENT   AppealRight/OwnerMayAppealLate: tooLate → the end timeRanOut: sent as timeRanOut
EVENT   AppealRight/NeighbourMayAppealLate: tooLate → the end timeRanOut: sent as timeRanOut
EVENT   Damage/CloseDamage: isClosed → the end dealtWith: sent as dealtWith
EVENT   LastLook/Look: sawNone → the end looked: sent as looked
EVENT   LastLook/Report: isReported → the end looked: sent as looked
EVENT   LastLook/LookLate: noReport → the end noWordAtEnd: sent as noWordAtEnd
EVENT   Access/Open: bothKnow → the end accessOpen: sent as accessOpen
PHASE   Dispute/Appealable: its steps share no cell: drop the phase (a group shares data, not a topic)
PHASE   Damage/Contesting: its steps share no cell: drop the phase (a group shares data, not a topic)
```

## Acceptance criteria nothing proves

None: each has a check, a judge or a person (MAPPING.md).

## Review

Three readers who did not write the library read the source and every process as generated, each following one kind of thread to its end: what people say (words), what is promised or bounded (bounds), what the work finds or makes (results).

| round | read | sent to the writer | left open | dropped (quote what is not there) |
| --- | --- | --- | --- | --- |
| 1 | bounds | 4 | 5 | 0 |
| 1 | results | 4 | 6 | 0 |
| 1 | words | 3 | 9 | 0 |
| 2 | bounds | 1 | 3 | 0 |
| 2 | results | 2 | 1 | 0 |
| 2 | words | 2 | 0 | 0 |

Sent to the writer:

- high `PartyWallWork/Start`: Start asks `starts` ("Whether the work starts now"), and `starts == false` fires `notStarting`, which goes to Abandon. An owner who means "not yet", for example while waiting for builders well within the year, has the work given up for good and every neighbour told so. The message only warns that declining gives the work up. (it says: "a notice lapses if the work has not begun within 12 months of it.") Suggested: Make `starts == false` keep Start waiting until lapsesAt, as Finish does with `stillWorking`, and give up only on decline or through the give-up door.
- high `PartyWallWork/BeginBuilding`: Only four Damage processes are started (nth 1 to 4). A fifth reported damage is written and the owner is told they are asked for an answer, but nobody ever asks. DamageOpen waits for every damage to be closed, so the run can never end. (it says: "fix or pay for any damage that is caused") Suggested: Start a Damage process for every entry of damages, with no fixed count.
- high `PartyWallWork/BeginUnderway`: Only six Dispute processes are started, shared by works disputes and every damage dispute, and each repeated contest of one damage takes a new one. A seventh dispute, for instance two works disputes and then five damage contests, gets no surveyors. Damage/AwaitDecision, or Neighbour/Hear, then waits forever. (it says: "You must appoint a surveyor if you and your neighbour cannot agree.") Suggested: Start a Dispute process for every entry of disputes, with no fixed count.
- high `PartyWallWork/BeginBuilding`: Only four Access processes are started. From the fifth access notice the neighbour is told access must be allowed from 14 days, but nobody is ever told that it is due. Surveyors' and workmen's visits can easily pass four. (it says: "They must be given 14 days’ notice except in an emergency.") Suggested: Start an Access process for every entry of access, with no fixed count.
- high `PartyWallWork/Building`: With no damage yet reported when the owner says the work is finished, `DamageOpen` passes at once and the `Damage` processes end with `Building`. A crack reported during `TellDone` or `ReadDone` is written to `damages` and the owner is told "You are asked for your answer", but nobody asks. The run ends `done` after announcing that no reported damage is open. (it says: "protect your neighbour’s property from damage caused by the works, and fix or pay for any damage that is caused") Suggested: After the work is finished, keep the damage handling alive while each neighbour is asked, with a time limit, to report damage or confirm there is none, and end `done` only when that is over and every entry is closed.
- medium `PartyWallWork/Start`: `Start` and `Finish` show only the originally noticed `works`, although an award may have changed it or set how and when it is done, and additional works may have been agreed. The owner is asked to start, and later to say the work is finished, against an outdated description. (it says: "This is a legal document which says: ⏎ - what work should happen ⏎ - how and when it will be carried out") Suggested: Show each neighbour's settled terms and costs from `facts/settled.json` in the `start` and `finish` messages.
- low `Dispute/ServeAward`: For a damage dispute the owner is still told "You may appeal at the county court within 14 days; no work before then", and `AppealRight/File` says "The work waits for its decision". Neither is true, since the building work carries on or is already finished. Suggested: Add the work-waiting sentences only when the dispute is about the works.
- low `PartyWallWork/NoteLapse`: When the notice lapses, only `notice.md` is rewritten; neighbours and appointed surveyors are told nothing. Until the owner answers `Plan`, which has no time limit, they believe the notice and dispute still stand, and if the owner then plans only minor work the neighbours are never told. (it says: "You must tell your neighbours if you want to carry out any building work near or on your shared property boundary") Suggested: Have the lapse also send a notice to every neighbour and appointed surveyor.
- high `PartyWallWork/Start`: The owner is asked "Whether the work starts now". Answering `starts: false` (not yet, still inside the year) fires `notStarting`, so Abandon writes `givenUp` and tells every neighbour that the owner gives the work up. Suggested: Treat `starts: false` as not yet and ask again until the notice lapses, and give up only on an explicit give-up answer or through the give-up door.
- high `Neighbour/Answer`: The form invites "why; anything else you want to say" (also on LateCounter). On consent it is overwritten with "" and on a counter notice with a fixed sentence, so a consenting neighbour's remarks on how or when to work, or a counter notice's reasons, reach neither the owner nor the surveyors. (it says: "Your neighbours cannot stop you from making changes to your property that are within the law, but they can affect how and when your works are carried out.") Suggested: Keep the neighbour's own words in a separate value and put them in the notices to the owner and in the surveyors' questions on every answer.
- low `Dispute/ServeAward`: For an award on damage the owner is still told "no work before then", and AppealRight/File says "The work waits for its decision". The work is already under way and nothing makes it wait, so the owner is told to stop for no reason. Suggested: Add the work-stopping wording only when `params.about` is "works" (AppealRight would need `about` passed to it).
- low `PartyWallWork/Begin`: The notice sent when work begins still tells every neighbour to report damage 'here at any time', but the report form now closes after five reports for all neighbours together. A neighbour with later damage looks for a form that is gone and is not told that they will be asked again when the work is over. Suggested: Say in the Begin notice that five reports are taken for all neighbours together while the work goes on, and that each neighbour is asked once more when it is over.
- medium `Neighbour/Agree`: Whatever the neighbour typed beside a consent or counter notice (the field invites "how or when the work is done") is now appended to the settled `terms` as "The neighbour writes: …". `Start` and `Finish` then list it under "What was agreed or awarded, and holds for the work", and both sides are told it is settled, although the owner was never asked to agree to it. (it says: "Any agreement you reach should be in writing.") Suggested: Keep the neighbour's words out of `terms` and show them separately, labelled as the neighbour's remark that the owner has not agreed to, in the settled record, both notices and `Start`/`Finish`.
- low `PartyWallWork/Begin`: The notice that work begins tells each neighbour to report damage "here at any time", but `DoorReportDamage` now closes for good after five reports from all neighbours together. A neighbour who sees further damage during the work has no form to report it until the work is over, despite that notice. (it says: "fix or pay for any damage that is caused") Suggested: Word the notice to match the limit (five reports for all neighbours, then once more when the work is over), or raise the limit and the number of `Damage` storylines so that reporting stays open while the work goes on.
- medium `Neighbour/LateCounter`: `consentedLate` and `counteredLate` keep the earlier `vars.words` when the new `why` is blank. A neighbour who refused with a reason and then consents without a remark has the old refusal reason written into the settled terms ("The neighbour writes: …"), and the owner sees it at Start and Finish as part of what holds for the work. A late counter notice with consent to the owner's works carries the same old reason. (it says: "give consent in writing") Suggested: In LateCounter, set `words` from this answer only (`""` when blank), at least on `consentedLate`; an open dispute already holds the refusal reason.
- low `Damage/Repairing/PutRight`: PutRight now appends `vars.why` to its question. After deny, then surveyors, then `ownerOwes`, `why` still holds "The owner denies that the works caused the damage. …", so the owner is told to fix or pay and shown their own earlier denial as if it still stood. Suggested: Clear `why` when the award says the owner owes (on `decisionKnown` or `ownerOwes`), so that only the neighbour's later "what is missing" is appended.

What the last round sent back was then checked by code only.

Open, each worth an issue:

- medium `PartyWallWork/DamageOpen`: With no damage open, `nothingOpen` fires as soon as the work is closed, so a crack reported after the neighbour hears the work is finished gets no Damage process. The report door still accepts it and the owner is told they will be asked, but the run ends as done with it unanswered. TellDone even tells the neighbour that no reported damage is open. (it says: "The run ends as done only when the work is finished and every reported damage has been fixed, paid for, or found not to be caused by the works.") Suggested: After Close, give the neighbours a stated time to report damage, with Damage processes still live, before the run may end.
- medium `Damage/OwnerReplies`: OwnerReplies has no deadline. An owner who says nothing about a reported damage is never counted as disputing it, no surveyor is ever appointed, and the neighbour has no way forward while the run stays open. Silence at Damage/Confirm, by contrast, goes to the surveyors. (it says: "In practice a disputed damage claim goes to the surveyor or surveyors, who decide whether the works caused it and what is owed.") Suggested: Give OwnerReplies a deadline after which the damage goes to Contesting.
- medium `PartyWallWork/AcceptChange`: AcceptChange has no lapse deadline, unlike Gather and Start. An owner who never answers the changed award keeps the run waiting past the year, so the notice never lapses, no new notice is asked for and the neighbours hear nothing. (it says: "a notice lapses if the work has not begun within 12 months of it.") Suggested: Put `at: lapsesAt` on AcceptChange and route it to NoteLapse, as Start does through StartLate.
- medium `Neighbour/LateCounter`: `awardIsOut` closes the counter notice form as soon as an award exists, even before a month has passed. With silence at day 14 and quickly appointed surveyors, an award drafted on day 17 takes away the neighbour's right to serve a counter notice for the rest of the month. (it says: "a counter notice served within the month is still valid") Suggested: Keep the counter form open until counterUntil and send a counter notice served then back to the surveyors, or do not let a works award be served before counterUntil.
- low `PartyWallWork/BeginBuilding`: Access processes exist only inside Building, while the access door opens as soon as the notice is served. A surveyor's visit asked for during a dispute is never announced as due, emergency or not. If work later starts, it is then announced as "due now" long after the visit, and it uses one of the four places. (it says: "Your neighbour must allow surveyors and workmen access to their property during usual working hours to carry out the building works. They must be given 14 days’ notice except in an emergency.") Suggested: Run the Access processes alongside the whole of Underway, not only Building.
- medium `Neighbour/Answer`: The neighbour is invited to write "anything else you want to say", but `consented` sets `why` to "" and `countered` replaces it with fixed text, and `LateCounter` does the same. A condition on how or when to work, given with a consent or counter notice, reaches no record and no owner, and the consent is settled as unconditional. (it says: "Your neighbours cannot stop you from making changes to your property that are within the law, but they can affect how and when your works are carried out.") Suggested: Keep the neighbour's words in their own variable, show them to the owner (including in `OwnerAnswer`), and record them with the settlement.
- medium `PartyWallWork/AcceptChange`: When an award with one neighbour changes the work, only the owner sees the changed terms and accepts them. A neighbour who consented to the original plan is never told, and the work begins on a version they did not agree to. (it says: "You must give notice to your neighbour between 2 months and a year before you plan to start building works. Include what you plan on doing.") Suggested: Put the accepted changed work to every neighbour settled on the original version before the start, by a new notice or at least their written consent to the change.
- medium `Dispute/Appealable`: The first filed appeal fires `wasAppealed` and leaves `Appealable`, which ends the other side's `AppealRight` before its 14 days are over. That side can no longer appeal, the court never hears its grounds, and the court's decision is treated as final. (it says: "You can appeal against an award at a county court within 14 days of receiving it.") Suggested: Go to `Court` only once both sides have filed, declined or run out of time, and show the court both sets of reasons.
- medium `Dispute/Court`: The court's decision and reasons (`courtSays`) are shown to neither side. After uphold or change they only get "Settled ... by award", and after rescind they hear nothing until a new award arrives, so someone who appealed never learns why it was decided. (it says: "You need to file an appellant’s notice in a county court, explaining why you’re appealing.") Suggested: On every court outcome, send both sides a notice with the decision and its reasons.
- medium `Dispute/AgreeThird`: The agreed third surveyor is never recorded in `appointed` or named to owner or neighbour, so an agreement, give-up, lapse or refused work never tells them to stop or send their fees. Surveyors replaced through `appointAnew` are overwritten and are never told either. (it says: "who will pay for which part and how much will be paid (including surveyor’s fees)") Suggested: Record the third surveyor and notify the parties when one is agreed, and tell every replaced or no longer needed surveyor, the third included, that they are released and where to send fees.
- medium `PartyWallWork/MakeSafe`: The owner's statement of how the wall was left (`safety`) is read by nothing and written nowhere. `Close` tells the neighbours that everything is safe and weathertight without saying what was done, so they cannot check it. (it says: "protect your neighbour’s property from damage caused by the works") Suggested: Put `safety` into the `work` record and into the neighbours' notice from `Close`.
- medium `PartyWallWork/BeginBuilding`: Only four Damage and six Dispute storylines are started. A fifth damage report is told to the owner as "You are asked for your answer" but nobody is asked, and a seventh dispute (several neighbours plus repeated damage disputes) never runs. DamageOpen or AwaitDecision then waits for ever. (it says: "fix or pay for any damage that is caused") Suggested: Start a further Damage or Dispute storyline for every new entry instead of a fixed number.
- medium `Dispute/Appealable`: As soon as one side files an appeal, `wasAppealed` leaves the phase and ends the other side's AppealRight, although its 14 days still run. That side's reasons are never taken, the court sees only the first appeal, and its decision is final. (it says: "You can appeal against an award at a county court within 14 days of receiving it.") Suggested: Keep both appeal rights open until each side has filed, declined or run out of time, keep both sets of reasons apart, and show both to the court.
- medium `Dispute/Court`: On `rescinded` the run goes straight to Draft and neither owner nor neighbour is told that the award they hold no longer stands. On `upheld` or `change` the court's reasons are told to neither side (only the surveyor, or the court itself, sees `courtSays`). Suggested: Add a Share after the court's decision that tells both sides the verdict and its reasons, including that a new award will follow a rescission.
- medium `PartyWallWork/NoteLapse`: When the notice lapses, nobody but the owner is told: neighbours' open questions and disputes simply end, and appointed surveyors stop being asked. They hear only if and when a new notice is served, and the new Plan question can stay open with no time limit. Suggested: On entering NoteLapse, tell every neighbour and appointed surveyor that the notice has lapsed and nothing is to be done on it.
- medium `PartyWallWork/AcceptChange`: When one neighbour's award changes the work and the owner accepts it, the other neighbours, who consented to or were awarded the original plan, are never told. Begin only tells them that the work begins. (it says: "Include what you plan on doing.") Suggested: On `acceptedChange`, tell every neighbour the changed terms before the work starts (or serve them a new notice).
- medium `PartyWallWork/MakeSafe`: The owner's account of how the wall was left (`safety`) is stored and read by nothing. Close tells the neighbours only the fixed sentence that everything was left safe and weathertight. Suggested: Pass `safety` to Close and include it in the notice to each neighbour.
- medium `Dispute/Settle`: A neighbour's written agreement to an earlier start (`early`, given with a counter notice that goes to the surveyors) is not carried into the award, which writes `early: false`. PartyWallWork/Early then makes the owner wait the full two months although every neighbour agreed otherwise. Suggested: Record the neighbour's `early` answer in a fact when it is given and have Early read it for agreement-settled and award-settled neighbours alike.
- medium `PartyWallWork/Start`: Start and Finish show only the originally planned `works`. Additional works agreed on a counter notice and the terms of the awards (changed work, how and when) are not put before the owner when they start or finish the work. (it says: "what work should happen") Suggested: Build the Start and Finish messages from the `settled` terms of every neighbour, plus any counter notice the owner agreed to, not from `works` alone.
- low `PartyWallWork/BeginBuilding`: Access storylines start only at Building, so requests made earlier (surveyors' visits) get no "due now" telling on their day. When the work begins they are announced as "due now" months late, and they use up the four Access slots that later workmen's requests need. (it says: "They must be given 14 days’ notice except in an emergency.") Suggested: Run an Access storyline for each request from the moment the access door opens, without a fixed number of slots.
- medium `PartyWallWork (parameters neighbours, maxItems 3)`: The changes that bound damages and disputes added a cap of three neighbours, which the source does not have. A run for work at a floor or wall shared with four or more owners, such as flats, is refused at the start, or the owner leaves a neighbour out and builds without their notice, consent or award. (it says: "This could be a floor or other structure that separates buildings or parts of buildings with different owners, for example flats.") Suggested: Raise the cap and fit the process counts to it, for example with fewer door reports or with disputes started as entries appear; if a cap must stay, say that further neighbours need notice too and that the run cannot cover them.
- medium `Damage/Repairing/NotConfirmed`: Once an award says what is owed, every 'not right' from the neighbour (or a declined Confirm) takes `stillMissing` back to PutRight, with no bound and no way back to a surveyor. If the owner holds that the award is met and the neighbour does not, the two are asked in turn forever and DamageOpen never lets the run end; giving up is no longer possible once the work is finished. (it says: "You must appoint a surveyor if you and your neighbour cannot agree.") Suggested: Let a disagreement over whether the award was carried out go to the surveyors to decide, within a bound that still has a Dispute process for it, and close the damage on their decision.
- low `PartyWallWork/BeginBuilding (Access processes)`: The contest says every entry written has its process, but the access form opens as soon as the notice is out, while the Access processes are started only when building begins. An access notice given during a dispute (for the surveyors) gets no 'access is due now' message when its 14 days run; it comes only when the work starts, long after the visit, or never if the work does not start. (it says: "They must be given 14 days’ notice except in an emergency.") Suggested: Run the Access processes alongside Underway from the notice on (or in a phase that spans it), or open the access form only once the work has begun and handle surveyors' visits separately.
- low `Damage/CloseDamage`: On the new `leftOpen` route (after an award the neighbour does not answer `Confirm` within 14 days), the damage is closed and both sides are told it "is dealt with:" followed by the owner's own account. Neither the `closed` record nor the notices say that the neighbour never confirmed it, so an unconfirmed repair reads like a confirmed one, although the process's contract says the neighbour confirmed it or surveyors found the works did not cause it. Suggested: On `leftOpen`, have the `closed` record and both notices say that the owner reported the award carried out and the neighbour did not confirm it.

## Findings

- untested `cover:PartyWallWork/Plan`: no run of the library sent gaveUpPlanning: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
- untested `cover:PartyWallWork/Weigh`: no run of the library sent changedWork: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
- untested `cover:PartyWallWork/AcceptChange`: no run of the library sent acceptedChange, refusedChange: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
- untested `cover:PartyWallWork/Early`: no run of the library sent earlyAgreed: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
- untested `cover:Neighbour/AfterCounter`: no run of the library sent stillDisputed: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
- untested `cover:Neighbour/LateCounter`: no run of the library sent settledOver, awardIsOut: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
- untested `cover:Dispute/Resume`: no run of the library sent backSecond: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
- untested `cover:AppealRight/OwnerMayAppeal`: no run of the library sent deadlinePassed: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
- untested `cover:AppealRight/OwnerMayAppealLate`: no run of the library sent timeRanOut: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
- untested `cover:Damage/NotConfirmed`: no run of the library sent leftOpen, stillMissing: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
- untested `cover:Damage/AwaitDecision`: no run of the library sent decisionKnown: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
- untested `cover:Damage/WhatIsOwed`: no run of the library sent ownerOwes, nothingOwed: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
- untested `cover:Access/Urgent`: no run of the library sent atOnce: see that its condition can hold when the step waits, that the examples of the answers before it lead there, or drop what cannot happen
- unchecked `needed:Access`: var emergency (Asleep → Urgent): no path checks it where it is used
- unchecked `needed:Access`: var openAt (Asleep → Notice14): no path checks it where it is used
- unchecked `needed:AppealRight`: var why (OwnerMayAppeal, NeighbourMayAppeal, OwnerMayAppealLate, NeighbourMayAppealLate → File): no path checks it where it is used
- unchecked `needed:Damage`: var why (OwnerReplies, Confirm, ConfirmLate, AwaitDecision → PutRight, NotConfirmed, Contest): no path checks it where it is used
- unchecked `needed:Damage`: var owed (OwnerReplies, AwaitDecision → PutRight, Confirm, NotConfirmed): no path checks it where it is used
- unchecked `needed:Damage`: var how (PutRight, AwaitDecision → Confirm, CloseDamage): no path checks it where it is used
- unchecked `needed:Damage`: var silent (Confirm, ConfirmLate → NotConfirmed): no path checks it where it is used
- unchecked `needed:DeskNeighbour`: var shownBefore (Quiet, Told, Left → Told): no path checks it where it is used
- unchecked `needed:DeskNeighbour`: var shownTo (Quiet, Told, Left → Told, Left): no path checks it where it is used
- unchecked `needed:DeskNeighbour`: var readTo (Told → Quiet, Note): no path checks it where it is used
- unchecked `needed:DeskNeighbour`: var reply (Told → Note): no path checks it where it is used
- unchecked `needed:DeskOwner`: var shownBefore (Quiet, Told, Left → Told): no path checks it where it is used
- unchecked `needed:DeskOwner`: var shownTo (Quiet, Told, Left → Told, Left): no path checks it where it is used
- unchecked `needed:DeskOwner`: var readTo (Told → Quiet, Note): no path checks it where it is used
- unchecked `needed:DeskSurveyor`: var shownBefore (Quiet, Told, Left → Told): no path checks it where it is used
- unchecked `needed:DeskSurveyor`: var shownTo (Quiet, Told, Left → Told, Left): no path checks it where it is used
- unchecked `needed:DeskSurveyor`: var readTo (Told → Quiet, Note): no path checks it where it is used
- unchecked `needed:DeskSurveyor`: var reply (Told → Note): no path checks it where it is used
- unchecked `needed:Dispute`: var heardSettledHere (OwnerAppoints, NeighbourAppoints, AppointForThem, PickThird, AgreeThird, Draft, Second, Third, Window, Court, CourtTerms, Silent → OwnerAppoints, NeighbourAppoints, AppointForThem, PickThird, AgreeThird, Draft, Second, Third, Window, Court, CourtTerms, Silent): no path checks it where it is used
- unchecked `needed:Dispute`: var how (OwnerAppoints → NeighbourAppoints): no path checks it where it is used
- unchecked `needed:Dispute`: var first (OwnerAppoints → NeighbourAppoints, AppointForThem, NoteAppointed, PickThird, AgreeThird, Draft, Second, Third): no path checks it where it is used
- unchecked `needed:Dispute`: var joint (NeighbourAppoints, NeighbourAppointsLate → NoteAppointed, HowMany, OneOrTwo): no path checks it where it is used
- unchecked `needed:Dispute`: var second (NeighbourAppoints, AppointForThem, NeighbourAppointsLate → NoteAppointed, PickThird, AgreeThird, Second, Third): no path checks it where it is used
- unchecked `needed:Dispute`: var third (PickThird → AgreeThird): no path checks it where it is used
- unchecked `needed:Dispute`: var waitingFor (PickThird, AgreeThird, Draft, Second, Third, Court, CourtTerms, PickThirdLate, AgreeThirdLate, DraftLate, SecondLate, ThirdLate, CourtLate, CourtTermsLate → Silent, Resume): no path checks it where it is used
- unchecked `needed:Dispute`: var thirdNote (AgreeThird → PickThird): no path checks it where it is used
- unchecked `needed:Dispute`: var heardCounterCame (Draft, Second, Third, Silent → Draft, Second, Third, Silent): no path checks it where it is used
- unchecked `needed:Dispute`: var result (Draft, Third, CourtTerms → Second, Third, ServeAward, Court, Settle): no path checks it where it is used
- unchecked `needed:Dispute`: var terms (Draft, Third, CourtTerms → Second, Third, ServeAward, Court, Settle): no path checks it where it is used
- unchecked `needed:Dispute`: var costs (Draft, Third, CourtTerms → Second, Third, ServeAward, Court, Settle): no path checks it where it is used
- unchecked `needed:Dispute`: var number (Draft, Third → Draft, Third, ServeAward, BeginAppealable, Window, Court): no path checks it where it is used
- unchecked `needed:Dispute`: var points (Second → Third): no path checks it where it is used
- unchecked `needed:Dispute`: var startAppealable (BeginAppealable → Window): no path checks it where it is used
- unchecked `needed:Dispute`: var courtSays (Court, CourtLate → Draft, CourtTerms): no path checks it where it is used
- unchecked `needed:DoorAskAccess`: var neighbour (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorAskAccess`: var visitors (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorAskAccess`: var emergency (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorGiveUp`: var why (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorReportDamage`: var who (Open → Pass): no path checks it where it is used
- unchecked `needed:DoorReportDamage`: var what (Open → Pass): no path checks it where it is used
- unchecked `needed:LastLook`: var what (Look, LookLate → Report): no path checks it where it is used
- unchecked `needed:Neighbour`: var consents (Answer, LateCounter, LateCounterLate, AnswerLate → ServeCounter, OwnerAnswer, NoteReply, AfterCounter): no path checks it where it is used
- unchecked `needed:Neighbour`: var early (Answer, LateCounter, LateCounterLate, AnswerLate → Agree): no path checks it where it is used
- unchecked `needed:Neighbour`: var additional (Answer, LateCounter, LateCounterLate, AnswerLate → ServeCounter, OwnerAnswer, NoteReply, AfterCounter, Agree): no path checks it where it is used
- unchecked `needed:Neighbour`: var why (Answer, AfterCounter, LateCounter, LateCounterLate, AnswerLate → OpenDispute, LateCounter): no path checks it where it is used
- unchecked `needed:Neighbour`: var words (Answer, LateCounter, AnswerLate → ServeCounter, OwnerAnswer, NoteReply, Agree, OpenDispute, LateCounter): no path checks it where it is used
- unchecked `needed:Neighbour`: var reply (OwnerAnswer, OwnerAnswerLate → NoteReply, AfterCounter): no path checks it where it is used
- unchecked `needed:PartyWallWork`: var works (Plan → Serve, NoteNotice, Start, Finish, NoteLapse): no path checks it where it is used
- unchecked `needed:PartyWallWork`: var inDays (Plan → Serve, NoteNotice): no path checks it where it is used
- unchecked `needed:PartyWallWork`: var costs (Plan → Serve, NoteNotice): no path checks it where it is used
- unchecked `needed:PartyWallWork`: var round (Plan → Serve): no path checks it where it is used
- unchecked `needed:PartyWallWork`: var why (Plan, AcceptChange, Start, StartLate → Abandon): no path checks it where it is used
- unchecked `needed:PartyWallWork`: var earliestAt (NoteNotice → Period): no path checks it where it is used
- unchecked `needed:PartyWallWork`: var lapsesAt (NoteNotice → Gather, Start): no path checks it where it is used
- unchecked `needed:PartyWallWork`: var lapsed (NoteNotice, NoteLapse → Plan): no path checks it where it is used
- unchecked `needed:PartyWallWork`: var startAgreeing (BeginAgreeing → Gather): no path checks it where it is used
- unchecked `needed:PartyWallWork`: var heardIsGivenUp (Gather, AcceptChange, Period, Start → Gather, AcceptChange, Period, Start): no path checks it where it is used
- unchecked `needed:PartyWallWork`: var heardNotAllowedAtAll (Gather, AcceptChange, Period, Start → Gather, AcceptChange, Period, Start): no path checks it where it is used
- unchecked `needed:PartyWallWork`: var startBuilding (BeginBuilding → Finish): no path checks it where it is used
- unchecked `needed:PartyWallWork`: var ending (Finish → Close, HowEnded): no path checks it where it is used
- unchecked `needed:PartyWallWork`: var startUnderway (BeginUnderway → Gather): no path checks it where it is used
- unchecked `needed:PartyWallWork`: parameter neighbour of LastLook (LastLooks → LastLook/Look, LastLook/Report): no path checks it where it is used
- unchecked `needed:PartyWallWork`: parameter owner of LastLook (LastLooks → LastLook/Look): no path checks it where it is used
- unchecked `needed:PartyWallWork`: parameter self of LastLook (LastLooks → LastLook/Report): no path checks it where it is used

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `given-up` | `givenUp` | ends givenUp, with PartyWallWork, Neighbour side by side; 9 answers (speculative) |
| `not-allowed` | `notAllowed` | ends notAllowed, with PartyWallWork, Neighbour, Dispute, AppealRight side by side; 24 answers (speculative) |
| `no-notice-needed` | `noNoticeNeeded` | ends noNoticeNeeded, with PartyWallWork side by side; 2 answers (speculative) |
| `given-up-2` | `givenUp` | ends givenUp, with PartyWallWork side by side; 2 answers (speculative) |

Notes:
- the walks stopped after 45: out of time
- 45 walks on the engine, 35 with the clock going on: 38 came to an end, 4 are kept as paths

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `i1` | The work touches two neighbours' property. One consents in writing, the other refuses. May any of the work start while the second neighbour's dispute is still open? | No. Each neighbour gets their own notice, answers separately and has their own dispute if there is one. Treat the work as one piece: it starts only when every neighbour has consented in writing or is covered by an award. (In practice, a fully separate part affecting only the consenting neighbour could go ahead, but the run does not need that split.) | assume | PartyWallWork/Agreeing starts one Neighbour for each; condition allSettled |
| `i2` | The neighbour says nothing for 14 days, so the dispute process is due to start, but on day 20 they serve a counter notice, still within the month. Which route does the run take? | The text gives 14 days to consent and a month for a counter notice, so silence starts the dispute after day 14, and a counter notice served within the month is still valid. If the owner agrees to it in writing and the neighbour consents in writing to the noticed works, the dispute closes on that agreement. Otherwise the surveyors deal with both in the award. A counter notice served after the month is not accepted. | assume | Neighbour/LateCounter, AfterCounter, Agree; Dispute reacts to settledHere and counterCame |
| `i3` | The neighbour serves a counter notice asking for additional works, and the owner refuses it or does not answer within 14 days. What happens? | Practice, consistent with the text ('you must do the same with any counter notice'; 'You must appoint a surveyor if you and your neighbour cannot agree'): a refusal, or no written consent within 14 days, is a dispute, and the surveyors decide on the additional works and who pays in the award. The owner's written consent settles the counter notice without surveyors, but does not by itself settle any other point still in dispute. | fact | Neighbour/OwnerAnswer and AfterCounter |
| `i4` | The neighbour consents in writing one week after the notice. May the owner start straight away, or must they wait until 2 months after the notice? | Practice (Party Wall etc. Act 1996): consent does not shorten the notice period. The owner waits until the 2 months have passed unless the neighbour agrees in writing to an earlier start. The text says to give notice 'between 2 months and a year before you plan to start'. | fact | PartyWallWork/Early and Period; field early of the neighbour's answer |
| `i5` | Everything is agreed, but the owner has still not started a year after giving notice. Does the agreement still allow the work to start? | Practice (Party Wall etc. Act 1996): a notice lapses if the work has not begun within 12 months of it. The owner serves a new notice and goes through the neighbour's answer again, or gives the work up. | fact | PartyWallWork/Gather and Start lapse at lapsesAt, then NoteLapse and Plan |
| `i6` | In a dispute, the neighbour neither agrees to a joint surveyor nor names their own. How long must the owner wait before appointing one on the neighbour's behalf? | Practice, not text (Party Wall etc. Act 1996, s.10(4)): the owner serves a written request and waits 10 days. If the neighbour refuses, or has not appointed by then, the owner appoints a surveyor on the neighbour's behalf. | fact | Dispute/NeighbourAppoints (10 days) and AppointForThem |
| `i7` | Each side has appointed its own surveyor, and the two surveyors cannot agree on the award. Who decides? | Practice (Party Wall etc. Act 1996, s.10): when each side has its own surveyor, the two select a third surveyor at the outset. The third surveyor decides the points they cannot agree on, and the award is made on that basis. | fact | Dispute/PickThird, AgreeThird, Second and Third |
| `i8` | The award has been delivered and either side still has 14 days to appeal. May the work start during those days, or while an appeal is being heard? | Work starts only once the 14 days have passed for both sides with no appeal, or the appeal has been decided, and the notice period has also run (unless an earlier start was agreed). This is the prudent choice rather than a rule in the text: starting while the award can still be changed risks having to undo work. | assume | Dispute/Appealable: Window and two AppealRight; PartyWallWork/Period |
| `i9` | An appeal reaches the county court. What can the court's decision lead to? | Practice (Party Wall etc. Act 1996, s.10(17)): the county court may uphold, change or rescind the award as it thinks fit. If upheld or changed, the work follows the award as it then stands. If rescinded without a replacement, the surveyors make a new award. Treat the court's decision as final for this run. | fact | Dispute/Court |
| `i10` | The neighbour cannot stop lawful work, yet the run may end as 'not allowed as planned'. Who can bring that ending about, and what can the owner do then? | Only an award, or the court on appeal, can find that the work may not be done as described; a neighbour's refusal alone never does. If a changed version is allowed, the owner accepts it and goes on, or gives up. If nothing is allowed, the run ends as not allowed as planned, and a new plan needs a new notice. | assume | condition notAllowedAtAll, end notAllowed; PartyWallWork/AcceptChange |
| `i11` | The building work is finished, but the neighbour reports a crack in their wall and the owner denies causing it. Can the run end as done? | The text says to 'fix or pay for any damage that is caused'. In practice a disputed damage claim goes to the surveyor or surveyors, who decide whether the works caused it and what is owed. The run ends as done only when the work is finished and every reported damage has been fixed, paid for, or found not to be caused by the works. | fact | process Damage, Dispute about damage, PartyWallWork/DamageOpen |
| `i12` | The owner decides to give the work up. Until what point can they do so, and what must be settled first? | The owner can give up at any time before the work is complete. Before work starts, tell the neighbour and pay any surveyor's fees already incurred that the owner is liable for; unpaid fees are a debt to settle and need not keep the run open. After work has started, the owner must also leave the wall and the neighbour's property safe and weathertight, and fix or pay for any damage caused. | assume | door GiveUp; PartyWallWork/Abandon and MakeSafe; end givenUp |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- The number of damages in one run is bounded: five reports during the work and one from each of at most three neighbours at the end, eight in all: A phase can start sixteen processes at most, so a process for every entry without a count cannot be had. The routes that let an entry go unheard are closed instead: a form that has used up its number is no longer offered and says so beforehand, so every entry that is written has its process.
- The number of disputes in one run is bounded: one for each of at most three neighbours and one for each of at most eight damages, eleven in all, since a damage now leads to one dispute only: A phase can start sixteen processes at most, so a process for every entry without a count cannot be had. The routes that let an entry go unheard are closed instead: a form that has used up its number is no longer offered and says so beforehand, so every entry that is written has its process.
- The number of access in one run is bounded: eight notices for access: A phase can start sixteen processes at most, so a process for every entry without a count cannot be had. The routes that let an entry go unheard are closed instead: a form that has used up its number is no longer offered and says so beforehand, so every entry that is written has its process.

## Assumptions and ambiguities

- Two months count as 62 days, a year as 365, a month for the counter notice as 30: The engine counts in days; the longest two months never give too short a notice.
- The notice goes out when the owner sends the plan: The planned start is then counted in days from the notice. (source: "You must give notice to your neighbour between 2 months and a year before you plan to start building works.")
- Talking to the neighbour beforehand is a hint in the owner's form: It is optional and changes no route. (source: "You can speak to your neighbour to explain the work you want to carry out, before giving notice in writing.")
- A surveyor who does not answer in 14 days, or a court in 180, is brought to the owner, who asks again or, for surveyors, has them appointed anew: A silent person must not stop the run; the text gives no time.
- Once the award is out, no counter notice is taken any more: The award settles the matter, and whoever does not accept it may appeal.
- When the work is over, every neighbour is asked once more for damage and has 14 days: The text gives no time; without a last question, damage seen at the end would be lost. (source: "fix or pay for any damage that is caused")
- A damage has one award; what is still missing afterwards goes back to the owner, and a neighbour silent for 14 days after the owner did what was awarded leaves it closed: The surveyors have already decided what is owed.
- Each neighbour has a different name: People are told apart by their names.

## Out of scope

- Planning permission and building regulations approval: They are other procedures with their own rules. (source: "Party wall agreements are different from planning permission or building regulations approval.")
- Work in Scotland: The guide holds for England and Wales. (source: "There are different rules in Scotland.")
- The explanatory booklet and its letter templates: They are further reading and change no route. (source: "Find letter templates and more information on giving notice in the party wall explanatory booklet.")
- The licence and origin of the text: It is about the text, not the process. (source: "Contains public sector information licensed under the")

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 8638 lines of JSON; 14 process(es), 118 leaves (0 agent), 143 states with composites;
- library: 39 generated files, 22263 lines; 4 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% PartyWallWork
sequenceDiagram
  participant PartyWallWork as PartyWallWork
  actor role_owner as owner
  participant Shared as Run's shared data
  participant Share as Share
  participant System as Outside systems
  participant LastLook as LastLook
  actor role_neighbour as neighbour
  Note over PartyWallWork: Planning
  PartyWallWork->>role_owner: Plan: asks plan
  role_owner-->>PartyWallWork: answers plan
  Shared-->>PartyWallWork: Plan reads facts/givenUp.json
  loop each item of [1]
    PartyWallWork->>+Share: Serve spawns Share (writes, by)
      Share->>System: Write (handler)
    Share-->>-PartyWallWork: taken | written (Serve joins)
  end
  Shared-->>PartyWallWork: NoteNotice reads facts/notice.json
  loop each item of [1]
    PartyWallWork->>+Share: TellNoNoticeNeeded spawns Share (writes, by)
      Share->>System: Write (handler)
    Share-->>-PartyWallWork: taken | written (TellNoNoticeNeeded joins)
  end
  Shared-->>PartyWallWork: TellGivenUp reads facts/appointed.json
  Shared-->>PartyWallWork: TellGivenUp reads facts/notice.json
  loop each item of [1]
    PartyWallWork->>+Share: TellGivenUp spawns Share (writes, by)
      Share->>System: Write (handler)
    Share-->>-PartyWallWork: taken | written (TellGivenUp joins)
  end
  Shared-->>PartyWallWork: ReadNoNoticeNeeded reads facts/notices.json
  Shared-->>PartyWallWork: ReadNoNoticeNeeded reads facts/read.json
  Shared-->>PartyWallWork: ReadGivenUp reads facts/notices.json
  Shared-->>PartyWallWork: ReadGivenUp reads facts/read.json
  Note over PartyWallWork: Underway
  Shared-->>PartyWallWork: BeginAgreeing reads facts/notice.json
  Note over PartyWallWork: Agreeing
  Shared-->>PartyWallWork: Gather reads facts/givenUp.json
  Shared-->>PartyWallWork: Gather reads facts/notice.json
  Shared-->>PartyWallWork: Gather reads facts/settled.json
  Shared-->>PartyWallWork: Weigh reads facts/notice.json
  Shared-->>PartyWallWork: Weigh reads facts/settled.json
  PartyWallWork->>role_owner: AcceptChange: asks acceptChange
  role_owner-->>PartyWallWork: answers acceptChange
  Shared-->>PartyWallWork: AcceptChange reads facts/givenUp.json
  Shared-->>PartyWallWork: AcceptChange reads facts/notice.json
  Shared-->>PartyWallWork: AcceptChange reads facts/settled.json
  Shared-->>PartyWallWork: Early reads facts/notice.json
  Shared-->>PartyWallWork: Early reads facts/settled.json
  PartyWallWork->>role_owner: Start: asks start
  role_owner-->>PartyWallWork: answers start
  Shared-->>PartyWallWork: Start reads facts/givenUp.json
  Shared-->>PartyWallWork: Start reads facts/notice.json
  Shared-->>PartyWallWork: Start reads facts/settled.json
  Shared-->>PartyWallWork: Period reads facts/givenUp.json
  Shared-->>PartyWallWork: Period reads facts/notice.json
  Shared-->>PartyWallWork: Period reads facts/settled.json
  Note over PartyWallWork: again: AcceptChange —acceptedChange→ Early
  Note over PartyWallWork: again: Period —periodRun→ Start
  loop each item of [1]
    PartyWallWork->>+Share: Abandon spawns Share (writes, by)
      Share->>System: Write (handler)
    Share-->>-PartyWallWork: taken | written (Abandon joins)
  end
  loop each item of [1]
    PartyWallWork->>+Share: Begin spawns Share (writes, by)
      Share->>System: Write (handler)
    Share-->>-PartyWallWork: taken | written (Begin joins)
  end
  Note over PartyWallWork: Building
  PartyWallWork->>role_owner: Finish: asks finish
  role_owner-->>PartyWallWork: answers finish
  Shared-->>PartyWallWork: Finish reads facts/givenUp.json
  Shared-->>PartyWallWork: Finish reads facts/notice.json
  Shared-->>PartyWallWork: Finish reads facts/settled.json
  loop each item of [1]
    PartyWallWork->>+Share: Close spawns Share (writes, by)
      Share->>System: Write (handler)
    Share-->>-PartyWallWork: taken | written (Close joins)
  end
  PartyWallWork->>role_owner: MakeSafe: asks makeSafe
  role_owner-->>PartyWallWork: answers makeSafe
  loop each item of params.neighbours
    PartyWallWork->>+LastLook: LastLooks spawns LastLook (neighbour, owner, self)
      LastLook->>role_neighbour: Look: asks look
      role_neighbour-->>LastLook: answers look
      loop each item of [1]
        LastLook->>+Share: Report spawns Share (writes, by)
          Share->>System: Write (handler)
        Share-->>-LastLook: taken | written (Report joins)
      end
    LastLook-->>-PartyWallWork: looked | childFailed | noWordAtEnd (LastLooks joins)
  end
  Shared-->>PartyWallWork: DamageOpen reads facts/closed.json
  Shared-->>PartyWallWork: DamageOpen reads facts/damages.json
  Shared-->>PartyWallWork: DamageOpen reads facts/work.json
  Note over PartyWallWork: again: MakeSafe —madeSafe→ Close
  Note over PartyWallWork: again: Agreeing —notStarting→ Abandon
  Shared-->>PartyWallWork: TellNotAllowed reads facts/appointed.json
  Shared-->>PartyWallWork: TellNotAllowed reads facts/notice.json
  loop each item of [1]
    PartyWallWork->>+Share: TellNotAllowed spawns Share (writes, by)
      Share->>System: Write (handler)
    Share-->>-PartyWallWork: taken | written (TellNotAllowed joins)
  end
  loop each item of [1]
    PartyWallWork->>+Share: TellDone spawns Share (writes, by)
      Share->>System: Write (handler)
    Share-->>-PartyWallWork: taken | written (TellDone joins)
  end
  Shared-->>PartyWallWork: TellLapse reads facts/appointed.json
  Shared-->>PartyWallWork: TellLapse reads facts/notice.json
  loop each item of [1]
    PartyWallWork->>+Share: TellLapse spawns Share (writes, by)
      Share->>System: Write (handler)
    Share-->>-PartyWallWork: taken | written (TellLapse joins)
  end
  Shared-->>PartyWallWork: ReadNotAllowed reads facts/notices.json
  Shared-->>PartyWallWork: ReadNotAllowed reads facts/read.json
  Shared-->>PartyWallWork: ReadDone reads facts/notices.json
  Shared-->>PartyWallWork: ReadDone reads facts/read.json
  Note over PartyWallWork: again: Planning —gaveUpPlanning→ TellGivenUp
  Note over PartyWallWork: again: Underway —gaveUp→ TellGivenUp
  Note over PartyWallWork: again: Underway —isAbandoned→ TellGivenUp
  Note over PartyWallWork: again: Underway —alreadyAbandoned→ TellGivenUp
  Note over PartyWallWork: again: Underway —wasStopped→ TellGivenUp
  Note over PartyWallWork: again: Underway —tooLateToStart→ NoteLapse
  Note over PartyWallWork: again: TellLapse —lapseTold→ Planning
```

