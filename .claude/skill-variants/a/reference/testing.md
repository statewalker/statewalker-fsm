# Testing every path

"Untested" means: listed in `RESULT.md` as not tested (by the real agent, or at all); "(note)": recorded there.


```json
{ "process": "Talk", "expect": "scheduled",
  "route": ["Chair:sendBack", "Propose", "Length:long", "Committee", "Schedule", "!Chair:decline"],
  "visits": { "Chair": 2 },
  "forms": { "abstract#2": "How long" },
  "params": { "repo": "$FIXTURES/repo", "replyWindowMs": 1000 },
  "answers": [
    { "request": "abstract", "value": { "title": "Rust in space", "abstract": "Flight software.", "minutes": 45 } },
    { "request": "review", "value": { "decision": "sendBack", "question": "How long exactly?" } },
    { "request": "abstract", "value": { "title": "Rust in space", "abstract": "Flight software.", "minutes": 40 } },
    { "request": "review", "value": { "decision": "accept" } },
    { "request": "committee", "value": { "decision": "accept" } } ] }
```

- `expect`: the root's end event (engine events count). `request`: the root's ask id, or `<instance>/<State>/<ask id>` in a child (`root.1`, `root.2`… in spawn order across the run, restarts included; `root.1.1` for a grandchild). An agent's `ask` is `agent-ask-1`, `agent-ask-2`…, its `value` the fields the stand-in asks. Answers play in order, each to the next open request it names; `{ "request": "abstract", "decline": "Withdrawn" }` declines.

## What the run must show

All optional; copy them from the end of `logs/check/<path>.txt` (`route:`, `visits:`, `children:`, `vars:`).

