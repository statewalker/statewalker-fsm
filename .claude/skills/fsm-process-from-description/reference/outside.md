# Outside systems and their fakes

Code cannot call an outside system (a tracker, git, email): an agent state does it with its CLI tools on a resource named by a parameter (`repo`), or the process writes what would be sent as an output file (`comment.md`) for a person or a later system; say which in `MAPPING.md`. A step only the source's runtime can take (`add_repo` in a cloud session) maps to its local equivalent (clone the fake origin). A fake read by an agent: `example/fixtures/` with `Notes/scripted/notes.json`.

- **Check before the effect**: the agent drafts, the trigger checks the draft, a later step posts it, so a send-back leaves no second post. A state whose work is the effect returns a record of it (the ids it created); a record failing its check goes back once, to re-read the system and fix the record only, never to act again; a final failure ends with `facts` naming what the system holds (`posted: ["#10", "#11"]`), never "nothing was done" after a partial effect. Retrying a flaky job inside the step is the agent's own work.
- A capability the source branches on ("the system's own field, otherwise a line in the text") is routed both ways (a parameter, or a fact the agent returns), the fake switchable per case.
- An agent's scratch copy (a clone to try a fix in) goes in `scratch/` of its run folder (undeclared: the engine removes it), never `/tmp/<name>`.

## Fakes

- Repositories, trackers, folders, a linked document a step works from (`fixtures/docs/brief.md`, passed as a path parameter) live in `<work>/fixtures/`, with an optional `fixtures/setup.sh` building what cannot be committed (`git init`, commits with fixed dates so ids are fixed). `check.sh` copies `fixtures/` fresh per run, runs `setup.sh` in the copy (`$WORK` set), puts `fixtures/bin/` first on `PATH`, and replaces `$FIXTURES` in path files by the copy's absolute path (path files hold none).
- A stand-in reads only its inputs and its folder: it imports a small JSON copy of the fake from `scripted/` (`import notes from "./notes.json"`), one per variant, chosen by a parameter the real agent also gets (when the resource is the variant: `$FIXTURES/repos/<case>`, keyed on `<case>`). The JSON holds what the real agent reads (full commit messages) and derived ids, its judgments in a table keyed by those ids; it imports nothing from another process's folder. Make it the fake's source, `setup.sh` writing the fake from it.
- What the real agent changes in a fake (a comment, a label), the stand-in writes as a file describing it (`posted.md`) and returns as variables: scripted paths check those, the real path the fake (`fixtures/<path>`, a text the run adds, not one already there).
- A document the prompts name sits in the fake at that exact path; a fake of a linked document the source does not give states every choice an agent takes from it.
- A fake holds the cases the prompts must tell apart and the operations a rule forbids, so that rule's check can fail (`"fixtures/tracker/log.jsonl": ["\"op\":\"create\"", "!\"op\":\"close\""]`).
- It shows what the real system shows, in its format: piped output as the real tool pipes it (`gh --json` prints compact JSON), and it refuses a write naming no repository (`-R`): a real tool would act on whatever repository it finds.
- **Its mechanics stay hidden**: the fake's code, state and switches (a title the tracker rejects) live under `$FIXTURES/.server/`, `bin/<tool>` is a one-line wrapper running it, the parameter agents get names only the visible world (`$FIXTURES/repos`, `$FIXTURES/docs`), and no prompt names a switch, which the stand-in's JSON lists; an agent finding one anyway goes in `RESULT.md`.
- A git host: `setup.sh` makes a bare repository the work repository pushes to as `origin`, and one script stands in for the host's CLI (pull requests, CI status), appending each call to `fixtures/host/log.jsonl`.
- Try the fake's scripts in a fresh copy inside the work folder (a `package.json` above it decides how `.js` loads), and run each check it offers (its CI script, tests) once, fixing the fake until they pass on its own `main`, unless the failure is the case the process handles (a bug a change fixes): then it fails on `main` and passes with the change, both tried.

## Paths

- A check after an agent changed the system gets a failing path (a fake's switch), pinning the partial effect and the fake's log.
- An ordered search among alternatives (the issue, then a file under `docs/`): a path per alternative found, from one fake holding every case, chosen by a start parameter the real agent also reads.
- Real paths together pass every agent state changing an outside system and check the fake's record; with many, one real path through the main chain (a child's chain included) suffices, the others in `RESULT.md`. `check.sh <work> claude …` ends with `not run by a real agent here:` and the states missed.
