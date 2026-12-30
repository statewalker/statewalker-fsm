# From written processes to running ones: what we learned

30 December 2026

## Short answer

**Later the same day:** the small guide proposed here was built and tried. In the one complete comparison it made 3 grave mistakes and a plain agent with the same plan none; see [evals/small-guide/README.md](evals/small-guide/README.md). The text below is as it was before that.

**Do not run the generated processes with real people yet.** Use what was learned to build something smaller: a guide in which a small state machine remembers, agents read and write, and a responsible person decides.

- **What works:** a state machine keeps deadlines, limits and waits better than a plain agent, and cheaper for each run (97 against 92 of 98 facts held). This was seen on two processes that were also used to build the tool.
- **What does not:** turning a real text into a complete process that serves several people well. Ten played cases held 37 grave mistakes, although every automatic test had passed.
- **Where the plain agent wins:** work done in one sitting. There the state machine was never closer to the right result and cost 3 to 9 times as much where it finished.
- **What theater gives:** a very good plan and a very good test. Written as roles, storylines and scenes, a process is easy to read; played with acted people, it shows its mistakes. It did not make the program itself more right.
- **What to do next:** test the small combined version against a plain agent on a text not used before, for an estimated $15 to $25, with a rule fixed in advance. Only then follow one real case, at first without sending anything.

## The goal, and why state machines

The goal is a system in which a process written for people can really be followed, by people and by AI agents together. The work so far concentrated on the first half: turning the text into something that runs. That part is called formalization.

**The form that was chosen** is the HFSM, a hierarchical finite state machine: named states, some inside others, and named moves between them. A process then becomes a chart, and an engine (`fsm.process`) runs the chart, asks people, starts agents and keeps a log.

**What was hoped for:**

- The process is always in a known place, also after a crash or a week of waiting.
- Limits, deadlines and loops hold, because code keeps them and not an agent’s memory.
- Agents are called only where something must be judged, so a run is cheap.
- Missing cases can be found by checking the chart before anything runs.

The first three hopes held in the tests with people, on two processes. The fourth mostly did not.

## What was done, in order

The work ran from 14 to 30 December 2026 and moved from “can a chart be made from a text?” to “does it hold when people act?”. AI tools come in three strengths here: small, normal and big tier.

| Step | What was done | What came out |
| --- | --- | --- |
| 1. A skill | A written guide (a skill) that tells one agent how to turn a text into a chart. 17 rounds on up to 8 example texts | 180 of 192 points in the last two rounds |
| 2. A state machine that formalizes | The same work cut into fixed stages, each by its own agent (Formalize v1) | 116 of 192: clearly worse |
| 3. Alternatives | Six other ways to divide the work between agent and code | Four got 166 to 177 of 192. Two that ran on 7 texts got 157 and 120 of 168. The cheapest let code build everything from one model (167) |
| 4. Formalizer v3 | One agent writes one model; code compiles, checks and tests it | 171 and 175 of 192 |
| 5. Interview, storylines, scenes, review | The writer questions the owner, writes the process as a play, and three fresh readers check it | 170 and 170 of 192 |
| 6. Skill against machine | Three large agent skills; then two processes with people | Skill better at one-sitting work, machine better with people |
| 7. Interwoven processes | A web shop and a general assembly, each built in four forms | The state machine is a good picture, not a surer way to a right program |
| 8. Real public texts | A party-wall procedure and an incident guide, played by acted people | “Not yet” for use with real people |
| 9. Storylines side by side | The Formalizer extended for lives that run at the same time; three more party-wall runs | Fewer of the known faults in the models; played cases not better |
| 10. Play and fix | A design that plays cases and sends mistakes back to the writer | A proposal; nothing is built |

The points come from a fresh AI evaluator, 24 per example text. Two totals that differ by about 6 are the same.

## Results: state machines against a plain agent with skills

Neither side wins everywhere: the plain agent was better at work done in one sitting, the state machine at work with people and waiting. There were three separate comparisons. They measure different things and must not be added up.

| Comparison | Plain agent with a skill | State machine | Better |
| --- | --- | --- | --- |
| Formalizing a text, 8 texts, points of 192 | 180, 180 | 116 (fixed stages) | Skill |
| Large skills, one sitting, 6 cases with both sides | Never further from the real result; $0.28 to about $0.72 a run | Further off in 2 of 6 cases; 3 to 9 times the cost where it finished | Skill |
| Processes with people, 2 processes, 10 runs a side | 92 of 98 facts held; 302 messages; $2.57 | 97 of 98 facts held; 100 messages; $0.37 | Machine |

