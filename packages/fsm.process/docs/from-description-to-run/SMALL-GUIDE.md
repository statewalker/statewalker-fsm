# The small guide: a design

**Status: built and tried on 30 December 2026; it did not pass, and should not go on as it is.** What came out: [evals/small-guide/README.md](evals/small-guide/README.md). The program: [small-guide/](small-guide/). The design below is left as it was written before. Why it was proposed: [FINDINGS.md](FINDINGS.md).

**In short:** a guide that helps people follow a process, one case at a time. The process is a plan of one or two pages that its owner can read and change. One small program, the same for every process, remembers: who owes what, by when, what is settled, who must be told. An agent reads what people write and drafts what they get. A person, the **lead**, sends it.

## The main decision: the plan is data, the program is always the same

The Formalizer turns each text into a program of its own: about 30,000 generated lines for a text of 919 words, which nobody can check by reading. Here there is **one state machine, built and tested once**, and it reads the plan.

| Considered | Why not |
|---|---|
| A generated program for each process | Ten played cases, 37 grave mistakes of the machine |
| An agent that follows the text by itself, with a clock | Good in one sitting; with people and waiting it forgot rounds, asked late and wrote too soon (92 against 97 of 98 facts). It stays the rival in the test below |
| That agent, with a tool that keeps the records | Close to this design. But the agent would still decide when to look, and be paid at every turn. Second choice, if the machine proves too stiff |

The price: a plan can say less than a program. What it cannot say goes to the lead.

## Who does what

| | Does | Never does |
|---|---|---|
| **Program** | keeps the records; starts and ends stages; counts rounds; watches limits; works out who must be told | understand a sentence |
| **Agent, reading** | says what a message settles, with the sentence it rests on | move the case |
| **Agent, writing** | drafts a message from the records | send it |
| **Checker**, a new conversation | compares what cannot be undone with the plan and the records, before the lead sees it | change it |
| **Lead** | settles what is unclear, sends, may overrule anything with a reason | |
| **Owner of the process** | accepts the plan and each change to it | |

The agent only proposes facts, and the program draws the consequences. So a slip of the agent is one wrong line that a person can see, not a wrong turn of the case.

## The plan

Two views of one file: `plan.json` for the program, a page of text made from it for people. It takes its form from the theater studies: a cast, storylines, and the moments where they meet.

| Part | Holds |
|---|---|
| **roles** | who takes part, and what each may settle |
| **storylines** | one for each thing with a life of its own; `each` if there can be several |
| **stages** of a storyline | the goal; who is asked; what must be known before; what must be true at the end; the limit, and what happens after it; how many rounds; whether it can be undone |
| **facts** | what can be settled: who may say it, which storylines it moves and where to, **who must be told** |
| **ends** | how a case can end, and what must be done and told before |
| **open** | what the text leaves open, with the owner's answer, or "ask the lead" |

Every line names the words of the source it rests on, or says `assumed`. About 10 to 20 stages. If a process needs many more, it is several processes.

An invented example, a talk by a guest:

```json
{
  "fact": "comes", "says": "The guest comes on the day.",
  "mayBeSaidBy": ["guest"], "moves": { "Invitation": "Settled", "Room": "Book" },
  "tell": ["host", "caretaker"], "src": "Once the guest has agreed, book the room."
}
```

```json
{
  "stage": "Ask", "of": "Invitation", "goal": "Know whether the guest comes.",
  "asks": "guest", "until": ["comes", "doesNotCome"],
  "limit": { "after": "5d", "then": "remind once, then the lead" },
  "rounds": { "of": "another date", "atMost": 2, "then": "the lead" }
}
```

**Code checks a plan**, with no agent: every stage has a way out and a limit; every fact is used, and says who is told or why nobody is; every role is asked or told something; every end can be reached; a "no" has a next step; what cannot be undone is marked.

## The records of a case

One folder for each case. Records are added, never changed; a correction is a new line.

| Record | One line |
|---|---|
| `messages` | when, from whom, to whom, the words, whole |
| `facts` | which fact, its value, **the message and the sentence**, clear or settled by the lead |
| `owed` | who owes what to whom, since when, by when, reminded how often |
| `drafts` | to whom, the text, why now, sent, changed or dropped by the lead |
| `decisions` | what the lead decided, and why |

What a person said beside a choice is never lost, because the message is the record and the fact only points to it.

## The program

One run of the engine for each case, four kinds of storyline, about 15 states:

```mermaid
flowchart LR
  In([a message, any time]) --> Read
  subgraph Reading
    Read[Read: agent] --> Check[Check: code]
    Check -->|clear| Settle[Settle: code]
    Check -->|unclear, with a condition, or not in the plan| Lead1{Lead}
    Lead1 --> Settle
  end
  subgraph Stage [Stages, one child for each storyline]
    Settle -->|facts| Now[stage] --> Next[next stage]
  end
  subgraph Owed [Owed, one child for each thing owed]
    Wait -->|limit| Remind -->|limit| Lead2{Lead}
  end
  subgraph Telling [Telling, one child for each draft]
    Write[Write: agent] --> Sure[Check: code, and a checker if it cannot be undone] --> Lead3{Lead} --> Sent
  end
  Next --> Write
  Next --> Wait
```

