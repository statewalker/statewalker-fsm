# Agent states

An agent state is a leaf with `prompts/<State>.md`, an `agent` block, stand-in rows in `scripted/standins.json`, and a table checking its outputs (tables.md, "Agent leaf"). Shape: `example/processes/Proposal` `Draft` (prompt, rows for a first draft sent back and a revision, bounded check).

**An agent-skill source**: "ask the user" is a form (people.md), "tell the user" an output or a form's message; its one agent is one role; files it writes into the user's project are outputs at the same relative paths. A skill it calls is agent work whose prompt names it and says how to work without it (`Skill` in tools). Its opening words ("what next?") are a start parameter `request`; arguments it names (a commit, a spec path) are parameters of their own. A linked document you lack is a start parameter when a step works from it (with a short fake from what the source says of it), else context; `RESULT.md` lists both.

## Chart

- **The agent works in an empty folder** holding only the instance's files and keeps only its declared outputs. Anything outside the run (a repository, a URL) is a start parameter or input variable the prompt names.
- `agent: { tools, tier, effort, timeout }` (tier and effort: tables.md). `tools`: `read_data` (reads input variables) plus every tool the prompt names (`Bash`, `Read`, `Write`, `Skill`, `WebFetch` for a URL), and `ask` to let it ask a person mid-turn. An agent writing files has `Read` and `Write`, and its prompt says to read a file before rewriting it.
- **It fails** (`failed`) when it leaves a required output unwritten, or, all outputs optional, changes none; when the stand-in row has `fail`; past `agent.timeout`. An honest "nothing new" needs an optional output and a rule of its own. Use `agent.timeout` only when slow means failed. Route `timedOut` where `failed` goes unless the source says otherwise.
- A rule no table can judge ("each part works end to end"): the agent returns a checkable fact per item (`layers: ["ui", "api", "db"]`, with a schema), or a reviewer's form gets a checklist field.

## Prompt

- A **canovaccio**: it fixes the entrance (inputs to read), the exit (files that must exist, each outcome fact in a file or variable a rule checks, never the agent's word that it is done) and the source's order, and leaves the work between to the agent.
- It holds only what the chart does not: the engine prepends description, outcome, inputs, outputs, the ancestors' and how the last visit ended. A writer states only what its inputs hold, marking the rest as assumptions. It asks only what the source asks: a rule added for the stand-in binds the real agent too.
- It says what to do when an outside resource is missing (a named output or event), so the real agent ends as the stand-in does; it names the repository in every command acting on an outside system (`gh … -R <repo>`).
- Variables return through `submit_outputs`: "Return the variable `x`: …" in exact form ("a bare 40-character hex string"), `event` among the table's events. For a send-back (`## How the previous visit ended`): change only what the reason names.
- Text a later step copies verbatim gets its exact shape (no headings of its own, one finding per line); the success rule checks that shape.
- A skill the source names: "if the Skill tool does not know `<name>`, Read `<folder>/.claude/skills/<name>/SKILL.md` and follow it", the folder a parameter.

## Stand-in rows

Rows decide only from inputs the real agent also gets (`when` on input variables, `reason`, `file:<path>`, `attempt`): a first visit, each send-back by its reason (`{ "reason": { "contains": "Risks" } }`), each case of the item the prompt must tell apart. Each row writes the declared files and returns every variable the real agent could fill, its `event` the one the table should take. A row with `fail` stands for an agent that could not work (a resource missing). Test settings stay out of agent inputs.

## Loops

- **Which checks send back** (`rounds`): those whose output a person, an outside system or a later step reads; the others end on `checkFailed` at once (`"rounds": { "max": 1, "onExhausted": "checkFailed" }`), listed in `RESULT.md`.
- **No person in it**: always bounded (`rounds`, or a counter for a loop through several states, chart.md). `checkFailed` routes to the source's end for that failure, else out to the root (`""` in each composite on the way). Once the source's goal is met, `checkFailed`, `failed` and declines go to the success end, a variable naming the part not done.
- **An agent reviewer**: its verdict is an output with an enum schema; the writer's rule on the event sending new work to it clears the reviewer's outputs (`"set": { "verdict": "null" }`) so a silent reviewer fails rather than repeats. Rounds the source sets ("two rounds of fixes") count real fix requests only.
- **Feedback that binds later work too** ("about 200 words a section" said at the outline): a variable every later agent state that it binds reads as an input (or an ancestor's input), named in each prompt.
- **A person's feedback driving a revision**: a variable the form's rule `set`s, an input of the agent state beside the previous draft, and the send-back rule's `reason`.

## The real agent (step 5b)

- Pick the generated path (`smoke`, `gen-*`, `walk-*`) that takes the main chain into the outside system (a tracker, a repository), else the one through an agent loop; copy it to `paths/real-<name>.json`, delete `"generated"` and `"note"`, and fix what the real agent changes: answers to its asks (`agent-ask-1`…), a parameter naming a fake (`$FIXTURES/<repo>`). Prefer a route through an agent loop, forced by real input the agent reads (a draft missing a required part), not a test setting; else the main chain. Checks: the end, the route, `files` by what the prompt fixes, what it did to fakes.
- **Dry run**: `check.sh <work> scripted real-<name>` passes, apart from checks of what only the real agent does to fakes (`fixtures/…` checks: stand-ins never touch the fake); run it again after adding such checks. Then `check.sh <work> claude real-<name>`, detached, polling its log (20 to 40 s per agent state).
- Read its files against the outcomes, and what a person is shown for the fake's mechanics leaking in.
- A real run ending elsewhere: name why before stopping. The fake was wrong: fix it, rerun (twice at most). The process was wrong: fix the chart or prompt. The agent was right: a `real-*` path expecting its branch. The reason goes in `RESULT.md`.
- `RESULT.md`: the path, its end, the agent's reason for each loop (from `.home/<path>/runs/<run>/instances/<instance>/jobs/agent.<State>.<visit>.json`: `outcome.call.outputs`, `outcome.files`), what the files showed, where it differed from the stand-in.