All dollar figures in this table are measured.

### Formalizing a text

Fixed stages lost because roles, states, events and data depend on each other. Each stage saw less of the text, and a mistake made early came to light late. What worked was one agent with the whole text in view, and code for everything that follows from its model. The later Formalizer, built that way, came closer to the skill with 170 to 175 points, but did not pass it.

### Large skills in one sitting

The three skills were debugging, checking security findings, and statistics. The machine did more of the prescribed steps, but its result was never closer to the known right one.

- **The clearest case** was a bug with several parts. The plain agent fixed all of it in 3 of 3 runs. The machine fixed only the reported part in 3 of 3 runs, although its own notes named the rest.
- **Two runs broke off** on a fault in how the Formalizer writes its checks. With one more sentence in the request the machine was right too, at ten times the cost.
- **A middle way did well on that bug:** one agent call for each stage, and a fresh critic after it. It reached the plain agent’s result for $0.84. The full machine cost $1.13 to $1.33, the plain agent about $0.33.

### Processes with people, silence and interruptions

The two processes were an incident runbook and the onboarding of a new colleague, with acted people. Both sides came to the right end every time, and no mistake was grave.

- **The skill’s slips** were about memory and time. It took a repeated reason for a new one, asked a day late, and sent a welcome mail that had to wait for a confirmation.
- **The machine’s slip** was about words. An engineer wrote something beside a choice, and the form had no place for it.
- **Making the machine** costs $3 to $9 once. At $0.22 saved a run it pays back after about 13 to 43 runs.

**Read this last comparison with care.** Both processes were among those the Formalizer was developed on, and the facts were written by its maker. Six slips against one is a direction, not a rate.

## The theater investigations

Theater works best as a way to think, to show a process and to test it. As a way to write the running program it was not better than simpler forms. Nine investigations were found.

| Investigation | What was tried | What was seen |
| --- | --- | --- |
| 1. The theater model | A note that reads a process as script, production and performance | Useful rules, no measurement of its own |
| 2. A cast in the skill (round 14) | List every role, who is present, who may send each event | 155 points against 160 on 7 texts. Most of the drop came from a new scoring rule. The cast itself caused no trouble |
| 3. A casting stage (Formalize v1) | A separate agent lists the roles first | Part of the fixed-stage version that lost; its own effect was not measured |
| 4. Ways to write a play | At least eleven ways to layer the writing: roles first, storylines, scenes, scenes written side by side and stitched | Code and prompts are kept. No table of results was found in the repository |
| 5. Interview, storylines, scenes | The Formalizer writes storylines first, then scenes with contracts | 170 and 170 of 192, against 171 and 175 before: no gain on this score. All 8 texts cost $36 and $40, against about $15 before (measured, review included) |
| 6. Storylines and scenes against other forms | A web shop and an assembly, each as handlers, scripts, scenes, or facts and rules | Best to read, dearest to make, no more right |
| 7. Parallel children and shared facts | Storylines as child processes that watch the same facts | Works on the engine, with two settings changed |
| 8. Storylines side by side in the Formalizer | The same idea, generated from the party-wall text | Named faults fell from 7 to between 1.5 and 2.5; grave mistakes in plays did not fall |
| 9. Played cases | Acted people follow a script; a fresh judge reads the log | Found what no other check found |

### The ideas worth keeping

- **Roles, not names.** The process asks a role. Who plays it is decided for each case.
- **An outline, not a transcript.** Old Italian comedy fixed the entrance, the exit and what a scene must achieve. The actors made up the rest. A state should do the same for an agent.
- **One character, one scene.** Two things at the same time are two storylines.
- **The messenger.** News is a fact that everybody concerned can see, not a note to one person. Every wait needs a clock, since the messenger may never come.
- **Rehearsal.** Play the process with acted people before real ones depend on it.

### Storylines and scenes against simpler forms

A **storyline** is the life of one thing, such as a payment. A **scene** is a moment where several storylines meet. Fresh readers found 97 to 100% of the decision points in this form, against 87 to 98% in the others.