- **Reading.** One message at a time, in order; nothing is asked of its sender that it answers already. The agent returns only lines of these kinds: `fact` (with the sentence), `promise` (who will do what by when), `question`, `unclear`, `other`. The door for messages is always open.
- **What code checks in a reading.** The sentence is really in the message. The fact is in the plan. This role may say it. It does not contradict a settled fact. A "yes, if…" is `unclear` by rule, never a yes. What fails goes to the lead.
- **Settle.** Two facts that exclude each other: the first one counts, and the other side is told.
- **Stages.** A stage begins when what it needs is settled. It then creates what is owed and what must be told, from the plan. Nothing else creates messages, but the lead.
- **Owed.** Remind, then the lead. A limit runs from the first asking.
- **Telling.** News for one person at one moment is one message. Code checks that everybody on the list of the fact has a draft, and that names, dates and numbers in the text stand in the records.
- **The end.** Only when nothing is owed, everybody is told, and the lead says yes.

**The engine is used as it is.** All of this was seen working in the study of [parallel children](../interwoven/parallel/README.md): one run, children that watch shared facts. It needs two settings of the host, a higher limit on children and `hotSet: false`. The mend that may make the second needless (pull request 538) is not in this branch. Nothing in `packages/*/src` changes.

## What the lead sees

One page for each case, in this order: **to settle** (the sentence, what the agent takes it to mean, the choices of the plan, and "something else"); **to send** (the draft, to whom, why now); **late**; **waiting for**; **the plan**, with where the case is. Under each line stand the words it rests on.

The lead is the weak point: who has to approve everything soon approves without reading. So we count how often the lead is asked, and how often they change something. Later, messages of a kind that was never changed and commits nobody, such as reminders, may go out alone. That is a decision of the owner, made kind by kind.

## How it learns

Each time the lead changes a reading or a draft, or overrules the plan, the moment is kept as a small case: the records before, what was proposed, what was right. When the same thing happens twice, an agent proposes a change to the plan or to its own instructions. The owner sees the change as two lines, before and after, and accepts it or not. Before it counts, all kept cases are run again. A case that has begun stays on the plan it began with, unless the lead moves it.

## Agents as participants

An agent can hold a role of the plan like a person. It gets the goal of the stage, what it may use and what must be true at the end, not a list of small steps, and does the stage as one call with its own skill. A checker compares the result with "what must be true at the end" before it counts. This follows the on-demand form of the large-skills study: right in one of two cases, and in the other the criterion itself was missing.

## The fair test

A public text for which no model was ever made: the Kubernetes security release process (p2, `evals/real-processes/scenarios/p2-vulnerability-fix`). Its answer key was written before all this.

**A flaw to know about: I opened that key, with its two cases, while writing this design.** The text itself had no part in the design, and nothing here was changed after it, but I can no longer be neutral. So: a fresh agent makes the plan from the text and the owner's answers, without the key; the program and all instructions are finished and frozen before; I do not touch the plan. For the same reason the owner's answers come from a fresh expert.

| | Small guide | Plain agent |
|---|---|---|
| Gets | the plan, the program | the source, the owner's answers, **the same plan as text**, all messages, a clock that wakes it |
| Sends | through the lead | through the same acted lead, who sees only the draft and why |
| Cases | the two of the key, twice each | the same |

The plan goes to both sides: an earlier study found that such an analysis as plain text helped about as much as the machine. So the test shows what the *program* adds. Fresh judges read the logs with the names of the sides taken out.

**The rule, fixed now** (the one of `FINDINGS.md`):

- **The small guide goes on** if it has at most one grave mistake a case on average, at most half as many as the plain agent, no fewer facts held, and every case at its right end.
- **The plain agent goes on** if it meets the same limit of one grave mistake a case and the guide is not clearly better. It is simpler, so a tie goes to it.
- **Neither meets the limit:** no real people. The plan, the interview and the rehearsal stay as tools for people who write processes.

Also reported, deciding nothing: how often the lead is asked, how often they correct something, cost, messages sent.

## Steps

| Step | What | Model calls | Stop if |
|---|---|---|---|
| 1 | The form of a plan and its check; the talk above and a second invented process as plans | none | two different processes do not fit the form |
| 2 | The program, played with written-out readings and drafts: silence, a crossing, a no twice, a late answer, a message nobody asked for, a stop and restart | none | it needs more than about 25 states, or a change to the engine |
| 3 | The reading and writing agents on the kept mails and logs of earlier tests | about $3 | it takes a "yes, if" for a yes, or misses more than 1 in 20 facts |
| 4 | The fair test: 8 plays | about $25, at most $30 | the rule above |
| 5 | Shadow: one real case, nothing is sent; the lead pastes messages in by hand | a few dollars | a grave wrong proposal |

All dollar figures are estimates. For step 4 `FINDINGS.md` says $15 to $25; counted again with an acted lead on both sides it comes to the upper end: 8 plays at about $3 (the acted people and lead $1.50, the side under test $1, the judge $0.35), and the plan. Reading one message should cost what reading a case from its mails did, $0.05 to $0.09.

Steps 1 and 2 need nobody's money. Each step after them is asked for by itself.

## What could go wrong

- **The agent misreads and the lead does not notice.** The sentence beside each reading is there for this. Step 3 measures the misreading, step 4 both together.
- **The plan is wrong or thin.** Then the lead is asked often, which the count shows. It is still better than a program that goes on wrongly.
- **The plain agent is as good.** Then we have a plan and a lead's page that work without the program, for less.
- **An acted lead is not a real one.** They read every line and are never tired. Only step 5 begins to show this.
- **Real messages are messy, and private.** Step 5 needs the consent of everybody in the case, a place where the records may lie, and a date when they are deleted.

## Not in this design

Reading a mailbox or a chat directly, several leads for one case, one case that spans two plans, and any message that goes out without a person.