- `route`: steps in order, others between. `"Committee"`: entered (again after the previous step; a self send-back counts each time); `"Chair:sendBack"`: `sendBack` left Chair; `"!Committee"`: never entered; `"!Chair:decline"`: never sent; `"root.1/Review:fix"`: inside a child, in its own order.
- `visits`: entries of a state at any depth of the root's chart (`{ "Chair": 3 }`, `0` never); a child's under its id (`{ "root.1/Check": 2 }`). Pin a looping state on every path ending like one where it loops.
- `children`: spawns per process (`{ "Section": 3 }`).
- `files`: a root file, `shared/<path>`, `<instance>/<path>` (`root.1/verdict.md`, ids as in `logs/check/<name>.trace.json`), or `fixtures/<path>` (the run's copy of the fakes: check text the run adds), containing a text or several (`{ "report.md": ["## Standards", "## Spec"] }`). `""`: written; `"!draft.md": ""`: never written. Text matches anywhere: anchor a heading on its line (`"!\n# Why"`, which matches the first line too; `"!# Why"` matches `## Why`). A text starting with `!` must be absent (`["\"op\":\"create\"", "!\"issue\":1"]`): how a real path checks each operation the source forbids. Check what an outcome promises and inputs drive (after a send-back, what the reason asked), not the stand-in's wording.
- `forms`: an opened form by ask id (`"abstract"`, `"abstract#2"`, `"root.1/ask"`) whose message or pre-filled value contains a text (or several): text the chart's message does not hold. `"!text"` checks it is absent; the `!` goes on the text, never the key.
- `vars`: a root variable at the end by dotted path, equal as JSON (`{ "action.kind": "rejectBug" }`).

**Tell paths apart.** Two paths with one end need checks the other fails, or `check.sh` prints `AMBIGUOUS`. Name the inner state making the difference, not only its composite; same-way paths with other data assert their result in `vars` or `files`. A path whose route is part of a loop path's is told apart by `visits` plus a refused step (`!Manager:sendBack`). Pin what only this path does, not what the end implies. A path reaching a state whose outcome names a file checks its required parts; every route into an end checks what the source requires of it.

## Paths to write

- Every end and loop of `MAPPING.md`.
- Each branch of a "done when" with alternatives, checking that branch's own mark; a variant the source treats differently gets checks showing it on one path.
- **Data gathered across rounds**: a two-pass path pins the first pass's rows at the end.
- **Loops a person drives**: one path repeating a whole round exactly (same answers, send-back and question included), which may reach the bound; for asked-until-given, the same unusable answer twice, then a usable one.
- **Every loop goes round twice** on some path (`visits` ≥ 2 in one instance), per-item child loops too.
- **A composite several states enter**: each caller gets a path through each exit carrying later work ("merge after the fixes"), and that work is a state on every caller's side.
- **Agent checks**: per check, one wrong-once path keyed by its input (code.md, "Stand-in"; no honest key: untested); checks of different states may share one, `visits` pinning each loop. A check only a later visit can fail, and a person's revision feedback, get their own (revise, then fail once). Checks failing at once share one path per end they reach; a check after an agent changed an outside system gets its own (a fake switch), pinning the partial effect and the fake's log. Every loop with no person gets a path to its bound, pinned with `visits`. With more than three checks, write at most three wrong-once paths, first for checks a later step or outside effect depends on; the rest untested.
- **A rule no honest input breaks**: the stand-in takes its loop on one path; untested by the real agent.
- **Declines**: one per place they lead to (same end = one path, whatever composite or status value); the others (note).
- **`failed` and `childFailed`**: one path per place they lead to, the stand-in failing through inputs the real agent reads. One path may serve two rules. A drawn `childFailed` route gets a path where the child's stand-in fails (leaving a required output unwritten), even when no honest input fails the real agent (form-only children: untested). Other states no honest input fails, and agent `timedOut` routes, get no path (untested).
- **Parallel children**: one path where they end differently (each child's end pinned with `route`), one child per outcome kind (an agent `timedOut` routed to `failed`, so the join never takes it as done).
- **An ordered search** among alternatives: one path per alternative, from one fake holding every case (a folder each), chosen by a parameter the real agent also reads.

A code error in any instance (a throw, outputs or events the chart refuses) fails the path, even with the right end.

## Fakes for outside systems

- In `<work>/fixtures/`, with an optional `setup.sh` building what cannot be committed (`git init`, commits). `check.sh` copies `fixtures/` fresh per run, runs `setup.sh` in the copy (`$WORK` set), puts `fixtures/bin/` first on `PATH`, and replaces `$FIXTURES` in the path file by the copy's absolute path (path files hold no absolute path).
- A stand-in reads only its inputs and its folder: it imports a JSON copy of the fake from `scripted/` (`import tracker from "./tracker.json"`), one per variant, chosen by a parameter the real agent gets (the resource path `$FIXTURES/repos/<case>`, keyed on `<case>`). It holds what the real agent reads (full commit messages), derived ids made fixed (fixed dates in `setup.sh`), judgments in a table beside it. One copy per process (stand-ins import nothing from another's folder): keep it small and the fake's source, `setup.sh` writing the fake from it.
- What the real agent changes in a fake, the stand-in writes as an output file (`posted.md`) and returns as variables (`posted`): scripted paths check those, the real path the fake (`fixtures/<path>`).
- A document the prompts name sits at exactly that path; a fake of a linked document states every choice an agent takes from it.
- A fake holds the cases prompts must tell apart and the operations a rule forbids.
- It shows only what the real system shows, in its format (`gh --json` prints compact JSON). The switch making a step fail (a title the tracker rejects) is set up in `setup.sh` or under `$FIXTURES/.server/`, outside the agent's folder, named by no prompt, listed in the stand-in's JSON. An agent finding it anyway: note; the real path takes no branch on it.
- A git host: a bare repository as `origin`, and a script in `fixtures/bin/` for the host's CLI (pull requests, CI), each call appended to `fixtures/host/log.jsonl`.
- Try the fake's scripts in a fresh copy inside the work folder (a `package.json` above decides how `.js` loads) and run each check it offers (CI script, tests) until it passes on its own `main`.

## The real agent (step 5b)

- Write `paths/real-<name>.json` (scripted runs skip `real-*`), its inputs a key of the stand-ins' table. Run it once scripted (`check.sh <work> scripted real-<name>`: only checks of what the real agent does to the fakes, or with answers the stand-ins do not model, may fail), try those checks' strings against the fake's record of a call made by hand in a fresh copy, then `check.sh <work> claude real-<name>`. The previous log stays as `logs/check/<name>.prev.txt`. Rerun after changing code it went through. A run stopped by the CLI's own usage or rate limit fails like any agent (cause only in the job file): rerun later.
- Real paths together pass every agent state changing an outside system, checking the fake's record (`fixtures/tracker/log.jsonl`); with many, one through the main chain, children included, is enough, the others untested (the run lists them: `not run by a real agent here:`).
- Prefer a path through an agent loop, forced by real input the agent reads as a reason (a draft missing a part, a request for a strict review), not a test setting; when every loop guards a rule no honest input breaks, take the main chain, the loops untested. A revise round asks for a change the inputs do not suggest and checks the second draft has it. A loop ends by the person's own way out after the pinned rounds, or the path answers each extra round: the real agent decides when it is done.
- A branch the real agent decides is driven by plainly answered input, pinned in `files`; the other branches run with stand-ins only.
- It checks the end, the route, `files` by what the prompt fixes, and the fakes; no `vars`.
- Then read the agents' files against `MAPPING.md`'s outcomes (a review can end `reported` with wrong content), and what a person is shown, for fake mechanics leaking in.
- In `RESULT.md`: the path, its end, the agent's reason for each loop (quoted from its files, or `outcome.call.outputs`, `outcome.call.events[].text`, `outcome.files` in `.home/<path>/runs/<run>/instances/<instance>/jobs/agent.<State>.<visit>.json`), what the files showed, where it differed from the stand-in; if it took no loop, say so.
