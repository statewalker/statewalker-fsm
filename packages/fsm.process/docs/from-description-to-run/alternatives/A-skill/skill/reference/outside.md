# Outside systems and their fakes

A table cannot call an outside system (a tracker, git, email): an agent state does it with its CLI tools on a resource named by a parameter (`repo`), or the process writes what would be sent as an output file (`comment.md`) for a person or a later system; say which in `MAPPING.md`. A step only the source's runtime can take (`add_repo` in a cloud session) maps to its local equivalent (clone the fake origin). 

- **Check before the effect**: the agent drafts, its table checks the draft, a later agent step posts it, so a send-back leaves no second post. A state whose work is the effect returns a record of it (the ids it created); a record failing its check goes back once, to re-read the system and fix the record only, never to act again; a final failure ends with `facts` naming what the system holds (`posted: ["#10", "#11"]`), never "nothing was done" after a partial effect.
- A capability the source branches on ("the system's own field, otherwise a line in the text") is routed both ways, the fake switchable per case, and learned before the first write (a start parameter, or a read-only step first), so each record is written once.
- An agent's scratch copy (a clone to try a fix in) goes in `scratch/` of its run folder (undeclared: the engine removes it), never `/tmp/<name>`.

## Fakes

- Repositories, trackers, folders, linked documents (`fixtures/docs/brief.md`, a path parameter) live in `<work>/fixtures/`, with an optional `fixtures/setup.sh` building what cannot be committed (`git init`, commits with fixed dates so ids are fixed). `check.sh` copies `fixtures/` fresh per run, runs `setup.sh` in the copy (`$WORK` set), puts `fixtures/bin/` first on `PATH`, and replaces `$FIXTURES` in path files by the copy's absolute path.
- Stand-in rows decide only on what the real agent also gets: a row per variant of the fake, chosen by a parameter the real agent also reads (`"when": { "repo": { "matches": "/missing$" } }`), its outputs what the real agent would read there (full commit messages, ids). Keep the fake's content in one place (`fixtures/`), `setup.sh` building what cannot be committed.
- What the real agent changes in a fake (a comment, a label), the stand-in writes as a file describing it (`posted.md`) and returns as variables: scripted paths check those, the real path the fake (`fixtures/<path>`, a text the run adds, not one already there).
- A document the prompts name sits in the fake at that exact path; a fake of a linked document the source does not give states every choice an agent takes from it.
- A fake holds the cases the prompts must tell apart and the operations a rule forbids, so that rule's check can fail (`"fixtures/.server/log.jsonl": ["\"op\":\"create\"", "!\"op\":\"close\""]`).
- It shows what the real system shows, in its format: piped output as the real tool pipes it (`gh --json` prints compact JSON), and it refuses a write naming no repository (`-R`): a real tool would act on whatever repository it finds.
- **Its mechanics stay hidden**: the fake's code, state and switches (a title the tracker rejects) live under `$FIXTURES/.server/`, `bin/<tool>` is a one-line wrapper running it (`exec node "$(dirname "$0")/../.server/<tool>.mjs" "$@"`, the script keeping its state there and logging each call to `.server/log.jsonl`), the parameter agents get names only the visible world (`$FIXTURES/repos`, `$FIXTURES/docs`), and no prompt names a switch, which the stand-in's JSON lists; an agent finding one anyway goes in `RESULT.md`.
- A repository only read: a plain `git init`, no origin or CLI. A git host: `setup.sh` makes a bare repository the work repository pushes to as `origin`, and one script stands in for the host's CLI (pull requests, CI status).
- Run each check the fake offers (its CI script, tests, each step of a workflow or release file a reviewer reads) in a fresh copy inside the work folder (a `package.json` above it decides how `.js` loads), fixing the fake until they pass on its own `main`, unless the failure is the case the process handles: then it fails on `main` and passes with the change (agents.md, step 5b).

## Checks

- A check after an agent changed the system has a stand-in row for its failing case (a fake's switch), so layer 2 shows the partial-effect rule fires.
- An ordered search among alternatives (the issue, then a file under `docs/`): the agent returns each alternative tried, in order, found or not, and the rule checks the one chosen is the first found (`cases.json` cases per alternative).
- The real path passes the main chain of agent states changing an outside system and checks the fake's record; the others are listed in `RESULT.md`.
