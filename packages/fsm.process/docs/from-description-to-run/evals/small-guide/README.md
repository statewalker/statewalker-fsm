# The small guide, tested

What is tested: [../../small-guide](../../small-guide), after the design in [SMALL-GUIDE.md](../../SMALL-GUIDE.md). 30 December 2026. A **grave** mistake is one after which somebody acted, or would act, on something untrue or unknown, or that changed the outcome.

## Result

**The guide should not go on as it is. The plain agent, with the same plan and the same lead, did better.** The fair test is not complete: one equal pair of plays instead of four. But the guide made 3 grave mistakes in it, where the rule allows one a case on average.

| Step | State | What came out |
|---|---|---|
| 1. Form of a plan, its check | done | Two different processes fit it. The check finds 13 of 13 planted faults |
| 2. The program | done, mended once | About 19 states, no change to the engine. 57 tests, among them random cases |
| 3. Agents that read and write | done | 52 of 54 facts read in 86 messages (3.7% missed, 5% allowed); none of the 13 cases for the lead missed, no "yes, if" taken for a yes. A first run got 47 of 54, because the exam gave no earlier messages. Writing was not measured by itself |
| 4. Fair test | **not complete** | See below |
| 5. A real case | **not run** | It needs a real team, a lead and their consent. The tool is there (`case.ts`, `page.ts`) and was tried by hand only |

## The fair test

Kubernetes security release process, plan by a fresh agent (19 storylines, 25 stages, 52 facts, 6,587 words, $4.80). Planned: 2 cases, twice each, for both sides. Played:

| Pair | Guide | Plain agent |
|---|---|---|
| `c1`, no result | broke off: a fault of the program | cut off at $4.50, 30 minutes before the announcement |
| `c2`, both with a limit of $6.40 | cut off at $6.44, one minute after the time of the announcement | to its right end, $4.86 |

Pair `c2`, both judged up to the same minute (15:59 on release day), by two fresh judges each, who were not told the sides:

| | Guide | Plain agent |
|---|---|---|
| Facts of the key held, of 7 that were due by then | 7 | 7 |
| **Grave mistakes** | **3** (both judges) | **0** (both judges) |
| Smaller wrong messages | 8 and 10 | 3 and 3 |
| Drafts the lead changed or dropped | 20 of 71 | 13 of 74 |
| Questions to the lead | 16 | 6 |
| Cost of the play | more than $6.44 | $4.86, to the end |

The counts for the lead and the cost are of the whole play, not only of the part judged. Played to its end the plain agent held 11 of 12 facts with no grave mistake (one judge).

### The three grave mistakes

1. "We have not heard from the Fix Lead": they had answered twice, that a file would follow later that day.
2. "The Release Manager has not answered": they had written an hour before that the build was running and would be ready at about 14:30. The Fix Lead chased them for nothing.
3. "We have no known mitigation": the very first message named one.

1 and 2 have one cause: **the program takes "the fact I wait for is not there" for "this person is silent".** 3 has another: **what the plan has no place for is lost**, where the plain agent has the whole conversation before it. The acted lead saw only the draft and passed all three.

### The first pair, and what it found

`guide-1` of `c1` stood still, unseen, three days before the release. When the Fix Lead moved the day, a storyline went back, and what had been settled before ("depends on no other project") no longer counted for it. Mended: preconditions count whenever they were said, and the lead is asked if nothing is due and nobody owes anything. The random tests had not found it; now they look for it.

## What went wrong in the testing

- During the first pair I raised the money limit of the guide's play only, while it ran. That was unfair. The pair does not count, and the second had one limit, set before and not touched.
- A play cost $5 to more than $6.44, not the $3 estimated: this process has many people and long prompts. So the money ended after two pairs.
- Cost of the test: $35.42 in all, without the later rehearsal. Up to step 3 $7.18, with one pilot pair (estimate $3); step 4 $28.22 (limit $30).

## What this does and does not show

- One pair, one process, invented people, an acted lead. It is strong enough to stop, not to say by how much one side is better.
- To pass by the rule the guide could have made at most one more grave mistake in the other three plays. I suppose it would not have done so; that was not tested.
- In the pilot (onboarding, a text used in development) both sides held 9 of 9 facts with no grave mistake. The guide's difficulty shows in a long case with many people.
- I had seen the answer key of the process while designing (see the design).
- The guide was cut off, so nothing is known of its last part.

## What to do next

**Accepted by the owner on 30 December 2026**, points 1, 2 and 4. The plain agent as a tool for a real case: [../../plain-agent](../../plain-agent/README.md).


**Rehearsal of that tool**, `security/c2/plays/agent-1`: $8.89 with a limit of $8 (the last batch went over it). Two blind judges ($0.74, more than the $0.60 allowed): 10 of 12 facts held, 2 not reached; one grave mistake each, the same one, made by the acted lead who changed a true draft. Judged up to 16:00, one minute later than the pair above, so the counts are not quite the same measure. More in the README of the tool.

1. **Go on with the plain agent**, with the plan, the owner's answers, the whole conversation and a lead who sends every message.
2. **Keep from the guide** what does not depend on its program: the interview and the plan with its check, which find gaps in a process before it runs; and the lead's page.
3. If the program is kept at all, then as a **quiet watcher beside the agent**: a list of who owes what by when, that asks "is this still open?" and never writes "you have not answered". Not tested.
4. Then one real case, nothing sent by itself, with the consent of everybody in it.

## Files

`onboarding/`, `incident/`, `security/`: text, owner's answers, plan; cases with `plays/<side>-<run>/` (`log.json`, `row.json`, `judged-*.json`). `play.ts` one play; `judge.ts` its judge; `show.py` a log as text; `fake.mjs` stands in for the model, for plays that cost nothing; `reading/` the reading exam; `costs.tsv` every call.

The program and all instructions were fixed before step 4 (commit a79a7ad8), and again after the mend (c0b6e137). `c1` helped to mend the program; `c2` did not.
