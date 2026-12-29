# Formalize3: the compiler

The LLM writes **one model, once**, in one session that sees the whole source; code compiles, checks and tests the library from it. The design is [REDESIGN.md](../REDESIGN.md), accepted on [statewalker-root#1105](https://github.com/statewalker/statewalker-root/issues/1105); the measurements behind it are in [ANALYSIS.md](../ANALYSIS.md). This folder starts from alternative D's compiler with the prototypes' additions (`claude/fsm-eval-proto-a`, 232a33ee: the completeness check, the extended schema, the arms and loops of the path generator). Its tests are in `packages/fsm.process/test/formalize3/`. Terms:
- **model**: `model.json`, the intermediate model, valid against `model.schema.json`.
- **writer**: the one agent session that writes the model and fixes it against the checks.
- **expert**: a fresh-context agent answering the writer's questions from the source alone (`evals/harness/expert-prompt.md`).
- **layers**: the skill's deterministic checks: layer 1, routes; layer 2, rules (`check.sh --routes`, `--cases`).
- **generated paths**: test paths the compiler derives from covering routes. No agent writes a path.

## What is here

| file | what it is |
| --- | --- |
| `model.schema.json` | the intermediate model: roles (person, agent with tier and effort, outside system with its fake), processes with parameters, cells (data with a schema), phases, steps, ends, loops with bounds, and `src` (the source words) on every item |
| `compiler/compile.ts` | the CLI: `--check <model>` (schema and semantics), `<model> <work>` (compile), `--report <model> <work>` (RESULT.md) |
| `compiler/model.ts` | types, each step's events and targets (the graph), the semantic checks |
| `compiler/chart.ts` | `process.json` and `process.fsm.json`: composites from the phases (dissolved where they share no data, kept where their steps form a loop), transitions routed through them, CEL event tables per step kind, re-ask, rounds and loop counters, cells declared at the nearest common parent of their users, `creates`, required inputs from the data check |
| `compiler/routes.ts` | the data check (cells written on every route into a step), samples from schemas, the covering-route search (loop bounds, rounds, decisions evaluated on the values the route has fixed so far, and other values tried where the example's cannot stand), what the paths must see a child do |
| `compiler/artifacts.ts` | prompts from the briefs, stand-in rows from the output schemas, the generated paths (answers from the form schemas, decision examples carried back to the writer of each cell), fixtures (a generic fake CLI per outside system, with flags every fake shares, one-shot answers, and merges that move the fake repository; `setup.sh` for git repositories with commits and branches) |
| `$given` in `scripted/standins.gen.json` | what the replay gave each agent on each path (the variables and files it reads, the send-back reason): the stand-in fails the path when the run hands it anything else, so a value lost between two states is found |
| `compiler/weave.ts` | storylines side by side: writes facts, conditions, children alongside a phase, tellings and doors out as the plain steps, rules and processes the rest of the compiler knows, and finds what they leave open; a model without facts passes untouched |
| `compiler/explore.ts` | the paths of such a model: up to sixty runs of the library on the real engine in memory, in different orders, each going for an event no run has sent yet |
| `compiler/quick-files.ts` | the files of these runs in memory: as the store they extend, without its looks through all files |
| `compiler/children.ts` | a spawn's children played on the engine's tables, from their exact parameters: the cheapest way to the end, or through the event, the path needs; their answers by address (`root.1/Step/ask`), stand-in rows for one item (`when` its parameter), shared files |
| `compiler/simulate.ts` | each generated path replayed through the engine's own `compileTable`/`evaluateTable` with no run: a path whose hop would send another event is dropped as not realizable; the kept ones get exact `vars`, `forms`, `files`, `children` checks; a form message, write or spawn whose expression fails is a finding; the rules layer's hand cases come from the replayed agent hops |
| `compiler/completeness.ts` | the model's missing elements, one line each: `ASK` (a question to the owner) or `FIX` (the model claims something the chart cannot hold) |
| `compiler/findings.ts` | every check's output as one list, each finding addressed to the writer, the owner, the compiler or nobody; a round's questions |
| `compiler/acceptance.ts` | the goal and the acceptance criteria of each stage: what proves a criterion (a check, a judge, a person, code), and what is wrong with them |
| `compiler/review.ts` | the review: what each reader follows and is given, who acts on each finding, RESULT.md's part |
| `processes/ReviewPart/` | the review in one respect: Gather, Judge, Sort |
| `compiler/docs.ts` | `MAPPING.md` (stages, routes, Cast, Goals: in the skill's lint format) |
| `compiler/short.ts` | test copies of a library whose timers pass at once: the pure waits in one copy, the forms' deadlines too in another, which runs only the paths a deadline ends |
| `compiler/schema-check.ts` | a small JSON Schema validator |
| `writer/GUIDE.md` | what the writer is told of the model |
| `processes/Formalize3/` | the process: Read, Model, Compile, Ask, Answer, Check, Review, Weigh, Fix, Trial, Report; `prompts/` holds the writer's three (Model, Answer, Fix) and a line per code state |
| `formalize.mjs`, `formalize.ts` | the process's host and command: the writer is the `claude` CLI in one conversation (`agent.session`), the code states are functions over the compiler and `check.sh` |
| `examples/talk/` | a worked example (not a scenario): source and model, shown to the writer |
| `examples/trip/` | a worked example with storylines side by side: a class trip, with a teacher, several parents and a coach company |
| `check-model.sh` | what the writer runs after each change (`kit/check.mjs`): compile, `cli validate --strict`, layers 1 and 2 and the replay of the generated paths, without running one; prints the writer's findings, or `model: ok` |
| `check.sh` | compile, `cli validate --strict`, `cli scopes`, `cli sequence`, the skill's `check.sh` (validate, build, layers 1 and 2, the generated paths with stand-ins: the one smoke run), RESULT.md |

## How to run it

```sh
F=packages/fsm.process/docs/from-description-to-run/formalize3
node $F/formalize.mjs <source.md> <target> [--no-trial] [--no-review] [--no-interview] [--light]   # prints the owner's questions, if any, and stops
node $F/formalize.mjs <source.md> <target> --answers a.txt  # `<id>: <answer>` lines; empty: every default
```

The same command goes on with an interrupted run (its home is `<target>/.formalize`). It ends `formalized` when every check, and the real-agent trial, passed; else `unverified`, with what is open in RESULT.md. Findings go back to the writer twice at most (a failed trial once more), questions to the owner twice.

The steps alone:

```sh
F=packages/fsm.process/docs/from-description-to-run/formalize3
node $F/compiler/compile.ts --check model.json      # the model's problems, or "model: ok"
node $F/compiler/completeness.ts model.json         # the questions and findings of a model that compiles
$F/check-model.sh model.json <scratch>              # the writer's findings, no path run: seconds
$F/check.sh model.json <work>                       # compile into <work> and verify; RESULT.md
```

## Determinism

The compiler reads only the model (and the skill's fixed stand-in player, copied verbatim), iterates in model order, and stamps nothing: the same model gives byte-identical files. Check it with `node compiler/compile.ts model.json a; node compiler/compile.ts model.json b; diff -r a b`.

## Who gets a finding

`check.sh` ends with one list (`logs/findings.json`, `findings.ts`), each line `<who> [<rule>:<where>] <what>`:
- **writer**: the model is wrong. Only these go back to its session (`--writer`), at most two rounds. The writer itself runs `check-model.sh`, so most are repaired before it hands the model in; the driver runs everything else.
- **owner**: the source leaves it open. These become questions (`--questions`): ten a round at most, the writer's own and the generated ones in turn, the generated ones by the steps each touches. They never go to the writer.
- **compiler**: the library does not build, or the engine and the checks disagree. No model change repairs it.
- **note**: advice (`unproved`, `NEEDED`, `BRANCH`, `AMBIGUOUS`, dissolved phases). RESULT.md keeps it.

A finding the writer judges wrong is a departure with `finding: "<id>"`: it is not sent again, and stays in the list as contested. `check: ok` means nothing is left for the writer or the compiler.

## How the model is written

1. **Interview** (`--no-interview` leaves it out): the writer reads the source and asks its owner, once, up to twelve questions that change where a run goes or how it ends, each with a recommended answer. The answers hold as the source does.
2. **Storylines and scenes:** `plots.json` holds the life of each aspect on its own, then the scenes that move several at once, each with a contract. `kit/plots.mjs` plays every order of the scenes, or of the storylines where they live side by side.
3. **The inside of each scene**, one after another, in `model.json`. `kit/held.mjs` holds the model to its scenes.

## Storylines side by side

For a process whose parts live at the same time and concern each other while they run. A model says so with `facts`; one without them compiles as before, file by file. When to use it, and the rules for it, are in `writer/GUIDE.md`; `examples/trip/` shows it.

| in the model | what it becomes |
| --- | --- |
| `facts` | a file of the run, `facts/<name>.json`: the value (one entry, or one by key) or the numbered entries |
| `share` | a step that starts the generated process `Share`, which writes the fact; with `firstWins` it finds out who was first |
| `conditions`, `reacts` | one question, compiled into the event table of every state that waits where it matters. No `subscribe`, no central log: a state that comes later sees the same fact and catches up |
| `alongside` | the phase's handler starts the children, once, when it begins; for the entries of a list, children sleep until theirs appears |
| `tells`, `tell` | a line in the list of notices; one generated `Desk…` per role starts three forms (`Desk…Form`), of which one shows it to them; what they answer reaches the one who started the run, whose own words go to the role (and person) they name; it says which doors that role has, since words on a notice decide nothing. A notice stays open until it is read. Later news goes to a form with nothing unread, so a late answer to an old notice still arrives; with three unread, the one that waited longest closes and comes back together with the news. News within ten seconds shares a form |
| `doors` | a generated process `Door…` with a form that is never asked (`declinable: false`) and stays open |
| `many`, `who` | the form says for whom it is; each of them has a desk of their own |
| `duties` | the table of duties in `MAPPING.md`; one without a step is a finding |

Findings of its own: `FACT` (nobody writes it, nobody reads it), `HEAR` (a state that waits has no event for what concerns its process), `TOLD` (somebody is neither told nor named as not told), `LIMIT` (a form to somebody else without a deadline or a reason; an answer that leads straight back to its own question; a plain no that is no answer), `DUTY` (somebody or something of the source without a step), `STUCK`, `RUN` and `BUILD` (what the runs on the engine found), `COVER` (an event no run sent).

A form's `deadline: { after }` runs from the first asking. The engine enters the state anew when it asks again, and a timer of the state would start anew with it, so a step before the form works out the moment once (`Before…`), and the form's timer waits for that. This holds for every model, with storylines or without. An answer that leads straight back to its own form is the same question, whatever it kept. Who comes from another step comes to a new round, with a new limit: the compiler cannot tell a new draft from a detour of the same question, such as a decision that counts the askings. A form whose every answer is taken and that never leads to itself needs none of this, and compiles as before.

The paths of such a library are walks of the engine. An end no walk reached without time passing gets a path on which it passes, tested in a copy where just the timers it needs pass at once. `RESULT.md` names these paths, and every end that no path shows.

Limits: 16 children alongside one phase and 16 desks and doors in one run, which is the engine's own limit for one state. An entry of a list wakes a child that was started before, so `atMost` bounds how many there can be. The address of a person of a role is a line in the form, as the engine knows roles only.

## Goals and acceptance criteria

The process, each phase, each form and each agent step has a `goal` (what it is for) and `acceptance`: facts that must hold, each with the step that proves it (`by`). For the steps code does, the outcome is the criterion. All of it stands in the compiled chart (`goal`, `acceptance`), in the agents' prompts ("When it is done") and in MAPPING.md. A finding for the writer: a stage without them, an agent's word for its own work, a proof that is not there, a route to a successful end that passes the proving step of a process's criterion by. RESULT.md lists the criteria nothing proves (`by: "none"`).

## The review

A library that passes its checks is read by three readers who did not write it, each in a `ReviewPart` run of its own with a new conversation, all at the same time. Each gets the source, the owner's answers and every process as generated, in its prompt, and nothing the writer says of them. Each follows one kind of thread through all the processes, from where it starts to its end:

- **words**: what people say: requests, answers, reasons, refusals, through to whoever must act on them;
- **bounds**: what is promised or bounded: limits, deadlines, orders and exceptions, on silence and after a stop too;
- **results**: what the work finds or makes, through to whoever must be shown it and the record that must name it.

Most grave faults lie between two states or processes, each right by itself. On three first drafts with 51 real faults, 12 of them grave, these readers found 32 and 11, with 14 false alarms; readers of one process each against its contract found 24 and 6, with 34 (one run each, judged by one strong reader). A library too large for one reader would need the latter again.

- **critical** and **high** findings, and any with a **simple** fix, go to the writer at once, in one round with whatever the checks left; the rest is listed in RESULT.md, each worth an issue. A finding that quotes words the source does not have is dropped.
- At most two reviews (`maxReviews`); in the second only the readers who sent something back read again, with what they sent, what the writer contests and what changed.
- `--light`: the writer hands in a draft that compiles after two full checks, and fixes what the checks and the review found together.

## Failures and refusals

- The engine sends `failed`, `checkFailed` and `childFailed` itself, so they keep their names. Where the model leads one to an end, or out of a phase that sends the same event elsewhere, the compiler puts a decision between (`EndNotCompleted`, `DraftFailed`) that sends the end's event, or one of its own.
- An outcome's `counterExample` is an answer its `check` must refuse; a generated path plays it as the answer the run sends back. A check that accepts it is an `EXAMPLE` finding. A first outcome's check over a list or a count must have one.
- **A child whose agent cannot work** ends on an end of its own (`couldNotWork`) where its parent has a way for a child that ends short (`missing`), so its siblings finish: the engine's `childFailed` would stop them.
- **An agent sent back with a reason must change its document.** The rule keeps the text last handed on in a variable the compiler adds (`sent<Step>`) and refuses the same text again. Data (JSON, a table) may come out the same.
- **Two facts of one agent that lead to one end** keep their names: a decision between sends the end's event. Answers and branches are sent under the end's name, and MAPPING.md and the paths' names say which it was.

## Waits and cancels

- A form's **deadline** may `set` cells, as its answers do; one that leaves unset a cell every answer sets is a finding.
- **Where an agent stops** (`checkFailed`, `failed`, `timedOut`; a spawn's `childFailed`), `failures` says which cells hold what, and what the next step is told. The engine keeps the values of an answer it refused, so the compiler puts back the last accepted ones (kept beside the cell in `accepted<Cell>`), or empty ones where none was accepted, before the next step reads them (`keepAccepted`).
- **Sent back**, an agent must change the document it wrote, or the list where it wrote none and a person asked. What it must change is the text as it now stands, another step's edit included (`keepSent`).
- A form that opens again after its question was answered shows that question, where its own message does not.
- A form asked again after its deadline passed is answered on a path by its visit (`root/Chair/2/chair`): by its name alone, the answer would be given before the deadline.

- A **`wait` step** is a leaf with a timer and no form. The rule declaring its event is `false`: only the clock sends it.
- A process's **`cancel`** puts a small form (`withdraw<Step>`, one optional reason) on every step that waits: other people's forms, children, waits. The canceller's own form takes it as the decline. Leaving a step stops its children.
- The engine asks a form again only when none of the leaf's forms is open, so beside an open withdraw form the table sends `reask` itself, with the reason.
- A cancel does **not** interrupt an agent at work: it takes effect at the next step that waits (a note in `logs/compile.json` names the steps). Declining the withdraw form means going on, and closes the offer until the next step.
- **Long timers are tested** in the copies `short.ts` makes: only the clock differs from the library. Its timers are compared with the model's (`timerFaults`), since no path on a copy would tell 3 days from 30.

## What the checks decide

- **Hard:** the model's schema and semantics (`compile.ts --check`: a target that does not exist, a cell nobody declares, a form nobody can decline, an event leaving a phase for two places): nothing is compiled until they pass. `cli validate --strict`, files that do not parse.
- **Advisory:** the data check (`DATA`: a read some route reaches unwritten), dissolved phases (`PHASE`), the replay's findings (`MESSAGE`, `WRITE`, `SPAWN`, `EXAMPLE`: a stand-in failing its own check), a failing `fixtures/setup.sh` (`FIXTURE`), the layers' and the generated paths' findings. A layer finding does not stop the paths: they run all the same, so both are seen.
- **Coverage** (`COVER`, for the writer): an end no path reaches, and every answer, outcome and branch of the root and its children that no path sends. The cause is an example that leads nowhere else (a list with one item, so the next item is never taken) or a branch that cannot happen.
- **Paths beyond coverage:** an optional field left out where a `set` reads it, each value of a condition inside a condition, a decision a path strays at (followed, or come to again on a later round), a child's deadline, and the ways of the children's own children.
- **Stand-ins** print what a child was given (its text and list parameters, no folder of this machine), so a path sees when the parent hands on something else. Their rows are kept apart by instance (`root.2`).
- **Speculative paths:** a path whose children fail (`childFailed`) or are withdrawn at work is kept only when it passes, since the replay cannot tell how far they were; the dropped ones and their failure lines are in `logs/speculative.txt` and RESULT.md.
- The writer never edits the library: the driver recompiles it from the final model.
