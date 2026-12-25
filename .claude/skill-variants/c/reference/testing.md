# Testing every path

One file per path, `<work>/paths/<path>.json`: what to answer and what the run must show. Format by example in `example/paths/` (`sendback-long`: route, visits, forms; `programme`: params, children, files; `retitle-withdrawn`: a decline, vars); every check is listed in the header of `scripts/trace.mjs`, and `$FIXTURES`, `$NOW+<ms>`, `fixtures/setup.sh` and `fixtures/bin/` in that of `scripts/check.sh`.

- `expect`: the event the root ends on (engine events count). `answers` play in order, each to the next open request it names: `{ "request", "value" }` or `{ "request", "decline": "<reason>" }`. `request` is the ask id in the root, `<instance>/<State>/<ask id>` in a child (children are `root.1`, `root.2`… in spawn order across the run, restarts included; a grandchild `root.1.1`); a question an agent asks through `ask` is `agent-ask-1`, `agent-ask-2`…
- The end of `logs/check/<path>.txt` prints what the run did (route, visits, children, vars, each form's text): copy checks from it.
- `route` allows steps between; a state sending work back to itself counts each time. `visits` counts the root instance's entries at any depth of its own chart; a child's under it (`"root.1/Check": 2`). Pin a looping state's visits on every path ending like a path where it loops.
- `files` texts match anywhere: anchor a heading on its line (`"!\n# Why"`, also matching the first line; `"!# Why"` matches `## Why`). `<instance>/<path>` reads a child's file. `fixtures/<path>` is the run's copy of the fakes: check text the run adds, and each operation the source forbids (`"!\"op\":\"close\""`). Check an agent's file for what its outcome promises and its inputs drive (after a send-back, what the reason asked), as the run left it, not the stand-in's wording.
- `forms` checks what a person was shown: name text the chart's message lacks (a pre-filled answer counts); `"!text"` checks absence (a note cleared), the `!` on the text, never the key.

**Tell paths apart.** Two paths ending on one event by different ways each need a check the other fails, or `check.sh` prints `AMBIGUOUS`. Name the inner state making the difference, not its composite. Same way, other data: `vars` or `files` only that path passes. A route inside a loop path's: `visits` plus a refused step (`!Manager:sendBack`). Pin what only this path does, not what its end implies. A path reaching a state whose outcome names a file checks its required parts; every route into an end checks what the source requires of that end.

## Paths to write

- Every end and every loop of `MAPPING.md`.
- Each branch of a "done when" with alternatives, checking that branch's own mark, not text another step always writes; a variant the source treats differently, once with checks showing the difference.
- Rows gathered across rounds: a two-pass path pins the first pass's rows at the end.
- Every loop goes round twice on some path (`visits` ≥ 2 in one instance), a loop through a child per item too. A person's loop: one path repeating a whole round exactly (the same send-back and question); asked-until-given: the same unusable answer twice, then a usable one.
- A composite several states enter: each caller gets a path through each exit carrying work to do afterwards ("merge after the fixes"), that work a state on every caller's side.
- **Agent checks**: per check, a path where the stand-in is wrong once, keyed by its input (`sendback-long`; different states' checks may share one; no honest input to key on: list it untested). A check only a later visit can fail gets its own; a person's revision feedback, a path that revises and then fails the check once. Checks failing at once share one path per end; after an agent changed an outside system, its own (a fake's switch), pinning the partial effect and the fake's log. Every loop with no person reaches its bound (`blurb-bound`). Past three checks, at most three wrong-once paths, first for checks a later step or outside effect depends on; the rest in `RESULT.md`.
- A rule no honest input breaks: the stand-in takes its loop on one path, listed untested by the real agent.
- **Declines**: one path per place they lead to; the other forms' declines in `RESULT.md`.
- **`failed`, `childFailed`**: one path per place they lead to, the stand-in failing through inputs the real agent also reads (`programme-missing`). A drawn `childFailed` route gets one (a form-only child cannot fail: list it untested). No path for a state no honest input makes fail, nor for an agent's `timedOut`: list them. One path may serve two rules.
- **Parallel children**: a path where they end differently, each child's end pinned with `route`.
- **An ordered search** among alternatives: a path per alternative found, from one fake holding every case, chosen by a parameter the real agent also reads.
- **Waits**: a short window through `params` (`unconfirmed`).

A path fails when any instance hit a code error (a trigger or handler throwing, outputs or events the chart does not allow), even if its end matches.

## Fakes for outside systems (`example/fixtures`, `Notes/scripted/notes.json`)

- A repository, tracker, folder or linked document goes in `fixtures/`, built by `fixtures/setup.sh` (run in the copy, `$WORK` set to the work folder) where it cannot be committed (`git init`, commits with fixed dates, so ids are fixed). Path files name it as `$FIXTURES/...`, never by an absolute path.
- A stand-in reads only its inputs: it imports a JSON copy of the fake from its own `scripted/` (never another process's), one per variant, chosen by a parameter the real agent also gets (for `$FIXTURES/repos/<case>`, key on `<case>`). The JSON holds what the real agent reads (full commit messages), the judgments in a table beside it; keep it small and make it the fake's source, `setup.sh` writing the fake from it.
- What the real agent changes in a fake (a comment posted), the stand-in writes as an output file and variables: scripted paths check those, the real path the fake.
- A document the prompts name sits at exactly that path; a fake of a linked document states every choice an agent takes from it.
- A fake holds the cases the prompts must tell apart and the operations a rule forbids, and shows only what the real system shows, in its format (`gh --json` prints compact JSON when piped). A switch making a step fail (a title the tracker rejects) is set in `setup.sh` or under `$FIXTURES/.server/`, outside the agent's folder, named by no prompt, listed in the stand-in's JSON; an agent finding it anyway goes in `RESULT.md`.
- A git host: a bare repository as `origin`, and a script in `fixtures/bin/` for the host's CLI (pull requests, CI status) appending each call to `fixtures/host/log.jsonl`.
- Run a fake's scripts in a fresh copy inside the work folder (a `package.json` above decides how `.js` loads), and every check it offers (CI script, tests), until they pass on its own `main`.

`NOT ENDED` with a real agent usually means it decided otherwise than the stand-in, and the answers no longer fit.

## The real agent (step 5b)

- Write `paths/real-<name>.json` (scripted runs skip `real-*`). Dry-run it with the stand-ins (`check.sh <work> scripted real-<name>`, its inputs a key of their table: only checks of what the real agent does to the fakes, or with answers the stand-ins do not model, may fail), try those checks' strings against the fake's record of a call made by hand, then run `check.sh <work> claude real-<name>`; rerun after changing code it went through. A CLI limit (usage, rate) fails the agent, its cause only in the job file: rerun later.
- The real paths together pass through every agent state changing an outside system, checking the fake's record; with many, one path through the main chain (a spawned child's too) is enough, the rest in `RESULT.md`.
- Prefer a path through an agent loop forced by real input the agent reads as a reason (a draft missing a required part), never a test setting; where every loop guards a rule no honest input breaks, take the main chain and list the loops untested. A revise round asks for a change the inputs do not suggest and checks the second draft has it. A loop ends by the person's own way out after the pinned rounds, or the path answers every extra round the agent may ask for. A branch the agent decides is driven by input with a plain answer, pinned in `files`.
- Its checks: the end, the route, `files` by what the prompt fixes, the fakes; no `vars` holding the stand-in's values. Then read the agent's files against the outcomes (a review can end `reported` with wrong content), and what a person is shown for the fake's mechanics leaking in.
- In `RESULT.md`: the path, its end, the agent's reason for each loop it drove (from its files, or `outcome.call.outputs`, `outcome.call.events[].text`, `outcome.files` in `.home/<path>/runs/<run>/instances/<instance>/jobs/agent.<State>.<visit>.json`), what the files showed, where it differed from the stand-in, or that it took no loop.
