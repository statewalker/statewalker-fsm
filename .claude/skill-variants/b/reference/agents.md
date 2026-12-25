# Agent states

An agent state is a leaf with `prompts/<State>.md`, a stand-in exported under the state's name from a file of `scripted/`, an `agent` block, and no handler (except one only opening forms beside the agent, such as a withdraw form). Its trigger checks its outputs.

**An agent-skill source**: "ask the user" is a form (people.md), "tell the user" an output or a notice; files it writes into the user's project are outputs at the same relative paths. A skill it calls is agent work whose prompt names it and says how to work without it (`Skill` in tools). Its opening words ("what next?") are a start parameter `request`; arguments it names (a commit, a spec path) are parameters of their own. A linked document you lack is a start parameter when a step works from it (with a short fake from what the source says of it), else context; `RESULT.md` lists both. A sentence existing for its runtime (input cut to fit a model, a tool's limits, a step the caller does because helpers cannot) is `out of scope`: model the work, not the split. Only who starts helpers is such a split; who asks a person never is.

## Chart

- **The agent works in an empty folder** holding only the instance's files and keeps only its declared outputs. Anything outside the run (a repository, a URL) is a start parameter or input variable the prompt names.
- `agent: { tools, model, timeout }`. `tools`: `read_data` (reads input variables) plus every tool the prompt names (`Bash`, `Read`, `Write`, `Skill`, `WebFetch` for a URL), and `ask` to let it ask a person mid-turn (`examples/processes/Triage`). An agent writing files has `Read` and `Write`, and its prompt says to read a file before rewriting it (Claude Code's `Write` refuses to replace an unread file, the last visit's included).
- **It fails** (`failed`) when it leaves a required output unwritten, or, all outputs optional, neither changes an output file nor submits an output variable (a rewrite with the same text does not count; a submitted `""` does); when the stand-in throws; past `agent.timeout`. An honest "nothing new" needs an optional output. Use `agent.timeout` only when slow means failed, else a leaf `"timeout": "30m"` (sends `timedOut`, unrouted `failed`), never both. Route `failed`, and `timedOut` where `failed` goes unless the source says otherwise, in the leaf's own parent.
- Its declared outputs are the agent's: its trigger's counters and flags stay undeclared (A2).
- A rule no trigger can judge ("each part works end to end") gets more than the prompt: the agent returns a checkable fact per item (`layers: ["ui", "api", "db"]`), or a reviewer's form gets a checklist field for it.

## Prompt

