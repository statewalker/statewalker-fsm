# Summarize

**An LLM through a CLI agent, with a person reviewing.** Draft is an agent state (it has a prompt,
`prompts/Draft.md`): the engine runs one agent call per visit, keeps only the declared outputs
(the file `summary.md` and the variable `title`), and the trigger checks them.

- **Paste** asks for the text and the audience.
- **Draft** is the agent: it may read the run's data (`read_data`, over MCP), writes `summary.md`
  (with `Write`, the one CLI tool its chart lists)
  and submits its `title`.
- **Review** shows the summary file and asks for an approval. A rejection sends the draft back with
  the reviewer's comment as the step's reason; the engine adds it to the agent's next prompt.

The scripted answers reject the first draft ("Make it shorter") and approve the second.

## How to run it

From `packages/fsm-process.core`:

```sh
pnpm example Summarize                       # the scripted stand-in (scripted/draft.ts) plays the agent
pnpm example Summarize --agent claude        # Claude Code (`claude` on PATH, logged in)
pnpm example Summarize --agent codex         # Codex (`codex` on PATH)
pnpm example Summarize --answers --fake claude   # no model: the fake CLI as `claude`
```

`--fake claude|codex` puts `scripts/fake-agent.mjs` on PATH under that name: the preset's real
command line runs, and the fake plays `examples/agent.json` (the call whose `match` the prompt
contains) in that CLI's output format. The tests run it so, with no model and no network.

In the explorer app (`apps/fsm-process-explorer`, built with this library: `pnpm dev --library
../../packages/fsm-process.core/examples/processes`), start **Summarize** from the library and answer
its requests in the run's Requests panel. The explorer runs in the browser, where no CLI can
run: its engine plays the scripted stand-in.

## What the user sees

```
── What do you want summarized? (questions)
Text (text, required): The nightly build failed for three days. …
Audience (1) engineers  2) managers, required): 2
┌─ root/Draft/1/agent-progress
│ Working (claude)
│ > Reading the source.
── Publish "Why the build broke"? (approval)
[The summary]
Decision (1) approve  2) reject, required): 2
Comment (text): Make it shorter
…
── Publish "Short: why the build broke"? (approval)
```