The rest speaks against it as a program. A capable maker got nearly everything right in every form. Making one design cost $2.64 to $3.56, against $0.68 to $0.94 for the others, and still $1.50 to $2.10 without its extra review. The checker found only 3 of 16 planted faults.

**Giving the same analysis as plain text to a maker of ordinary scripts worked about as well**, without any machine. This is the strongest sign that the value lies in the thinking, not in the form.

### Shared facts between parallel storylines

The first answer about our engine was “no, not for the glue”. A later test corrected it. Child processes in one run that watch shared facts got 199 of 199 shop cases and 200 of 200 assembly cases right.

This needs a higher limit on children and one setting switched off (`hotSet: false`). With the engine’s own settings only 2 of 200 assembly cases were right. The fault behind the second setting is mended in pull request 538, merged on 29 December; it was not tried again here.

### What works better

Seen in the tests, most useful first:

1. A fresh, capable reader and one round of mending. For about $1 to $1.75 this repaired the grave faults in the interwoven designs, in all three forms where it was tried.
2. Playing cases with acted people. Use it to find mistakes; whether an agent can then mend them is unknown.
3. Cast, storylines and scenes as the plan that people read.
4. Shared facts, when several things really live at the same time.
5. Generating the whole running program as a play. This is the weakest use so far.

## Real processes with several people

On real public texts the generated processes are useful first drafts, but they are not safe to run with real people. Two texts were tried: the British guide to party walls (building work next to a neighbour) and a public guide to handling a major incident.

### The first study

The best models kept 34 of 48 interactions between people in full and 11 in part. Interview and review helped with what the text leaves open: questions put to the owner rose from 8 to 18 of 23, and grave faults in the models fell from 13 to 3. They made the runs 2.4 times as dear.

Then four cases were played with acted people. Two ended as they should, and every one held at least one grave mistake. The usual causes were:

- News did not reach somebody who was busy elsewhere.
- A message nobody had asked for was lost.
- People affected by a decision were never told.
- Two people with one role were treated as one.
- A silent person could stop the run for ever.

### Storylines side by side, three more runs

The Formalizer was then given shared facts, notices, and “doors” through which a person can speak at any time. The party wall was made again three times and played with the same two cases.

| Measure | Before | Run 1 | Run 2 | Run 3 |
| --- | --- | --- | --- | --- |
| Named faults still in the model, of 7 (maker’s own count) | 7 | 2 | 2.5 | 1.5 |
| Grave mistakes in two played cases | 7 | 8 | 11 | 10 |
| Facts held, of 24 | 21 | 21 | 16 | 21 |
| Right ends, of 2 | 1 | 1 | 1 | 1 |
| Cost of the run, measured | $8.30 | $10.02 | $11.06 | $13.30 |

By rules written down beforehand, the first two runs together were “the same” and the third was “not improved”. The known faults mostly went away, and new ones took their place.

In run 3, six of ten grave mistakes came from one step. When two surveyors disagreed, one “no” sent the matter straight to a third person whom nobody had chosen.

**Mended since, but not measured:** notices stay open until they are read, late replies arrive, and a new rule says that those who disagree get another round. Whether the writer follows that rule is not known.

### All ten plays together

Ten plays hold 37 grave mistakes made by the machine and 2 made by the acted people. Five of the ten came to the right end. All the generated test paths had passed and had shown none of this, because such a path only gives the answers the model expects.

## What works, what does not, and why

Code is good at remembering and bad at understanding; agents are the other way round. Most results follow from that.

|  | Seen | Why (our reading) |
| --- | --- | --- |
| **Works** | A machine that keeps deadlines, limits and waits | Nothing depends on an agent remembering |
| **Works** | One agent that sees the whole text, and code that builds the rest | Decisions about a process depend on each other |
| **Works** | An interview with the owner before writing | A text leaves much open, and guesses become faults |
| **Works** | A check by somebody fresh | The maker does not see their own gap |
| **Works** | Reading a running case from its mails: 34 of 36 facts right, for $0.05 to $0.09 a reading | Agents read free text well. These mails were unusually clean |
| **Does not** | Many small agent stages in a fixed order | Each sees too little, and mistakes surface far away |
| **Does not** | Test paths as proof that people are served well | They only play the answers the model expects |
| **Does not** | Forms as the only way to speak | Real people add conditions, change their minds and speak unasked |
| **Does not** | More rules for the writer | Known faults go, others come |
| **Does not** | Asking a judge to explain itself in order to judge better | Two tests found no gain |
| **Unknown** | Any of this with real people | Every person so far was played by an AI |

