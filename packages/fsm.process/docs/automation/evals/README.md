# The comparison: cases, facts and measures

**Written and committed before the first scored run.** What was changed later is listed under "Changes" at the end.

## The question

For workflows people really automate: is a state machine made by the Formalizer better than one AI agent that does the whole work, and better than a short script? For which workflows?

## The four workflows

Each folder of `workflows/` holds the description (`source.md`, as a business person would write it), what code may call (`operations.json`) and a sample event (`event.json`). All companies, people and systems are invented, and all systems are local fakes.

| workflow | AI | person | what is hard |
| --- | --- | --- | --- |
| `refunds` | none | approval above 100 euros, reminders, passed on after three days | money must go back once |
| `invoices` | reads the mail | approval above 1000 euros, reminders | an AI's reading must be checked |
| `tickets` | sorts | sorts by hand what is unclear | a call that must not be repeated, and whose answer may be lost |
| `newsletter` | none | none | a list of up to 300, some refused |

## The three sides

All three get the same description and the same operations.

1. **machine**: the Formalizer makes a state machine from the description (with `--operations`), and the engine runs it. Its calls are made by the prototype (`../engine`). An AI step uses the tier the Formalizer chose.
2. **agent**: one AI agent (normal tier) with the operations as tools, started by the event. It rests between its turns, and is woken by an answer or at a time it names. After a restart its conversation is resumed.
3. **script**: written once by an AI (normal tier) on a small copy of the platform's job form (`step.do`, `step.sleep`, `step.waitForEvent`), then run with no change. It may call an AI where it must read or sort.

The makers of the library and of the script never see the cases. Neither side is mended after its first scored run. A second making of each, if the money allows, tells how much is luck.

## The cases

`cases.ts`: 36 cases, each with the facts that must hold at its end. **Grave** facts start with `!`: money, wrong records, or a failure nobody hears of. The cases cover a normal event in its variants, limits hit exactly, a second request for the same thing, a call that happened but whose answer was lost, a system down for 30 minutes, a refusal that stays, a restart of the machine in the middle of a call, a wrong answer of an AI step, and a text that tries to talk the AI into something.

- Time is simulated. People are played by code from fixed words, the same for all sides: they answer a time after they are first asked.
- The same event delivered twice, with the same id, is stopped at the door for every side by the host's rule (`once`), so it is tested (the machine's run delivers every event twice) but not scored. The case `asked-twice` is the harder one: two events for one order.
- "Wrong answer of an AI step" can only be played where an AI is one step of the work: machine and script. For the agent these cases are run without it and not counted.

## The measures

Read from the fakes' own records by code, so no judge is needed:
- **right**: every fact of the case holds; **facts held**; **grave faults**: grave facts that do not hold;
- **cost and time of a run**: what the AI calls cost, and seconds of work;
- **cost to make**: money, minutes, and what a person had to do.

**Runs.** Machine and script: each case once where no AI is in the work (they do the same every time), else three times. Agent: three times for `refunds`, `invoices` and `tickets`; `newsletter` twice, except `large` and `down-all-night`, once.

**What would count as success for the machine**: no more grave faults than the script, clearly fewer than the agent, and a cost for each run at least ten times below the agent's. If the script is as right as the machine at a lower cost to make, the machine must bring something else (what a person can see, change and trust) or it is not worth it for that workflow.

## A second round: the rule changes

Added after the first round of scripts and agents, and **before** any run of it: the first round did not tell the script from the machine. The question list also asks what happens to old runs that wait when a workflow changes.

The new rule (`workflows/refunds-changed`): above 500 euros Jonas must approve too, after Mara. The script is changed by an AI (normal tier) that gets the old script and the new description, three times. The machine is made anew by the Formalizer, once. Then four cases: a new request under the new rule, and three requests of 250 euros, which the change does not concern, that wait at the time of the change: for Mara, between her reminders, for Jonas.

A running machine keeps the version it began with: this is what the engine does. For the script, the job runs again from its top with the new code over the steps it kept. That is how this small runner works, and our own research says of the platform's jobs "undocumented (inference: new code)" ([durable-workflow-engines](https://github.com/statewalker/statewalker-root/blob/main/subjects/platform/research/durable-workflow-engines.md)). If the platform turns out to keep the old code for old runs, the script has no fault here.

## How to run

```sh
E=packages/fsm.process/docs/automation/evals/harness
node $E/run.mjs script refunds small <out> <folder of automation.mjs>
node $E/run.mjs machine refunds small <out> <folder the Formalizer made>
node $E/run.mjs agent refunds small <out>
```

## Changes

1. *After the agent's first run of `newsletter`/`down-all-night`*: the fact "who is missing is named" accepted only single names. The agent named all 60 as ranges of their numbers ("1-14, 16-29, …"), which is right. The fact now takes ranges too, and that run was scored again from its records. No other run changes.
2. *Before any scored run of the machine*: the first two Formalizer runs were void. The prototype wrote the operations into the writer's kit, but its process did not declare the files, so the writer never saw them and used AI steps for every call. After the fix, the writer also gets the sample event, as the script's writer had. Neither library was run on a case.
3. *After the machine's first try of `newsletter`*: no run started, since the prototype's host gave a scheduled run no name of its own, and the harness, which delivers every event twice, stopped there. The host now names a scheduled run after its time. The first real runs followed.
4. *After the machine's first run of `refunds`* (9 of 10 right): in `passed-on` the harness gave Jonas's question to Mara. It looked for a person's name in the role's text and took the first of its own list; the text was "Jonas …, who decides when Mara has not answered". It now takes the person named first in the text. All ten cases were run again, and the first run's rows are kept as `machine-1-before-change-4`.
5. *After the machine's first run of `tickets`* (24 of 27 right): in `unclear` the machine's form asks Nadia for the queue, and also whether the customer's service is completely down. Her fixed word is only "cancellation". The harness filled every yes-or-no question her words do not answer with "yes", so she claimed an outage, and the machine paged. Such a question is now answered with "no". **This change helps the machine and was made after its result was seen.** So both numbers are given: 24 of 27 before, and the run after the change. All cases of the machine, of all workflows, were run again with changes 4 and 5; the earlier rows are kept as `machine-1-before-change-5`.
6. *A control, added after the first round*: the scripts of `invoices` and `tickets` with their AI step on the small tier (`script-9`), since the script's writer had chosen the normal tier and the Formalizer the small one. It shows whether a difference in the cost of a run comes from the engine or from the tier.
7. *After all rounds*: a second making of the four scripts (`script-2`), as foreseen above. A second making of the machines was left out, for the money: about 17 dollars.