- A **canovaccio**: it fixes the entrance (inputs to read), the exit (artifacts that must exist, each outcome fact in a file or variable a trigger checks, never the agent's word that it is done) and the source's order, and leaves the work between to the agent. It ends with what must exist when done.
- It holds only what the chart does not: the engine prepends description, outcome, inputs, outputs and how the last visit ended. A writer states only what its inputs hold, marking the rest as assumptions; a reviewer asks only for what the inputs can give. It asks only what the source asks: a rule added for the stand-in binds the real agent too.
- It says what to do when an outside resource is missing (write nothing, or a named output), so the real agent ends as the stand-in does.
- Variables return through `submit_outputs`: "Return the variable `x`: …" in exact form ("a bare 40-character hex string").
- Text a later step copies verbatim gets its exact shape (no headings of its own, one finding per line) in a fenced block; a sentence another embeds has no final period; an output pasted under a heading has no heading at or above that level (outcome, trigger and stand-in say so).
- Two prompts splitting one subject (style and content) each say what belongs to the other.

## Stand-in

Played by default (offline, reproducible), it writes the declared files and returns every variable the real agent could fill, deciding only from inputs the real agent also gets, read as it would read them (a request for a strict review, a draft missing a part). Test settings stay out of agent inputs.

```ts
type Call = { prompt: string; inputs: Record<string, any>; tools: { name: string; run(input: object, o: { signal: AbortSignal }): Promise<unknown> }[]; files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const text = async (chunks: AsyncIterable<Uint8Array>) => { let s = ""; const d = new TextDecoder(); for await (const c of chunks) s += d.decode(c, { stream: true }); return s; };
export async function Review(call: Call) {
  const reason = /## How the previous visit ended\n\n(.*)/.exec(call.prompt)?.[1]; // then a fixed sentence
  const strict = /strict/i.test(call.inputs.brief?.notes ?? "");
  const verdict = strict && reason === undefined ? "fix" : "accept";
  await call.files.write("/review.md", [new TextEncoder().encode(`Verdict: ${verdict}\n`)]);
  return { outputs: { verdict }, summary: verdict };
}
```

- Input files: `await text(call.files.read("/context.md"))` (absent: empty text). A check's reasons start with fixed words ("Check: ") to tell them from a person's.
- Judgments sit in a table keyed by what it reads (an id or title, matched exactly, unique per path).
- Re-visited, it answers by the reason or round, reading its previous output when the next keeps earlier changes; a repeated reason gets text that follows it again ("as asked again: …"), never a counter line.
- Asking a person: `await call.tools.find((t) => t.name === "ask").run({ message, schema }, { signal })` (its second argument is `{ signal }`); paths answer `agent-ask-1`, `agent-ask-2`…
- It throws when the real agent could not work (a resource missing); a path passes a parameter naming none (`"repo": "$FIXTURES/missing"`), keyed on its last segment (`/\/missing$/`).

## Checking the output

- The trigger checks every outcome fact later steps read (a heading, a value from a fixed list) and its event's condition (`handedBack` "with green CI" needs `ci: "green"`). A wrong value goes back with `facts: { reason }` naming what is wrong when another try can do better, else `failed` (a resource missing); an end the source names ("no known mode") is its own event. Never fill in a default the source does not give.
- It reads a form the prompt fixes (a tag, a heading, a `possible <Name>` prefix), not a word in free text, rejects the prompt's own placeholder (`<commit SHA>`), and covers an output holding everything the rule applies to.
- A fact only an outside resource shows is checked through evidence the agent returns (candidate files and which exist), else listed untested.
- Values arrive as typed (`41` for a string, quoted ids): normalise (`String(v).replace(/["'\s]/g, "")`), compare text without Markdown and spacing. A structured value may be JSON text: parse once (`typeof v === "string" && "[{".includes(v.trim().charAt(0)) ? JSON.parse(v) : v`) into another name (`entries` → `entryList`), which later states name. A value a loop rewrites is read from the loop's variable, never an earlier copy.

## Loops

- **No person in it** (a check sending work back): always bounded. `tries: n + 1`, reset to 0 by the entering step; `checkFailed` on the third failed check, to the source's end for that failure, else out to the root (`""` in each composite on the way). Once the source's goal is met, `checkFailed`, `failed` and declines go to the success end, a variable naming the part not done.
- A trigger needing a revision keeps the text it accepted and reads an unchanged file as no revision (back again, or `failed`); so does the writer's trigger after an agent reviewer asked a fix (counted in the bound); a person sees the revision instead. An invalid verdict goes back with the allowed values as reason, counted in `tries`; when the source sets rounds ("two rounds of fixes"), they count real fix requests only, invalid verdicts and unchanged files in `bounces` (`checkFailed` on the third). Sending new work to an agent reviewer clears its outputs (`assign: { verdict: undefined }`), so a silent reviewer fails rather than repeats.
- **A review that may give up** ("after two rounds, accept it") runs after every fix: below the bound `fix`, at it `accept` as a clean review, the last notes kept. No `limit` event.
- An agent changing an outside system (posting, pushing): its checks come before the effect and fail at once after it (outside.md).
- **A person's feedback driving a revision**: a variable the form's trigger assigns, an input of the agent state beside the previous draft, and the revise event's reason; a later check's send-back replaces the reason, not the feedback.

## Paths

- Per check, one wrong-once path keyed by its input (checks of different states may share one, `visits` pinning each; no honest key: list it untested); a check only a later visit can fail, its own; revision feedback, a path that revises then fails the check once. Over three checks: three wrong-once paths, for checks later steps or outside effects depend on; list the rest.
- Checks failing at once share one path per end. Each loop with no person reaches its bound on a path, pinned with `visits`.
- A rule no honest input breaks: the stand-in takes its loop on one path, listed untested by the real agent.
- `failed`: one path per place it leads, failing through inputs the real agent reads; a state nothing honest makes fail, and `timedOut` routes, get none (list them).

## The real agent (step 5b)

- Write `paths/real-<name>.json` (scripted runs skip `real-*`). Dry-run it: `check.sh <work> scripted real-<name>`, its inputs a key of the stand-ins' table; only checks of what the real agent does to fakes, or with answers the stand-ins do not model, may fail. Try those checks' strings against the fake's record of a call made by hand. Then `check.sh <work> claude real-<name>` (about five minutes per agent state; the last log kept as `.prev.txt`); rerun after changing code it went through. A run stopped by the CLI's usage or rate limit: rerun later.
- Prefer a path through an agent loop, forced by real input the agent reads (a draft missing a required part), not a test setting; where every loop guards a rule no honest input breaks, take the main chain. A revise round asks for a change the inputs do not suggest and checks the next draft has it. A loop ends by the person's own way out after the pinned rounds, or the path answers each extra round the agent may ask.
- A branch the agent decides is driven by plainly answered input, pinned in `files`. Checks: the end, the route, `files` by what the prompt fixes, what it did to fakes; no `vars` of the stand-in's values.
- Read its files against the outcomes in `MAPPING.md`, and what a person is shown for the fake's mechanics leaking in.
- `RESULT.md`: the path, its end, the agent's reason for each loop (from its files, or `outcome.call.outputs`, `outcome.call.events[].text`, `outcome.files` in `.home/<path>/runs/<run>/instances/<instance>/jobs/agent.<State>.<visit>.json`), what the files showed, where it differed from the stand-in (no loop taken: say so).