**The main cause of trouble** is that a chart knows that something happened, but not what it meant. “Yes, if the neighbour pays” became “refuse”. “I am going to appeal” became an appeal. The meaning was in the words, and the machine kept only the choice.

**The second cause is size.** The party-wall text has 919 words. Its models have more than 5,000 lines and the generated files about 30,000. Nobody can check that by reading, and readers answered questions as well or better from the source text.

## Lessons learned

The largest lesson is about proof: the measures used for a long time did not see the mistakes that matter to people.

1. **Measure what people experience.** The usual score put the weaker models above the better ones in both real texts. Played cases showed the difference.
2. **Divide by what can be computed.** Let an agent interpret and let code do what follows. Do not divide by topic.
3. **Keep the machine small.** Put a state only where responsibility changes, somebody waits or decides, or something cannot be undone.
4. **Keep people’s words.** A choice without the sentence beside it can turn into its opposite.
5. **Telling is work too.** For each decision and each end, ask who must hear of it.
6. **Silence is an answer.** Every question needs a limit and a next step.
7. **A “no” is not the end.** People who disagree need another round before somebody decides for them.
8. **Ask the owner early.** An owner could settle in a minute what later cost whole test cases.
9. **Write the decision rule before the test.** It twice stopped a hopeful reading of the party-wall runs.
10. **Test on texts that were not used for building.** The good result with people still lacks this.
11. **A finding must reach somebody who acts.** In the third party-wall run a reviewer named the missing choice of the third surveyor. It was rated “medium” and never sent to the writer.

## How to combine the findings

Build a guide that helps people follow a process, not an autopilot that runs it for them. A small state machine keeps the thread, agents with skills do the reading and writing, and one responsible person decides what is unclear. **This whole section is a proposal.** The parts were tested apart; the combination was not.

```mermaid
flowchart LR
  W[Written process: text, skill or old mails] --> Plan[Plan of one or two pages: cast, storylines, scenes]
  Owner([Owner answers and confirms]) --> Plan
  Plan --> M[Small state machine: who, by when, how often; shared facts; log of every message]
  People([People speak in their own words]) <--> A[Agents with skills: read, draft, check]
  A <--> M
  A <--> L([Lead person approves, settles the unclear])
  L --> C[Cases: every mistake is kept]
  C -. the plan is corrected .-> Plan
```

*The machine remembers, agents read and write, a person decides. The dashed line is the way it learns.*

### Who does what

| Part | Its job | Basis |
| --- | --- | --- |
| **Small state machine** | Whose turn it is, deadlines, limits on rounds, what was settled, surviving a restart | Seen on two processes used in development |
| **Agent with a skill** | One whole stage at a time: read a reply, draft a message, do the expert work | Seen in one-sitting tasks |
| **Fresh checker** | Judges a stage’s result against a written criterion, before it counts | Seen on one of two cases; it cannot see what the criterion leaves out |
| **Theater plan** | Cast, storylines and scenes on one or two pages, for the owner to confirm | Readable for AI readers; no person has tried it |
| **Shared facts** | News that everybody concerned can see. If two decide at once, the first one counts | Seen on the engine, with settings changed |
| **Lead person** | Approves every message that commits somebody, and settles unclear answers | Proposed |
| **Played cases** | Rehearsal before a new or changed process is used | Seen to find mistakes |

### Rules for working with people

1. **Free words come first.** People answer as they like. An agent proposes what the answer means and shows the sentence it rests on. An unclear or conditional answer goes to the lead.
2. **Anybody may speak at any time.** Each message is kept and reaches somebody, also when nothing was asked.
3. **Every question has a limit**, and silence goes to the lead.
4. **Every decision has a list of those who must be told.**
5. **An action that cannot be undone** waits for a person’s yes.
6. **An agent is guided the same way as a person:** it gets the goal of the stage, what it may use and what must be true at the end, not each small step.

### How it learns

When the lead corrects something, the moment is kept as a case: what was known, what the system proposed, what was right. An agent may suggest a change to the plan. The owner accepts it, and all old cases are played again before the new version is used. Nothing changes by itself.

