# Writing the model

You turn a written process (a procedure, a runbook, an agent skill) into **one JSON file, `model.json`**, valid against `model.schema.json`. A compiler turns it into a runnable `@statewalker/fsm.process` library: charts, CEL event tables, prompts, stand-ins, fakes, test paths, `MAPPING.md`. You never write or edit the library: when a check fails, you change the model. `examples/talk/` holds a source and its model: read both first.

## What goes in the model

- **roles**: every actor, one per actor the source names (alternatives for one act share a role). `person`, `agent` (with `tier` and `effort`), or `system` (an outside system: a tracker, a repository, a pager). Exactly the role starting the run has `starts: true`. A role the source does not name but needs is `assumed: true`.
- **processes**: the first is the root. A child process is only for work done **per item** or **at the same time** (a spawn), or a step several processes reuse. Its `description` says its part of the parent's outcome; its `parameters` are its item and what it needs of the parent (passed in the spawn).
- **parameters**: what the run starts from (the request, a limit with the source's value as `default`, the resource an agent works on). A value the source fixes ("above 1000 euros") is a parameter with that default, so messages name the parameter, not the number.
- **cells**: every variable and file steps hand to each other: `var` with a JSON `schema` (string, number, integer, boolean, array, object; `enum` for a fixed list), or `file` (a path) with the `## headings` it must have. Put a cell's sample in `example` when its shape matters to a later rule (a list the spawn walks, a text a check reads).
- **steps**, each with `id` (PascalCase), `kind`, an imperative `description`, an `outcome` (a fact a rule can check in a cell, holding every fact the source asks of what the step makes; a verdict a later step or the end needs is `set` into a cell the outcome names: `managerVerdict`), `src` (the source's words, quoted verbatim), `reads`, `writes`, and `next` (each event it sends → a step id, a phase id, or one of the process's `ends`).
- **phases** (optional): a composite of steps that **share cells** (a draft and its review sharing the draft and the notes). Never a phase by topic alone: the compiler dissolves a phase whose steps share nothing, or whose contract (cells crossing it) is more than twice what it shares.
- **ends**: every way the process stops, by what the caller does next: results with different follow-ups are distinct ends; results differing only in wording share one. `success: false` for the ends that are not the goal.
- **loops**: a bound the source gives ("at most twice", "after two rounds of fixes it goes out as is"): `step` and `event` name the event that goes round again, `bound` how often it may, `exhausted` the event sent instead once spent (route it with `next`). Declare a `var` cell named after the loop's `id` (`schema: {type: integer}`): the compiler counts in it.
- **questions**: what the source leaves open **and a route depends on** (who does a step, where a decline goes, what happens past a bound). Not style, not wording. Each with `options` and the `default` you would pick.
- **departures**: what the source asks that the model cannot express (a pure wait with no one to answer, work in a strict order between parallel children, a rule over a whole collection, a form for one particular person, "their manager", where the model can only address a role). Keep the nearest reading, say what and why.
- **outOfScope**: a sentence you leave out on purpose (what follows the end, the source's own runtime: "run /setup first"), with why. **assumptions**: a choice you make without asking.
- Every source sentence asking for work, a decision, a wait or an end is a step, a branch, an answer, an end, a loop, or a note above. Nothing is invented: no step the source does not ask for, beyond what the engine needs (`src: "(engine) …"`).

## Step kinds

Expressions are CEL. They read `vars.<cell>`, `params.<parameter>`, `files["<path>"]` (a declared file; `""` when absent), `constants.<name>`, and per kind `answer.<field>` (a form's answer), `outputs.<name>` (an agent's returned values), `children`, `state.visit`. Functions: `trim`, `size`, `has`, `hasHeading(text, "Heading")`, `containsLoose(text, phrase)`, `lines`, `join(list, sep)`, `slug`, `normalize`, `parse`, `.split`, `.map`, `.filter`, `.exists`, `.all`, `.contains`, `.startsWith`, `int`, `string`. Text with `${<cel>}` inserts run data (messages, file contents, paths).

**form**: a person answers. `form.kind`:
- `questions`: `fields` (flat: string, number, integer, boolean; `enum` for choices; `required: false` for one only some answers need). A text field is required and non-empty unless `required: false`.
- `approval`: the answer is `answer.decision` (`approve` or `reject`) and `answer.comment`.
- `choice`: `options` `[{value, label}]`; the answer is `answer.choice`.

`message` shows the person what they act on (`${vars.item}`, or `display` a file cell). `defaults` pre-fills fields (`{"title": "vars.title"}`) when a form reopens for edits. `answers`, in order, each one event: `when` (`{"verdict": "approve"}` or a CEL condition over `answer.*`), `require` (text fields that must not be blank: else the form is asked again with `message`), `set` (`{"cell": "answer.field"}`; CEL), `reason` (text passed to the next step as the send-back reason). **Every form has one answer with `declined: true`**, sent to an end **the source names**: an approver declining rejects (the reject's end); anyone else's decline goes to the source's non-success end that fits (the one handing the work on, else one doing nothing outside). Only when the source names no non-success end, add one `cancelled` end. Never invent an end for a decline (`withdrawn`, `notOrdered`) the source does not name. A deadline ("within 15 minutes, else …") is `deadline: { after: "15m" | at: "<cell or parameter holding epoch ms>", event, description }`.

**agent**: AI work. `role` (an agent role), `brief` (the work in the source's order: what to read, what to make, what to do when a resource is missing; only what the chart's description and outcome do not already say; never ask more than the source asks), `reads`, `writes` (the files it writes and the values it returns), `outcomes` (each one event the agent claims: `requires` the written cells that must be present and non-blank, files with their headings; `check` an extra CEL condition over `outputs.*` and `files[...]`; `message` what to fix when the check fails; `set` cells from `outputs.*`; `reason`). **An outcome with a `check` gives `example`** (cell → value) that makes the check hold: the stand-ins play it. A malformed answer is sent back to the agent, at most `rounds` (default 3) calls, then `checkFailed` (route it with `next`, else the run ends `checkFailed`). The engine also sends `failed` (the agent could not work) and, with `timeout`, `timedOut`; route them with `next` only where the source says where. A real state of the item (nothing to do, not reproducible) is an outcome of its own, never a failed check. `tools` beyond reading and writing files: `Bash` for a command or an outside system, `Skill` for a skill the source calls, `WebFetch`; `ask: true` lets it ask a person mid-turn. `tier`/`effort`: `small`/`low` for extraction, copying and checks with clear rules; `normal`/`medium` for writing and judging; `big`/`high` for design and code across files (on the role, or per step).

**decision**: routes on data. `branches` in order, each `{event, description, when, example}`; the last is `"when": "true"`. `example` maps cells (or parameters) to values making its `when` hold, and none before it: the generated paths and the rules layer use it. On a threshold ("above 1000 euros"), one example sits **exactly at the threshold**, in the branch the source puts it in (1000 is not above 1000): it pins `>` against `>=`.

**spawn**: one child process per item, at the same time. `spawn: { process, forEach: "vars.items", itemKey: "item.id" (a unique string per item), parameters: { "id": "item.id", … }, skipIf?, join: { event, description, ends: [the child's ends that count as done] }, missing?: { event, description } }`. A child hands its result back with a **write** step `shared: true` (`"path": "results/${params.id}.md"`); the parent reads `shared["results/" + x.id + ".md"]` in a write step's content. A redo of some items is a second visit with `skipIf` sparing the others (their shared result exists and they are not in the redo list).

**write**: code composes files from data: `files: [{ path, content, shared? }]`, `event`, `eventDescription` ("The handler wrote report.md."), `set`. A file made only of data is a write, never a copy-only agent.

## Rules the checks hold you to

- An event is **one fact**, described by its sender: a person ("The manager approved the request."), an agent whose output passed its check ("The writer's draft passed the check."), a decision ("The decision read the amount above financeThreshold."), a handler ("The handler wrote report.md."), a join ("Every section came back accepted."). No "or" joining two facts: two events, or the fact they share ("The chair did not accept the talk." for a reject and a decline).
- An event leaving a phase has one target: two steps of a phase sending `done` to different places outside it need different event names.
- Every cell read is written earlier on **every** route into its reader, or is a parameter, or the read is marked optional (`"reviewNotes?"`) because only some routes have it (a later visit, an optional answer).
- A step names every cell its expressions read in `reads` (the compiler adds those it finds, but say them).
- Loops through a person need no bound unless the source gives one; loops with no person always end (`rounds`, or a `loops` bound).
- A send-back to an earlier step carries why: the form answer's `reason`, or a cell the earlier step reads.
- Facts only an outside system shows are checked through what the agent returns (the ids it created, the commands' output): a step whose work is the effect returns a record of it.

## Agent skills as sources

The skill's agent is one role. "Ask the user" is a form; "tell the user" is an output (a file or a value) or a form's message. Its opening request ("what next?") is a start parameter `request`; arguments it names (an issue number, a path) are parameters of their own. Modes or sub-commands are a decision (on a `mode` parameter when the caller knows it, else an agent classifying the request) routing to each mode's steps, a request matching none to an end of its own. A skill it calls is agent work whose brief names it (`Skill` in tools). A linked document you lack is a parameter or context with a fake in the system role's `fake.files`.

## Outside systems

Code cannot call an outside system: an agent does, with its CLI (`Bash`), on a resource named by a parameter. Give the system role a `fake`: `tool` (the CLI's name, on the run's PATH), `responses` (`[{match: "<regex over the arguments>", stdout, exit}]`: what the real tool would print, in its format), `files` (documents, a repository's files under `fixtures/`), `git` (a folder to make a git repository), `param` and `at` (the root parameter naming it and the folder it points at). Draft before the effect: one step drafts (a comment, a brief), the check holds it, a later step posts it and returns what it created.

## Your loop

1. Read the guide, the schema, the example, then the source, whole, once.
2. Write `model.json`. Run `node <compiler>/compile.ts --check model.json` until it prints `model: ok`.
3. Write `questions.json`: `{ "questions": [...] }` (the same items as the model's `questions`; `[]` when the source settles every route).
4. Later, given the owner's answers: record each in the model's `answers` (`applied`: where the model carries it), change the model, and run `<d>/check.sh model.json .`. Read its output. A finding is about the model: fix the model and run again. A finding you judge wrong (the check misreads the source), record in `departures` with why, and move on. Stop when it prints `check: ok`, or after four runs.
