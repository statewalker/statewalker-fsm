# Formalize: a process that turns a written process into an FSM process library

The skill `fsm-process-from-description` is one long document an agent reads up front and then applies as a whole. **Formalize** is the same work as a process run by `@statewalker/fsm.process`. It is split into stages, each with a short prompt of its own, and a code check after each stage sends the work back with a reason. Independent stages run in parallel. Gaps in the source become explicit questions, which an owner answers.

## States are facts

A state is what is true of the entity the process is about while the process is in it, constant until the state changes. It is one of two things, or both:
- a **label**: the entity's stage in its lifecycle (`active`, `outdated`, `adult`), which the transition sets and nothing else needs to observe;
- **characteristics** an observer can check on the entity: an engine is on while it turns; a document is approved while its first page carries a signature.

An **event** is an observable fact of its own, and need not be a characteristic of either state. It may be:
- a measured time: 30 days since publication turn an `active` document `outdated`;
- a measure crossing a threshold: a teenager becomes an `adult` at 20 years of age;
- an act or a signal: a person's answer, a reply from an outside system, a check's verdict on a file.

The event's fact is what triggers the change; the new state's label or characteristics are what the change leaves.

So every state in the model holds:
- `holds`: its `label`, and the `facts` observable on the entity while in it (none for a pure label);
- `outcome`: what the state's work leaves true when it ends.

A resting state of a lifecycle (Active, Outdated) has `holds` and no work. A working step of a workflow (Draft the report) has an `outcome` that becomes the next state's `holds`. Two states in sequence differ in their label or their facts: if nothing changes, they are one state.

A process is one of two kinds, or both nested:
- a **lifecycle**: the states of one entity (a request: submitted, under review, approved, ordered);
- a **workflow**: a sequence of stages that produce or change entities (gather, draft, review, publish).

A workflow's stage may drive an entity's lifecycle, and a lifecycle's state may contain a workflow.

This file is the source for building Formalize itself: it is converted with the skill like any other source (`processes/`, `paths/`, `MAPPING.md` beside it).

## Inputs and result

Start parameters, all host paths except `answerer`:
- `source`: the written process (a procedure, a runbook, or an agent skill's `SKILL.md`).
- `target`: the folder the result is exported to (created if missing).
- `fsmCli`: the engine's CLI script (`packages/fsm.process/scripts/cli.mjs`).
- `checkScript`: the skill's `scripts/check.sh`.
- `ownerNotes` (optional): a file of what the process's owner knows beyond the source.
- `answerer`: `agent` (the default: an agent answers the questions as the owner would) or `person` (a form asks a person).
- `style` (fz6, for the experiment comparing the two): `tables` (the default: CEL events tables, code only for the residue) or `code` (no tables: a trigger for every leaf and a handler for its spawns, writes and computations, as fz3 wrote them; the stand-ins stay data). Every other stage is the same in both, so a run of each on one scenario compares the styles alone; `code-size.json` and `RESULT.md` name the style.

The result is a **work folder** exported to `target`, in the skill's layout:
- `MAPPING.md`: one row per stage of the source, the Cast and the Goals;
- `processes/<Name>/`: chart, triggers, handlers, prompts, scripted stand-ins;
- `paths/`, `fixtures/`;
- `RESULT.md`: the paths run and their ends, the assumptions made, the questions asked and their answers, and what is untested.

The run's own files hold the model the stages build: `source.md`, `model/*.json` and `out/` (the work folder before export).

## Phases and context (the hierarchy rule)

A process is a hierarchy of states, and what a state needs from the work before it travels through that hierarchy: its leaves write what their composite declares as `outputs`, and every agent call is shown its ancestors' descriptions, outcomes and declared inputs ("Where this state sits", the engine's). This holds for Formalize and for the libraries it writes.

