# Can the Formalizer's state machines be our automation engine?

**Not as the general engine; yes for one kind of workflow, and that part is not proven yet.** We tried four workflows people really automate. State machines made by the Formalizer did all of them right, also when a call failed, its answer was lost, or the server restarted in the middle. But a short script written by an AI from the same description was just as right in every case, was made about ten times cheaper and five times faster, and with the same AI tier it costs no more to run. So for a workflow with no person in it (a nightly sync), use a plain job. For a workflow that is a short chain with one AI step, a script is enough. A state machine can only earn its price where people approve, answer late and must be able to see and trust what happens (refunds, invoices). We expect that, but did not measure it. **Build first what both need, in the host:** a list of operations that code may call, each with a rule for "nobody knows whether it happened"; a log of calls; what starts a run, once for each event; and "tell somebody when it ends badly". The `call` step inside the engine comes after that, if a test with people shows that they gain from the state machine.

## What we compared

The same description and the same operations went to three sides: a **machine** made by the Formalizer and run by our engine, one **AI agent** that does the whole work with the operations as tools, and a **script** written once by an AI on the job form the platform chose. The cases, the facts that must hold and what counts as success were committed before the first scored run ([evals/README.md](evals/README.md)). All systems are local fakes, and code reads the facts from their records.

| workflow | machine: runs right | script, made twice: runs right | agent: runs right |
| --- | --- | --- | --- |
| `refunds`: approval, reminders, money goes back once; no AI | 10 of 10 | 10 of 10, 10 of 10 | 30 of 30 |
| `invoices`: an AI reads the mail, approval | 30 of 30 | 30 of 30, 30 of 30 | 27 of 27 |
| `tickets`: an AI sorts, the phone rings at most once | 27 of 27 | 27 of 27, 27 of 27 | 24 of 24 |
| `newsletter`: nightly sync, no AI, no person | 7 of 7 | 7 of 7, 7 of 7 | 11 of 12 |
| **together** | **74 of 74** | **148 of 148** | **92 of 93** |

The agent's one wrong run left one customer of 60 off the list after an error, and told nobody.

**Read the machine's column with care.** Its first scores were 9 of 10 for `refunds` and 24 of 27 for `tickets`. Both faults were in our test harness: it gave a question for Jonas to Mara, and it let Nadia say "yes, the service is down" when her words did not say so. We changed the harness after seeing these results, wrote it down, and ran all of the machine's cases again. The rows from before are in [evals/results](evals/results).

| | machine | script | agent |
| --- | --- | --- | --- |
| **cost to make** one workflow | $2.89 to $4.43 | $0.29 to $0.49 | nothing |
| **time to make** | 6 to 14 minutes | 1 to 4 minutes | nothing |
| **size** | a model of 1,000 to 2,000 lines | 120 to 300 lines | the description |
| **cost of a run**: `refunds`, `newsletter` | $0 | $0 | $0.027, $0.141 |
| `invoices` | $0.0013 | $0.008; $0.0005 on the small AI tier | $0.021 |
| `tickets` | $0.008 | $0.005 to $0.008; $0.0004 on the small tier | $0.038 |
| **seconds of work**, `invoices` | 10 | 3 | 13 |

- For `invoices` the machine's run is cheaper than the script's only because the Formalizer chose the small AI tier and the script's writer the normal one. With the same tier the script is cheaper, and still 57 of 57 right.
- The machine's seconds include short waits of our harness. They are an upper limit, not the engine's speed.
- Against the agent, a machine has paid for its making after about 20 runs of `newsletter`, and 140 to 200 runs of the other three. A script needs 2 to 25.

**Against what we said would count as success:** no more grave faults than the script: yes (none, and none). Clearly fewer than the agent: **no** (none against one in 93 runs). At least ten times cheaper a run than the agent: yes for three workflows, **no for `tickets`** (about five times). And we had written: if the script is as right and cheaper to make, the machine must bring something else, or it is not worth it. That is where we are.

### When the rule changes while old requests wait

A second round, planned after the first one and before any run of it. New rule: above 500 euros Jonas must approve too. Three old requests of 250 euros wait at that moment.

Both sides did all of it right: the machine 4 of 4, and three changed scripts 4 of 4 each. An old run of the machine keeps the version it began with, so this is sure by design. The scripts ran again from the top with the new code, and it worked because each change kept the names of the old steps. The change cost $0.19 to $0.26 for a script. The Formalizer has no "change this model", so it made everything anew for $4.27.

### On a Durable Object

