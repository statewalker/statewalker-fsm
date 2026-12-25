# Outside systems and their fakes

Code cannot call an outside system (a tracker, git, email): an agent state does it with its CLI tools on a resource named by a parameter (`repo`), or the process writes what would be sent as an output file (`comment.md`) for a person or a later system; record the choice in `MAPPING.md`. A step only the source's runtime can take (`add_repo` in a cloud session) maps to its local equivalent (clone the fake origin).

- **Check before the effect**: the agent drafts, the trigger checks the draft, a later step posts it, so a send-back leaves no second post. A check after an effect fails at once (a retry inside the step, re-running a flaky job, is the agent's own work), and the end says what the system already holds (`posted: ["#10", "#11"]`), never "nothing was done" after a partial effect.
- A capability the source branches on ("the system's own field, otherwise a line in the text") is routed both ways (a start parameter, or a fact the agent returns), the fake having a switch for each case.
- An agent's scratch copy (a clone to try a fix in) goes in `scratch/` of its run folder (undeclared, so the engine removes it), never a fixed path such as `/tmp/<name>`.

## Fakes

- Repositories, trackers, folders, a linked document a step works from (`fixtures/docs/brief.md`, passed as a path parameter) live in `<work>/fixtures/`, with an optional `fixtures/setup.sh` building what cannot be committed (`git init`, commits with fixed dates so ids are fixed). `check.sh` copies `fixtures/` fresh per run, runs `setup.sh` in the copy (`$WORK` set), puts `fixtures/bin/` first on `PATH`, and replaces `$FIXTURES` in path files by the copy's absolute path (path files hold none).
- A stand-in reads only its inputs and its folder: it imports a small JSON copy of the fake from `scripted/` (`import tracker from "./tracker.json"`), one per variant, chosen by a parameter the real agent also gets (when the resource is the variant: `$FIXTURES/repos/<case>`, keyed on `<case>`). The JSON holds what the real agent reads (full commit messages, not only subjects) and derived ids, its judgments in a table keyed by those ids; it imports nothing from another process's folder. Make it the fake's source, `setup.sh` writing the fake from it.
- What the real agent changes in a fake (a comment, a label), the stand-in writes as a file describing it (`posted.md`) and returns as variables: scripted paths check those, the real path the fake (`fixtures/<path>`, a text the run adds, not one already there).
- A document the prompts name sits in the fake at exactly that path; a fake of a document the source links but does not give states every choice an agent takes from it.
- A fake holds the cases the prompts must tell apart and the operations a rule forbids, so that rule's check can fail (`"fixtures/tracker/log.jsonl": ["\"op\":\"create\"", "!\"op\":\"close\""]`).
- It shows what the real system shows, in its format: piped output as the real tool pipes it (`gh --json` prints compact JSON). The switch making a step fail (a title the tracker rejects) is set up in `setup.sh` or under `$FIXTURES/.server/`, outside the agent's folder, named by no prompt, listed in the stand-in's JSON; an agent finding it anyway goes in `RESULT.md`.
- A git host: `setup.sh` makes a bare repository the work repository pushes to as `origin`, and one script in `fixtures/bin/` stands in for the host's CLI (pull requests, CI status), appending each call to `fixtures/host/log.jsonl`.
- Try the fake's scripts in a fresh copy inside the work folder (a `package.json` above it decides how `.js` loads), and run each check it offers (its CI script, tests) once, fixing the fake until they pass on its own `main`.

## Paths

- A check after an agent changed the system gets a failing path (a fake's switch), pinning the partial effect and the fake's log.
- An ordered search among alternatives (the issue, then a file under `docs/`): a path per alternative found, from one fake holding every case, chosen by a start parameter the real agent also reads.
- Real paths together pass every agent state changing an outside system and check the fake's record; with many, one real path through the main chain (a child's chain included) suffices, the others in `RESULT.md`. `check.sh <work> claude …` ends with `not run by a real agent here:` and the states missed.