- **Formalize** groups its stages in six phases, each a composite with a description, an outcome and the outputs its leaves hand up: **Read** (Intake, Inventory: `source.md`, `model/inventory.json`), **Model** (Analyse, Gaps and the questions loop: `model/model.json`, `model/questions.json`, `model/answers.json`), **Draw** (Events, Chart, ChartTexts: `model/events.json`, the charts, `out/logs/residue.json`, `processes`), **Make** (Build: the paths and the code), **Prove** (Check, Verify: the summary, `verified`), **Finish** (Measure, Report, Outcome: the measures, `MAPPING.md`, `RESULT.md`, `exportedTo`). The root declares the run's settings (`fsmCli`, `skillDir`, `checkScript`, `style`) as its inputs, so every agent call sees them; a phase declares the model files its agents read. Send-backs leave a phase and enter another (Verify's `toChart` enters Draw at Chart).
- **A spawned child** is told nothing by hand: its agents see the spawning state (Analyse, Build) and the root, and its process description says its part of that state's outcome. Its parameters are its round and, on a redo, `previous` (`{ result, reason }`).
- **The libraries Formalize writes** follow the same rule (Chart's prompt, the skill's `reference/tables.md`): a composite only for a real phase or region with one purpose, with a description, an outcome and outputs its leaves write; data later agent calls need in an ancestor's inputs or outputs. **ChartTexts** refuses a composite (the root too) with no description or outcome, and an agent prompt reading (`read_data`, `vars.<name>`) an instance variable that neither the state nor an ancestor declares as input.
- **Model tiers and effort** (fz7, the user's rule): every agent state, in Formalize and in the libraries it writes, says which kind of model runs it (`agent.tier`: `edge`, `small`, `normal`, `big`) and with which effort (`agent.effort`: `low`, `medium`, `high`), its own or inherited from a composite or the root, never a vendor's `agent.model` (Formalize's own choices: "Models by stage"). **ChartTexts** refuses an agent state of a written library with no tier or effort (inherited ones count) and any `agent.model`; **Measure** counts each process's agent states by tier and by effort in `out/logs/code-size.json` (`byTier`, `byEffort`).

## Stages

Every agent stage is followed by its **check**, a code trigger over the stage's JSON. A failed check sends the work back to the stage with the reason, as `facts.reason`. After the third failure the run ends `checkFailed` and names the stage and its reason.

1. **Intake.** Copy the source into `source.md` and number its lines. Done when `source.md` holds the source's text unchanged.

2. **Inventory.** Find every element the source names, each with the exact text it comes from. `model/inventory.json`:
   - `items`: `{ id, kind, text, quote }`. `kind` is one of `entity`, `step`, `decision`, `wait`, `loop`, `end`, `actor`, `artifact`, `system`, `rule`, `context`; `quote` is the source's exact words. An `entity` is a thing whose state the source tracks (a request, a document, an issue), with the characteristics the source observes on it (`facts: [...]`).
   - `processes`: `{ name, kind: lifecycle|workflow, entity?, from: [item ids] }`: each entity with states of its own is a lifecycle, and each sequence of stages producing or changing entities is a workflow.
   - `lines`: for each non-blank line of `source.md`, `{ line, items: [ids] }` or `{ line, ignored: "<reason>" }`.

   **Check:**
   - every quote occurs in `source.md`, whitespace normalised;
   - every non-blank line is covered or ignored with a reason;
   - every item is covered by some line;
   - every process names its items, and every lifecycle names an `entity` item.

3. **Analyse**, four children in parallel, each with its own small FSM (agent, check, revise). Each reads `source.md`, `model/inventory.json` and `model/answers.json` (empty before the first round). Each writes one file, holding the field `questions` (`{ id, about, question, options? }`) for what the source leaves open.
   - **Cast** → `model/cast.json`. `roles` are `{ name, kind: person|agent|service, from: [item ids], starts?, outOfRun?, assumed? }`. A role is one job, never a person's name. Alternatives for one act share a role (`a / b`). The role that starts the run is marked. A role an end hands to is `outOfRun`.

     Check: every `actor` item belongs to some role, and exactly one role `starts`.
   - **Data** → `model/data.json`. `parameters` (`{ name, type, from }`), `variables` and `files` (`{ name | path, producedBy, usedBy }`, by step item id).

     Check: everything used is produced or is a parameter, and everything produced is used or is a result of the run.
   - **Outside** → `model/outside.json`. `systems` are `{ name, from, actions: [{ name, writes }], capabilities, fake }`: what the run reads or changes outside itself, what each can do (learned before the first write), and how a test fakes it.

     Check: every `system` item has an entry, and every writing action names its step.
   - **States** → `model/states.json`. `states` are `{ id, process, from: [item ids], kind: person|agent|code|decision|wait|rest|perItem|parallel, role, description, holds, outcome }`. `holds` is `{ label, facts: [...] }`: the entity's stage and its observable characteristics while in the state (`rest`: a lifecycle state the entity stays in until an event); `outcome` is what the state's work leaves true (empty for `rest`). `ends` are `{ name, from, requires }`, and `loops` are `{ from, back, bound, item }`. An outcome is a fact a trigger can check in a file or variable, true on every route in, and says only what the source says: a condition of the analyst's own reading ("the edit must differ from what was sent back") is a question (`states:condition:<State>`), never a rule. An end is named for its result, and results the caller acts on differently are different ends.

     Check: every `step`, `decision` and `wait` item has a state; every `end` item has an end; every `loop` item has a loop, with a whole-number bound unless a person can leave it (`bound: null`) or an answer says it has no limit; every non-code state has a role; every state has `holds` with a label, and no two states in sequence have the same `holds`.

   The join waits for all four. A child that fails ends the run `childFailed`.

   After a round of questions, only the analyses the answers touch run again: a child's own question by its id's prefix (`cast:`, `data:`, `outside:`, `states:`), a gap (`gap:<type>:<item>`) by the item it names (a state, a role, a parameter, variable or file, a system, an inventory item by its kind), else by its type. States runs again whenever another does, since it reads their parts; the other kinds keep their results. A redo of States (step 4) runs States alone.

4. **Gaps** (code). Merge the four files into `model/model.json` and detect what is missing. Each gap becomes a question, added to those the children asked:
   - a state with no role, or a role with no state that no step names (a role a `step`, `decision` or `wait` item names but no state has is the States child's omission: States runs again with that reason, a round of its own within the rounds of step 5; the question's default keeps the role, never drops it);
   - a decision with fewer than two ways out, or with no condition it reads;
   - a loop no person can leave with no bound;
   - an end the source names that no state reaches, or a state with no way to an end;
   - a file or variable used and never produced;
   - an outside write with no state;
   - a person's step with no answer for a decline;
   - a decline whose end contradicts the route so far: a person's decline after earlier approvals ending on the end of an earlier refusal (the order step declined after every approval would end `rejected`) is asked, that end or one of its own;
   - two sentences deciding one case differently (`rule` items the States child marked `conflicts`).

   Questions already answered in `model/answers.json` are dropped. A question two stages ask is asked once, except a conflict (`gap:conflict:*`), which is never merged with another stage's question. **Done** when `model/questions.json` lists the open questions, each with the item it concerns.

5. **Clarify**, while questions are open and fewer than three analysis rounds have run; questions still open after the last analysis round are asked in one more round (`askLast`), whose answers go straight into the model with no analysis after them, never assumed unasked:
   - `answerer` `agent`: an **Owner** agent answers each question from the source and `ownerNotes`. Where neither settles it, it answers `assume: <the choice it recommends>`, with the reason.
   - `answerer` `person`: a form addressed to the owner shows the questions; the owner answers or declines each.

   Answers are appended to `model/answers.json`, and the run goes back to **Analyse** with them. With no question open the run goes on; after the last analysis round, the open questions are asked once more and answered into the model. Answers marked `assume` are listed in `RESULT.md`.

6. **Events.** For each state, its events as **observable facts**: `{ state, event, fact, observedOn, measure?, sender, to, when, set?, answer? }` (`answer`: the id of the expert's answer that decided the event; a path must take it). Its handler first seeds a `declined` row for each person's state that has none, where the model gives the decline's `to` (`seeded: true`, kept or reworded by the agent). In style `code` a form whose answer is tested gets its own invalid-answer event, back to the same state, in `model/events.json`, `when` and `set` the event's rule drafted in CEL (a form's answer, an agent's claim and its evidence, a decision's value), so Chart assembles the tables. The fact is what triggers the change, checked where it is observed, never on how the work went:
   - `observedOn`: `entity` (a signature now on page one), `clock` (30 days since publication), `measure` (an age of 20 or more), `actor` (a person's answer) or `system` (an outside reply);
   - `measure`: for a clock or a measure, what is measured, from when, and the threshold (`{ of: "time since publication", threshold: "30 days" }`). The sender is a Cast role or `(check)`, `(decision)`, `(handler)`, `(join)` or `(clock)`. A person's step has its answer, its decline and any send-back. An agent's step has its success, its `revise` (the output failed its check) and `failed`. The engine's own failures, `failed`, `childFailed` and `timedOut`, carry no domain wording.

   **Check:**
   - no fact joins two facts with " or ", or with " and " before a second verb;
   - a non-person sender's fact never starts with a role;
   - every state has a way out, and every event's `to` is another state or an end;
   - a `clock` or `measure` event names what it measures and its threshold, and its sender is `(clock)` or `(check)`;
   - every end is reached by some event;
   - every event but the engine's, the send-backs and the clock's has a `when`, and a `set` maps names to CEL strings;
   - every person's state has a decline (an event named for it, or a `when` testing a form's `declined` status).

7. **Chart.** Write `out/processes/<Name>/process.fsm.json` and `process.json` from the model: one process per composite (a per-item step, a reused group), transitions in the source's order, loops with their bounds, every end. Every leaf gets its events as a **table** (the engine's declarative events: rules in CEL with `when`, `message`, `set`, `reason`, assembled from Events' drafts), an agent leaf an `event` output, typed outputs and `rounds` for its send-backs; lookup tables and conditions several rules share go in the root's `constants` or a `set` variable. A form showing the run's data words it with `${}` in its message and fields and pre-fills with `defaults`; a re-asked form shows the last comment from a variable its send-back rule sets. A fan-out is `spawn` (`forEach`, `key`, `process`, `parameters`, `skipIf`, `into`) with its join in the rules; a composed file is `write`; a child hands its result back with `write` (`shared: true`), the parent reading `shared["<path>"]`. A `set` is only for what a rule, form text, write, spawn, prompt input or outcome reads. A `shared[...]` or `files[...]` read by a computed path is only in `spawn` and `write`, never in a rule (the engine cannot watch it: validate E1, and ChartTexts refuses it); a file made only of data is composed with `write`, never by a copy-only agent. An event ending the run on an end the source names carries that name (one source end stays one end). A form needs no catch-all rule (the engine asks it again when no rule holds): each rule testing a field's value has a `message`, shown on the re-ask. No rule compares a form's answer with the variable its `defaults` pre-fill the field from (`forms.<id>.value.<f> != vars.<x>`): resubmitting what was shown is a valid answer unless the source says otherwise (ChartTexts refuses it). An agent rule's `message` names each of its conditions; an output another state on some route also writes is `"required": false`, its value checked in the rule (the engine fails a first visit that leaves a required output unchanged). Chart is given the engine facts it needs in its prompt and reads no engine source, `check.sh` or `trace.mjs`; it writes the JSON directly, no generator script. Chart reads only `tables.md` and one table example (`Newsletter` with `NewsSection` when the model has children, else `Proposal`), the skill's trigger examples only for a residue leaf, and does not run the charts. Every agent state gets a tier and an effort, mostly inherited from the root or a composite (small/low for mechanical work, normal/medium for writing and judging, big/high for design and code), never `agent.model`. Chart also writes every agent state's prompt (a skill's file read from the repository when the Skill tool does not know it). A leaf a table cannot express is the **residue**, listed in `out/logs/residue.json` with its reason and kind: `rule` (a domain rule across collections no CEL expression states), `built` (a structure built step by step), `standin` (a stand-in simulating a whole outside world), and `code` only for what `${}`, `defaults`, `spawn` and `write` cannot do (a hash, date arithmetic, an outside call), its reason naming it. Run `fsmCli validate out/processes` and keep its output in `out/logs/validate.txt`.

   **Check:** the output reports only the residue's missing triggers (P1); an E1 (an expression that does not type-check) is sent back. Then every leaf has a table or a residue entry, every agent table has an `event` output, schemas on its other outputs, `rounds` and its prompt; a residue entry whose reason is a form showing run data, or a `code` entry naming nothing beyond the table features, is refused; and every `set` target is read somewhere; no rule reads a computed `shared`/`files` path; a form rule testing a field's value has a `message`; no agent state requires an output another state of the chart also writes. In style `code`: no leaf has a table, `spawn` or `write`, every leaf is in the residue, every agent state has its prompt. Then the charts' texts pass the event lint of the skill's `scripts/mapping.mjs`, ported to code (a code step collects the texts, since a trigger cannot read a file at a computed path): one fact per event, an event sent by a check, decision, handler, join or clock never worded as a role's act, an engine failure with no domain wording; and no event or outcome text names a parameter's default value ("above 1000 euros" while `financeThreshold` defaults to 1000): texts name the parameter. Every composite has a description and an outcome, and an agent prompt reads only variables the state or an ancestor declares as inputs. A failing text goes back to Chart on the same counter.

8. **Build**: Paths, and Code beside it when the residue has no `standin` entry (no fixtures needed); with a `standin` entry Code after Paths, from its fixtures; with no residue no Code at all. In style `code` (every leaf a trigger) Code runs first and **BuildPaths** then starts Paths with Code's files among its inputs, so its own checks run on the real triggers and handlers; it never writes code:
   - **Paths**: `out/paths/*.json` and `out/fixtures/`, giving every end a path; every loop a path that loops twice, one reaching its bound (when it has one) and one leaving normally after a round; every loop through a person a repeat path (the same question twice, the work back unchanged, the reviewer's next form checked: an edit form pre-filled from `vars` is resubmitted with exactly those values, never re-asked, one answer per pinned visit, checked in code); every person's decline on some path; for a library with agent states, `real-*` paths (one straight, one through an agent loop) whose answers allow an extra round. It also writes the **stand-ins as data**: `out/processes/<Name>/scripted/standins.json`, rows per agent state (`when` on inputs, the reason or a file, `attempt`, `files`, `outputs` with `event`, `ask`, `fail`). Stub skills an agent uses go in the fixture folder its prompt reads them from (`<repository>/.claude/skills/<name>/SKILL.md`): the agent runs in a copy of the run's files, where the Skill tool loads no fixture's skills. The engine's `rounds` paths and their stand-in rows are written by the Paths stage's code from the chart and a path through each state, not by the agent, which runs only the paths it wrote or changed: one `bound-<state>` per process, and `sendback-<state>` (its `visits` pinned) once per distinct shape of agent state (its rounds, claim, evidence kinds and messages). So are the declines: one `decline-<state>` per distinct end the root's `declined` rules lead to (straight or through a funnel leaf), answering the forms before it as the first path through it does and covering every decline ending there. A form whose rule tests a field's value needs a re-ask path (`<State>:reask`, `visits` 2), checked in code. Every state/event pair an expert's answer decided (an event's `answer`; the decline named by `states:decline-after:`, `gap:decline-after-approval:` or `gap:no-decline:`) is on some path's route, checked in code; a decline so decided gets its own generated path even when its end is shared. Agents keep scratch files in `./.scratch/` of their own folder, never in `/tmp`. In a later round after a chart change, the Paths child is told which states changed and reruns only the paths through them; when the change touches no route, ask, rule, spawn, write or rounds (`chartSignature`), Build keeps the paths and runs no Paths child. A chart fault the formalizer proved is returned as `chartFault` (`paths`, `reason`, `fix`) and goes to Chart before Verify (`Build` `chartFault`, at most twice). WritePaths runs on the `normal` tier and is given `model/brief.md` (the model's ends, loops and person states, and every chart's states, rules, asks and outputs, written by Prepare) and what the check does, so it reads no engine source, `check.sh`, `trace.mjs` or player. A state whose result picks a branch has no catch-all row. Done when each end, loop and decline has a path, each agent state its rows, and a library with agent states a `real-*` path.
   - Then Formalize copies the paths' files into `out/` (removing what the previous round wrote and this one no longer names) and writes the **fixed player**, the skill's `scripts/standins.ts` verbatim as `lib/standins.ts`, with `scripted/index.ts` naming each agent state (`export const Draft = play("Draft")`).
   - **Code**, only when the residue is not empty and the round redoes the code (beside Paths unless the residue has a stand-in): triggers, handlers and coded stand-ins for the residue alone, from the files given (never the engine's sources); stand-ins' data names only what `out/fixtures/` holds. In style `code` a form's trigger never returns `undefined` for an answered form: an invalid answer returns the leaf's self-loop (re-ask) event with its reason, checked in code; a handler never rebuilds a form text the chart's `${}` gives. Done when `fsmCli validate` prints `valid:` with no warnings (its output in `out/logs/validate.txt`). A send-back about the list of files written changes only that list. With no residue, no code is generated at all.

9. **Check, then Verify.** `Check` (`small` tier, `low` effort, one foreground Bash call) runs `checkScript out` once per round (`CHECK_LIMIT=60`, `CHECK_JOBS` paths at a time, default the CPUs less one, the CLI bundled once; a path waiting on a form whose scripted answers were all played, or on an answered form no rule took, stops at once) and keeps its summary in `out/logs/check/summary.txt`; after a chart-only fix it runs the paths the verdict named first, and the full set only once they pass. `Verify` never runs the check: it reads only the summary and the failing paths' traces. A failing path goes back to the stage at fault: a wrong route or end to **Chart**, a code error to **Build**'s Code child, a wrong check to its Paths child. When every path passed and only lint lines remain (texts), the work goes back to Chart to reword them in place, and the code and the paths are kept: the run comes back to Verify without Build. At most three rounds.

   **Check:** every path prints PASS, with no `AMBIGUOUS` line and no lint line. After the third round the run goes on to Report and ends `unverified`.

10. **Measure** (code). `out/logs/code-size.json`: per process the TypeScript lines in `triggers/`, `handlers/`, `scripted/` and the player, the table leaves and rules, the stand-in rows, and the uses of `${}`, `spawn` and `write`. `out/logs/coverage.json`: the `state:event` pairs each path took (from `logs/check/<path>.trace.json`, which Verify declares as its outputs), those no path took, the agent states and the `real-*` paths. A passing path with no trace fails the run (`untraced`).

11. **Report.** Write `out/MAPPING.md` (stage rows with the source's quotes, `Cast`, `Goals`) and `out/RESULT.md` from the model, the events, the answers (each with its question's text), the charts' keys and texts collected for Chart's check, and the check's summary, never the code; a coverage and a code section from step 10's files, a real-agent run suggested only when the library has agent states and a `real-*` path, the work folder's files named without `out/`; lint `MAPPING.md` and put the lint's line in the summary in place of the check's `MAPPING.md` lines (written before `MAPPING.md` existed); then copy `out/` to `target`.

    **Check:** both files exist, every end and loop of the model is named in `MAPPING.md`, the lint printed `MAPPING.md: ok`, and the summary holds it, none of its earlier `MAPPING.md` lines.

## Ends

- `formalized`: every path passed and the result is exported.
- `unverified`: Verify's rounds ran out; the result is exported, and `RESULT.md` names the failing paths.
- `checkFailed`: a stage's check failed three times; the run names the stage and its last reason.
- `childFailed`, `failed`, `timedOut`: the engine's own failures.

## Prompts

Each agent stage's prompt holds only the rules that stage needs, taken from the skill's `SKILL.md` and `reference/*.md`, and the JSON shape it writes. No prompt holds the whole skill. The rules each stage takes:

| stage | rules |
|---|---|
| Cast | SKILL step 1's Cast; people.md roles |
| States | SKILL step 2; chart.md outcomes and ends; agents.md's agent-skill paragraph |
| Events | chart.md events, "an event is one fact"; people.md declines; agents.md bounded checks |
| Chart | tables.md (events tables, `${}`, `spawn`, `write`, the residue); one table example (Newsletter with NewsSection, else Proposal); the trigger examples only for the residue |
| Code | code.md (the residue only); outside.md fakes |
| Paths | testing.md; each branch file's Paths section; the player's rows |

Agent stages declare `Read`, `Write` and `read_data`, and `Bash` where they run `fsmCli` or `checkScript`.

## Models by stage

Each agent stage asks for a kind of model and an effort (`agent.tier`, `agent.effort`; `docs/authoring.md`, "Model tiers and effort"), never a vendor's model: the cheapest that does its work well. They are inherited along the state path, so the root sets the common pair and few states override it: the root `normal`/`medium`, `Read` effort `low`, `Intake` tier `small`, `Owner` tier `big`, `Chart` effort `high`, `Check` `small`/`low`; each child process sets its own on its root. The claude preset maps `small` to Haiku, `normal` to Sonnet and `big` to Opus, so the models are today's. Cost per stage is measured in each run's `logs/metrics.json`, by model; the agent call's record keeps the tier and effort.

| stage | tier | effort | could later be | reason |
|---|---|---|---|---|
| Intake | `small` | `low` (Read) | `edge` | it copies two files with `cp` and compares them: no judgment |
| Inventory | `normal` (root) | `low` (Read) | `small` | listing against the source, checked in code and sent back with a reason; PERFORMANCE.md §4: a smaller model helps only listing stages |
| Cast, Data, Outside | `normal` (child root) | `medium` | `small` | listing and classifying, each checked in code; 5–30 s a call, nearly all generation (PERFORMANCE.md §2) |
| Events | `normal` (root) | `medium` | `small`? | one fact per event and its rule drafted in CEL, checked by its trigger and by ChartTexts' lint; fz5 trial: 24 s on Sonnet, every event a `when` (LOG.md, fz5). Untried on a small model: its CEL feeds every chart rule |
| Chart | `normal` (root) | `high` | – | design: fz6 hand trial on s1 and s5, Sonnet's charts validate, pass the lint and every path as Opus's do, at half the cost (LOG.md, fz6); `--effort low` was not faster, more turns for the same output (PERFORMANCE.md §3, E) |
| Paths (WritePaths) | `normal` (child root) | `medium` | – | fz6: fewer paths to write (declines, rounds and re-asks are generated or checked in code) and the facts in the prompt; still the longest call (PERFORMANCE.md §2: 64k output tokens on s3) |
| Check | `small` | `low` | `edge` | one shell command; no judgment (the engine has no command job on the CLI host, so an agent runs it) |
| Verify | `normal` (root) | `medium` | – | it names the stage at fault from the summary and the traces (judgment against rules); the routing is code |
| Report | `normal` (root) | `medium` | `small` | it writes tables from JSON, linted by the skill's script until clean |
| Owner | `big` | `medium` | `normal` | it answers for the owner from the source; real runs use the expert (a person's answer), so it runs only with the agent answerer |
| States | `big` (child root) | `high` | `normal`? | design: the states, their facts, ends and loops; the slowest Analyse child, on the critical path (PERFORMANCE.md §2); untried on Sonnet, as Chart was before fz6 |
| Code | `big` (child root) | `high` | `normal` | code for the residue alone, often empty in tables style (fz4 trial: one handler, 32 lines, 21 s) |

The scripted stand-ins ignore the model, so the paths do not depend on it.

## How it is tested

- **Scripted paths** run Formalize on a short sample source with stand-ins, through every end, the question loop twice, a check's bound, and Verify sending back to Build.
- **The real comparison** runs Formalize with the real agent on scenarios s1 and s3, through the engine CLI (`start`, `inspect`, `answer` with `--agent claude`), with `answerer: person` and no `ownerNotes`.
  - The Clarify form is answered by an **expert**: a separate agent with a fresh context, outside the run. It reads only the source and the form's questions, and answers as the process's owner would: `fact` where the text or common practice settles a question, `assume` with its reason otherwise.
  - Its answers are recorded with the run. Each export is scored by the evaluator of `evals/criteria.md`, against the skill's sessions of iterations 16 and 17 on the same scenarios: score, wall time, agent calls, and questions asked and how they were settled.