The Formalizer's `refunds` library runs on a Durable Object in local workerd. The test stops the whole server after the money went out and before the answer came, and starts it again on the same storage. The run goes on, looks first, and pays once (`test/workerd/automation.workerd.test.ts`). With the look taken away the same test pays twice, so it does see the fault.

## What we learned

1. **Care with the calls made it reliable, and that does not need a state machine.** All three sides were told for each operation whether a second call is safe, and all looked first where it is not. Without that care it goes wrong: a naive script of ours, a control with the same operations, got 2 of 10 refunds right. The difference between machine and script is *who* takes the care. In the machine it is our code, the same for every workflow. In a script the AI must write it anew each time; it did so in all eight.
2. **The Formalizer uses `call` steps well.** In all five libraries every outside call became code; an AI step stayed only where something is read or sorted. No model was mended by hand.
3. **It asks good questions first.** "If the approval takes so long that the 30 days run out, is the refund still paid?" It asked six such questions in five runs (we let it take its own proposals). The script's writer decided such things alone, and named some of them afterwards.
4. **Its reviews find real gaps, and it pays for them.** In `newsletter` a late start moved the 24 hours, and customers would have been missed. The review found it, and four more steps repaired it. Both scripts had this right at once, in two lines.
5. **It leaves points open.** Each library's `RESULT.md` lists some. One is in all four and is a false alarm that our prototype causes: the reviewer thinks a failing call goes round for ever. It does not (there is a test); the chart just does not show it.
6. **The engine's rules have no sum, no rounding and no clock.** "Do the lines add up?" and "within 30 days" needed small operations of our own (`code.sum`, `code.daysSince`).
7. **Work goes into what the engine should give.** Reminders, "tell Mara when something goes wrong" and "what if that mail fails too" fill a large part of each model.

## What to build, in this order

1. **Operations in the host**: the list with `effect` and `repeat`, the log of calls, limits, keys added outside the run. Plain jobs and state machines both use it. On the platform an operation should be a fragment's command (ADR 2026-12-20), with `repeat` as its one new part.
2. **What starts a run**: an event or a schedule, and one run for each event. The ADR of 2026-12-18 leaves repeating jobs to a decision of their own; this is a reason to take it.
3. **Two rules of the host**: a form that opens is sent to its person, and a run that ends badly is reported to its owner.
4. **A choice before the Formalizer starts**: no person in it → a plain job, written by an AI. People, waiting, or a need to show what happened → a state machine.
5. **A test with people**: can they see from the machine, better than from a script, what will happen, what happened, and what to change? Only a yes makes step 6 worth it.
6. **The `call` step in the engine** (design C in [DESIGN.md](DESIGN.md)). Now it is an agent step sent to code, so the history calls it an "agent".

## Issues to file (none was filed)

- Host: operations with `repeat` and a log of calls; and a decision on where they live beside fragment commands.
- Host: start on an event or a schedule, with one run for each event.
- Host: send a form to its person; report a bad end to the owner.
- Engine: a `call` block, shown as a call in the history.
- Engine: a sum, rounding and a clock in the rules.
- Formalizer: "change this model" from a new description, instead of making it anew.
- Formalizer: take `--operations` and `--event` into the main version (this branch); let the reviewer see that a call's tries end.
- Formalizer: reminders and "tell somebody" as one short form in the model, not as steps each time.
- Platform: find out what a waiting Cloudflare Workflow does when its code changes. Our research could only guess.

## What this does not show

- **The cases are too easy to tell machine and script apart.** Both are at the top. We can say that the script is not worse here, not that they are equally good in general. Real systems fail in more ways than our fakes.
- Each machine was made once; the scripts twice. A second making of the machines would have cost about $17.
- Not measured: what a person can understand, change and trust. This is the best reason for a state machine, and it stays open.
- The script ran on our own small copy of the job form, not on Cloudflare Workflows. Only `refunds` ran on a Durable Object, and nothing ran on celld.
- People were played by code with fixed words. Lists had at most 300 items, with no paging. No real connection, key or rate limit was used.
- The Formalizer ran in its light form, without trying real agents.

## Where things are

- [DESIGN.md](DESIGN.md): what an automation engine needs, what we have, three designs.
- `engine/`: the prototype: operations, calls, start of a run. No change to the engine itself.
- `../from-description-to-run/formalize3/`: the `call` step (`compiler/calls.ts`, `writer/CALLS.md`, `examples/loan`).
- `evals/`: cases, harness, the made models and scripts (`made/`), all rows (`results/`), and the cost ([SPEND.md](evals/SPEND.md): about $34 of the $40).