### The smallest useful version

Start with **one case file and one assistant**, for one process and one team:

- The confirmed plan, with perhaps 10 to 20 states written or corrected by hand, not the thousands of generated lines.
- A log of all messages, and a list of who owes what by when.
- An agent that reads each new message, updates the list and drafts the next message.
- A lead who sends or changes every draft.

This avoids the weakest link, a large generated program that talks to people alone. The Formalizer stays useful for its interview, its open questions and a first draft.

## How to proceed

Test the small combined version against a plain agent on a text nobody has built for, before spending more on generation. All costs below are estimates for model calls; people’s time is not included.

| Step | What | Cost | Go on if |
| --- | --- | --- | --- |
| 1. Free checks | Run simple code checks over the ten kept logs: repeated questions, lost words, people never written to | $0 | They raise nothing false on what the judges found right |
| 2. The fair test | Build the small version for the Kubernetes security release process. Its key exists, but no model was ever made. Play 2 cases twice, for it and for a plain agent with a clock and a full log | $15 to $25 | See the rule below |
| 3. Shadow | Follow one real case with the team’s consent. The system only shows what it would do and sends nothing | A few dollars | The lead finds no grave wrong proposal, and says it helped |
| 4. Assisted | The same, but the lead sends its drafts | A few dollars a case | Several cases without a grave mistake reaching anybody |
| 5. More freedom | Only messages that commit nobody go out alone, such as reminders | Unknown | Decide after step 4 |

### The rule for step 2, to be fixed now

- **The combined version goes on** if it has at most one grave mistake a case on average, at most half as many as the plain agent, no fewer facts held, and every case at its right end.
- **The plain agent goes on instead** if it meets the same limit of one grave mistake a case and the combined version is not clearly better. It is simpler, so a tie goes to it.
- **Stop before real people** if neither meets the limit. Then keep the plan, the interview and the review as tools for people who write processes.

Eight plays are few. They decide whether to spend more; they prove nothing for good.

### What to do with play and fix

Play and fix is only needed if the aim is still to generate complete processes from a text. Its two test steps are estimated at $5 and $15. The rule in its design is good: grave mistakes at most half, no fewer facts, no right end lost, or stop. We would run the fair test first.

### Open questions for you

1. Which real process, with which team and lead, could be followed in step 3?
2. Is the aim to help people follow a process, or to run it without them? The first looks reachable from here; the second does not yet.
3. Who may see the messages of a real case, and how long may they be kept?

## Sources and limits of the evidence

The evidence is good enough to choose the next test, not to promise a result.

- **No real person took part.** People, judges, readers and answer keys were AI agents.
- **The samples are small:** often one or two runs for each case.
- **Some counts are the maker’s own**, such as the seven named faults and the causes of mistakes.
- **The tests differ.** A score from one study cannot be set against a score from another.

Where the facts come from, in the repository `statewalker/statewalker-fsm`. Paths without another folder start at `packages/fsm.process/docs/from-description-to-run/`, branch `claude/formalizer-parallel`.

| Topic | File |
| --- | --- |
| Rounds of the skill, the cast | `evals/iterations.md` |
| Fixed stages and alternatives | `ANALYSIS.md`, `PROTOTYPES.md`, `REDESIGN.md` |
| The theater model | `theater-model.md` |
| Ways to write a play | `evals/mutations/` (`layers.ts`, `variants.ts`) |
| Formalizer v3 and its scores | `formalize3/README.md`; `evals/runs/r1`, `r3`, `n1`, `n2` |
| Large skills | `evals/large-skills/README.md` on branch `claude/large-skills-eval` |
| Work with people | `evals/people/README.md` |
| Reading a case from mails | `evals/from-artefacts/README.md` |
| Whether explaining helps a judge | `evals/supervisor-reasoning/`, `evals/unclear-judging/` |
| Interwoven processes | `packages/fsm.process/docs/interwoven/README.md` |
| Parallel children, shared facts | `packages/fsm.process/docs/interwoven/parallel/README.md` |
| Party wall and incident | `evals/real-processes/README.md`, `PARALLEL.md` |
| Play and fix | `PLAY.md` |

**Not read:** the tickets 650 and 1105 of `statewalker-root`, which is another repository. They may hold results that are missing here, such as those of the different ways to write a play.
