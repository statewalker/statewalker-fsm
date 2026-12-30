# Storylines side by side: the party wall before and after

The next section was written before the first new run and is not changed afterwards. The results follow it.

## What counts as better, the same or worse

"Before" is one run (`runs/full/p1-party-wall`). "After" is two runs, with nothing changed between them. Two runs of the same Formalizer differ by about 3 of 24 points of the usual evaluator, so small differences say nothing.

| Measure | Before | Better: mean of the two runs | Worse: mean of the two runs |
|---|---|---|---|
| A. Named faults that still happen, of 7 (listed below) | 7 | 4 or fewer | (cannot be) |
| B1. Grave mistakes in the two played cases, together | 7 | 4 or fewer | 10 or more |
| B2. Facts held in the two played cases, of 24 | 21 | 24 | 18 or fewer |
| C. Interactions kept in full, of 19 | 13 | 16 or more | 10 or fewer |
| D. Usual evaluator, of 24 | 17 | 20 or more | 14 or fewer |
| E. Grave faults the judge finds in the model | 2 | 0 | 4 or more |

Between the two limits a measure is the same. If one run is better and the other worse than before on a measure, that measure is the same, whatever the mean.

- **Better** in all: A and B1 are better, and none of B2, C, D, E is worse.
- **Worse** in all: B1 is worse, or two of B2, C, D, E are worse.
- **Mixed**: A and B1 are better, and one of the others is worse.
- **The same**: everything else.

Right ends of the played cases (1 of 2 before), open points, inventions, cost, time and lines are reported but decide nothing: with two cases, or one number a run, they say too little.

The seven named faults, each counted as still happening when the model lets it happen in the ordinary course (not only when the play shows it): the neighbour never hears the work was given up; damage reported during the works gets lost; one surveyor makes alone what two must make; a proposal is announced as the award; a silent person blocks the run; workers and payers have no part; people affected are not told. A fault half mended (one of two sides, one of two moments) counts as half.

## Result

**By the rule above: the same.** Most of the named faults are gone from the models. But the played cases are not better, and one of the two runs played worse than before. "Judge", "player" and "evaluator" below are fresh agents that did not see each other's work; the judge has the key.

| Measure | Before | Run 1 (`side1`) | Run 2 (`side2`) | Mean | By the rule |
|---|---|---|---|---|---|
| A. Named faults that still happen, of 7 | 7 | 2 | 2.5 | 2.25 | better |
| B1. Grave mistakes in the two played cases | 7 | 8 | 11 | 9.5 | the same (worse from 10) |
| B2. Facts held in the played cases, of 24 | 21 | 21 | 16 | 18.5 | the same (worse from 18) |
| C. Interactions kept / in part / lost or left out, of 19 | 13 / 5 / 1 | 15 / 3 / 1 | 13 / 5 / 1 | 14 kept | the same |
| D. Usual evaluator, of 24 | 17 | not done (money) | 17 | one run only | the same |
| E. Grave faults the judge finds in the model | 2 | 1 | 1 | 1 | the same (better at 0) |
| All faults the judge finds | 11 | 10 | 9 | 9.5 | decides nothing |
| Right ends of the played cases, of 2 | 1 | 1 | 1 | 1 | decides nothing |
| Open points asked, of 11 | 9 | 8 | 9 | 8.5 | decides nothing |
| Invented | 5 | 5 | 6 | 5.5 | decides nothing |
| Cost of the run | $8.30 | $10.02 | $11.06 | $10.54 | decides nothing |
| Minutes of the run | 54 | 48 | 35 | 41 | decides nothing |
| Lines of the model file | 5653 | 5828 | 6619 | | decides nothing |

B1 and B2 are each half a point from "worse". Run 2 alone is worse on both, run 1 alone is the same on both.

The played cases one by one, facts held of 12 and grave mistakes:

| Case | Before | Run 1 | Run 2 |
|---|---|---|---|
| c1: one neighbour silent, one consents | 11, 4 grave, right end | 9, 6 grave, cut off | 5, 5 grave, cut off |
| c2: counter notice, then given up | 10, 3 grave, wrong end | 12, 2 grave, right end | 11, 6 grave, right end |

So c2, where people cross each other, came to the right end in both runs, which it did not before. c1, which came to the right end before, did not come to an end in either.

## The seven named faults

Counted in the model, as the criteria say. This count is mine, not a judge's: I built the structure, so read it with care.

| Fault | Run 1 | Run 2 |
|---|---|---|
| The neighbour never hears the work was given up | gone; seen in play | half: the neighbour is told, but the owner's words were lost on a notice, so in play it came 82 days late |
| Damage reported during the works gets lost | gone in the model; not played | gone in the model; not played |
| One surveyor makes alone what two must make | gone; seen in play | gone in the model; not played |
| A proposal is announced as the award | gone; seen in play | gone in the model; not played |
| A silent person blocks the run | half: silent neighbours and surveyors no longer block; an owner who does not answer a damage report does | still: the same owner's silence, and a neighbour who refuses in writing is asked again for ever |
| Workers and payers have no part | still: workmen have no role, payment is only named in the terms | half: workmen are told; nobody is asked to pay or to confirm it |
| People affected are not told | half: court decisions, replaced surveyors and the first surveyor (of the objection) are left out | half: the first surveyor is not told of the objection, workmen and surveyors not of access |

No play reached the building work, so nothing about damage, access or payment was seen running.

## What went wrong in the plays

1. **Run 2, c1: a refusal was not understood.** The neighbour wrote "I will not appoint anybody" and ticked no. The form counted that as incomplete and asked again, 59 times. The promised limit of 10 days never came: it starts afresh at each new asking (proved later, see below).
2. **Run 1, c1: the owner was asked every hour whether the work starts now**, after saying it starts on 14 June. The guide says a typed date is to be waited for; the writer did not do it here, and no check found it.
3. **Both: what people say on a notice is easily lost.** A person who is told something gets a form with it. The players answered there, and the answer went nowhere useful or the form had closed. In run 2 the owner gave up the work that way. This is a weakness of the structure as I built it: the leader's notices take no reply at all.
4. **Run 1: the owner's name was blank** in the messages about a dispute. This was a fault of my compiler: a child started by an entry of a list read its parent's values as its own. Mended after both runs, with a test; the runs above have the fault.
5. **Both: the first objection goes straight to the third surveyor**; the first surveyor never sees it.

## Did the runs use the structure, and rightly?

Yes, both used it throughout: shared facts, one process for each neighbour, dispute and damage beside the main one, doors for what may come at any time, and one place that tells each person.

- Rightly: giving up, damage and access as doors; disputes with a life of their own; an award that is a fact only when both surveyors, or the third, have decided.
- Not enough: in run 2 nothing listens to the notice of access. In run 2 a counter notice can still come in after the award is made, and then changes nothing (the judge's grave fault). In run 1 a counter notice counts as unheard news and so jumps over the choice of the third surveyor (the judge's grave fault). Both grave faults are of the new kind: a storyline that hears something at the wrong moment.

**Easier to read? My view only; no fresh reader was asked (money).** The model file has about the same size: 7 processes instead of 6, 65 and 67 steps instead of 63. Who hears what stands in one place, which is easier. What happens next is harder to follow, because it hangs on conditions over facts and not on arrows. The generated charts are clearly more: 14 and 20 instead of 6, with 11,613 and 13,372 lines instead of 8,666.

## A gap in the proof

Neither run has a test path to its main good end. My path finder throws away each run that needed time to pass, and the good end always needs time. The report says only "paths pass" and does not name the missing end. The evaluator found this in run 2 (0 of 3 for paths) and reached the good end itself with eight paths of its own.

## Caveats

- One run before, two after, two played cases, and players that answer differently each time. Differences of a few points say nothing.
- **The last play (run 1, c1) had a limit of 44 messages, not the usual 70**, to stay under the cap. I think it changes nothing about the end: the question came every hour, and 14 June was 42 days off. The judge of that play counted two grave mistakes for steps after the cut.
- Run 1 has no evaluator score.
- During run 1 the compiler ran without end on a model that went round in a circle. I mended it while the run was going on (it now names the circle). The writer had already found the circle, so the run was not started again. It cost about 15 minutes and a dollar. Run 2 did not meet it. It is the only change between the freeze and the end of the runs.
- What I had seen before the runs: the README of this folder with the list of faults, the play script, the end of the cost table. Not the key, nor the old model. The seven faults were in my task, so the general rules I wrote for the guide were written by somebody who knew them. No word about walls or surveyors is in the material the agents got.
- The mend of the blank name came after the runs: 197 tests of the Formalizer pass, both models that start children from lists compile. The 131 older models were compared before the runs, not again after this mend; it touches only children started by an entry of a list, which they do not have.

## Mended after the runs, before the eight scenarios

The user asked for these four. The two runs above do not have them, and **no new run was made: what they do to a result is not measured.** No model call was needed.

1. **A limit runs from the first asking.** The fault was real: the engine enters the state anew when it asks again, and the timer starts anew with it. On a small process with a limit of 3 days and an answer refused every day, the old compiler still asked on day 5; the new one passes the limit at day 3.0. The step before the form now works out the moment once.
2. **Asking round and round is a finding.** An answer that leads straight back to its own question, and a plain "no" that is no answer. On the two models above the checks find the two faults that stopped the plays (the hourly question of run 1, the refusal of run 2), and more of the same kind: 6 findings in run 1, 4 in run 2.
3. **The good end has a test path.** Both models above now get one, and it passes on the real engine, in a copy where just the timers it needs pass at once. The report names every end no path shows.
4. **Words on a notice.** The one who leads can now write back, to a role and person they name. Each notice says that words are only passed on, and names what has a form of its own (such as giving up). Still open: a notice that is replaced by a newer one while somebody writes closes, and a late answer to it is refused.

Checks: 200 Formalizer tests pass; of the 131 older models 124 come out identical and 7 are refused as before. The limit was first mended for models with storylines only; it now holds for every model (18 of the older ones change by it, see `formalize3/README.md`). The walks of a check may now take 60 seconds, not 45.

## A third run (`side3`), on the mended version

**The rule, written before the first call** (also on the ticket of the Formalizer, statewalker-root#1105). The plays have improved if all three hold over the same two cases:

- at most 5 grave mistakes over the two plays (7 before; 8 and 11 in the last two runs);
- at least 21 of 24 facts held (21 before; 21 and 16);
- at least 1 of 2 right ends, and no play cut off because a question went round and round.

One run, tag `side3`, made as `side1` and `side2` were: Formalizer frozen at `e853b76a`, interview and review on, the same tiers, a blind judge with the key, both cases played with the full limit of 70 messages, fresh judges for the plays. The 24-point evaluator is left out to save money. At most $22. No case is played again because its result is bad. One run is a small sample: it decides whether to spend more, it does not prove the change.

### Result of the third run

**Not improved: one of the three parts of the rule fails.**

| Part of the rule | Needed | `side3` | |
|---|---|---|---|
| Grave mistakes over the two plays | at most 5 | 10 | **not met** |
| Facts held, of 24 | at least 21 | 21 | met |
| Right ends, and no play cut off by a question going round and round | at least 1 of 2, none cut off | 1 of 2, none cut off | met |

| Measure | Before | `side1` | `side2` | `side3` |
|---|---|---|---|---|
| A. Named faults that still happen, of 7 (my count) | 7 | 2 | 2.5 | 1.5 |
| B1. Grave mistakes in the two played cases | 7 | 8 | 11 | 10 |
| B2. Facts held in the played cases, of 24 | 21 | 21 | 16 | 21 |
| C. Interactions kept / in part / lost or left out, of 19 | 13 / 5 / 1 | 15 / 3 / 1 | 13 / 5 / 1 | 15 / 3 / 1 |
| D. Usual evaluator, of 24 | 17 | not done | 17 | not done |
| E. Grave faults the judge finds in the model | 2 | 1 | 1 | 2 |
| All faults the judge finds | 11 | 10 | 9 | 11 |
| Right ends of the played cases, of 2 | 1 | 1 | 1 | 1 |
| Open points asked, of 11 | 9 | 8 | 9 | 8 |
| Invented | 5 | 5 | 6 | 5 |
| Cost of the run | $8.30 | $10.02 | $11.06 | $13.30 |
| Minutes of the run | 54 | 48 | 35 | 41 |
| Lines of the model file | 5653 | 5828 | 6619 | 6228 |

| Case | Before | `side1` | `side2` | `side3` |
|---|---|---|---|---|
| c1: one neighbour silent, one consents | 11, 4 grave, right end | 9, 6 grave, cut off | 5, 5 grave, cut off | 11, 8 grave, right end (47 messages) |
| c2: counter notice, then given up | 10, 3 grave, wrong end | 12, 2 grave, right end | 11, 6 grave, right end | 10, 2 grave, wrong end (33 messages) |

**The grave mistakes, one by one.** The first column of causes is mine, traced in the model and the log; where the judge named another cause, it is said.

| | Case | What | Cause |
|---|---|---|---|
| 1 | c1 | The owner's surveyor is not told of the objection, nor asked for new terms | model: after one "no" the award goes straight to a third surveyor |
| 2 | c1 | The other surveyor is never shown second terms | model, the same step |
| 3 | c1 | The two surveyors are not asked to choose the third | model, the same step |
| 4 | c1 | The third is told "they selected you", which is untrue | model, the same step |
| 5 | c1 | The award has the very hours the other surveyor refused | model, the same step; the third surveyor, whom no script describes, took over the proposal |
| 6 | c1 | The workmen are told those hours | follows from 5 |
| 7 | c1 | Owner and neighbour are not told that the surveyors differed and a third decided | model: the notice of the award does not say it |
| 8 | c1 | The workmen are never told whether and when they may enter the lofts | compiler and model: the owner's notice of access was written on a notice that had closed, and was lost; the model does not ask for access before the start. The judge puts the lost words down to the played person, who had a form of its own for it |
| 9 | c2 | The neighbour's "I will not pay" is lost | model: the counter notice asks for a reason and does not keep it |
| 10 | c2 | The owner gives up on day 14, not on day 8, after the award is final, so the end is "not allowed" | played person (the judge says so too). They were asked nothing between day 3 and day 14 |

Six of the ten come from one step: how a disagreement between the two surveyors goes on. That does not change the count.

**The seven named faults** (my count, as before):

| Fault | `side3` |
|---|---|
| The neighbour never hears the work was given up | gone; seen in play: told the same day |
| Damage reported during the works gets lost | gone; seen in play: reported, repaired, confirmed |
| One surveyor makes alone what two must make | gone; seen in play. But a third, chosen by nobody, decided |
| A proposal is announced as the award | gone; seen in play |
| A silent person blocks the run | half: silent neighbours do not block, seen in play; an owner who never repairs does, in the model only |
| Workers and payers have no part | half: workmen are told to begin, seen in play; nobody is asked to pay, in the model only |
| People affected are not told | half: the surveyors do not hear of the award, nor the parties of the disagreement; seen in play |

**What the four mends did, as far as one run shows.** No question went round and round, and the refusal that stopped `side2` was understood at once. c1 came to its good end and for the first time a play reached the building work. The owner's words reached the neighbour. Not mended enough: seven replies came after their notice had closed. Some repeated what a form also said, but the access notice (8) and "I am going to appeal" were lost for good.

**The judge's two grave faults in the model.** One is of the structure I built: a notice nobody reads closes after 3 days and comes back only with later news, so an award can be overlooked until its time for appeal is over. The other is the writer's: once the work has begun, nothing in the main process listens to a late counter notice.

**Limits.** One run, two cases. The judges are fresh each time and count differently: one step gave six grave mistakes here. The model and the two played cases came first and the judge with the key last, to be sure of the money; nothing was left out but the evaluator. Nothing in the Formalizer was changed during the run.

## Mended after the third run: the notices

Two faults of the structure, without any model call. **No run was made with this mend: that it makes plays better is not measured.**

- **A notice stays open until it is read.** It closed after 3 days before.
- **Newer news no longer closes it**, so a late answer arrives. Each person has three forms, and what is new goes to one with nothing unread. Only with three unread at once does the one that waited longest close; what it said then comes back together with the news, but an answer being written on it is lost, as before.

Shown by an engine test on a small invented process (`test/formalize3/notices.test.ts`): an answer after 20 days, and one after seven later notices were shown and read, both reach the other side; with the compiler of `side3`, a notice left alone is closed by then. What was not read when the run ends is still given one day, not more.

The two lost messages of `side3` ("I am going to appeal", the access notice) would now be passed on as words. Whether the process then does the right thing with them is the model's matter.

More forms made the compiler's own runs slower. Its files in memory were made faster to pay for that: over the three party-wall models, 141 runs in the time given against 154 before, and the same number of steps with an event no run sent (39).

## Added after the third run: a rule for those who disagree

In all three runs one "no" sent the matter straight to somebody who decided for both; in `side3` six of the ten grave mistakes came from that step. The interview had answered that a third decides what the two "cannot agree on", and the writer took the first no for that. The guide now says: the no goes back with its reasons to whoever proposed, who changes it or stands by it, for a limited number of rounds; only then does somebody decide for them, found as the source says, who sees both sides; and whoever is told the result hears that they differed. Where the source does not ask for these rounds, they are marked as assumed and put to the owner.

An engine test shows that a model written by hand after the rule does this (`test/formalize3/disagree.test.ts`). **Whether the writer follows the rule is not known: no model call was made.** No check finds a model that ignores it.

## Money

$39.54 of $40: small trial $1.46, the two runs $21.08, experts $0.29, judges $2.91, plays $9.81, judges of the plays $1.28, evaluator $2.72. Each call is in `costs.tsv`.

Third run: $20.60 of $22: the run $13.30, expert $0.16, judge $1.90, plays $4.49, judges of the plays $0.75.
