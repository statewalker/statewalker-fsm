# Testing every path

One file per path, in `<work>/paths/<path>.json`: what to answer, and what the run must show.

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

- `process` is the root; `expect` the event the root ends on (engine events count: `failed`, `childFailed`); `params` (optional) the start parameters.
- `request` is the ask id for the root instance, or `<instance>/<State>/<ask id>` for a child (children are `root.1`, `root.2`… in spawn order; a child of a child `root.1.1`). A question an agent asks through the engine's `ask` tool is `agent-ask-1`, `agent-ask-2`… in order, its `value` the fields the stand-in's ask names. Answers are played in order, each to the next open request it names; `{ "request": "abstract", "decline": "Withdrawn" }` declines.

## What the run must show

All optional, checked after the end. The end of `logs/check/<path>.txt` prints what each run did (`route:`, `visits:`, `children:`, `vars:`): copy from it.

- `route`: steps in order, others may come between. `"Committee"`: the root entered Committee (again after the previous step: a state sending work back to itself counts each time); `"Chair:sendBack"`: Chair was active when `sendBack` left it; `"!Committee"`: never entered; `"!Chair:decline"`: Chair never sent `decline`; `"root.1/Review:fix"`: the same inside a child instance, which keeps its own order.
- `visits`: how often the root instance entered a state at any depth of its own chart (`{ "Chair": 3 }`; `0`: never); a child's states count only under the child (`{ "root.1/Check": 2 }`). Pin a looping state on every path ending like a path where it loops.
- `children`: how many children of each process the run spawned (`{ "Section": 3 }`).
- `files`: a root file, `shared/<path>`, `<instance>/<path>` (a child's: `root.1/verdict.md`, ids as in `logs/check/<name>.trace.json`), or `fixtures/<path>` (the run's copy of the fakes: what an agent did to the repository or tracker; check a text the run adds, not one the fake already holds), containing a text or each of several (`{ "report.md": ["## Standards", "## Spec"] }`). `"report.md": ""`: written; `"!draft.md": ""`: never written (a `!` key takes no text). A text matches anywhere: anchor a heading on its line (`"!\n# Why"`, which also matches the first line; `"!# Why"` matches `## Why`). A text starting with `!` must be absent (`"fixtures/tracker/log.jsonl": ["\"op\":\"create\"", "!\"issue\":1"]`), which is how a real path checks each operation the source forbids. Check an agent's file for what its outcome promises and its inputs drive (after a send-back, the fact the reason asked for), not the stand-in's wording, as the run left it: a version a later visit rewrote, through what a later state kept or a form showed.
- `forms`: a form that opened, by ask id (`"abstract"`: the first; `"abstract#2"`: the second; `"root.1/ask"` in a child), whose message or pre-filled value contains a text (or several): what a person was shown (the reason sent back, the earlier answer). Name text neither the pre-filled value nor the chart's message holds; `"!text"` checks the form opened without it (a note cleared). The `!` goes on the text, never on the key (`"decide#2": "!reason"`).
- `vars`: a root variable at the end, by a dotted path, equal as JSON (`{ "action.kind": "rejectBug" }`): the way to tell apart paths that go the same way with different results.

**Tell paths apart.** Two paths ending on the same event by different ways each need checks the other fails, or `check.sh` prints `AMBIGUOUS`. Name the inner state that makes the difference (`Grill`, `AskConflict`), not only its composite. Paths going the same way with other data assert their result with `vars` or `files` only that path passes (an empty note every same-end path holds tells nothing apart). A path whose route is part of a loop path's (one round where the other has two) is told apart by `visits` plus a refused step (`!Manager:sendBack`). Pin what only this path does; leave out what the end implies (`!Aggregate` on a path ending `childFailed`). A path reaching a state whose outcome names a file checks that file's required parts, and every route into an end checks what the source requires of that end.

## Paths to write

Each path carries the checks that show which way it went.
- Every end and every loop of `MAPPING.md`.
- Each branch of a "done when" with alternatives (a label or a comment), on a path checking that branch's own mark, not text another step always writes. A variant the source treats differently (a pull request among issues) gets checks showing the difference on one path at least.
- **Data gathered across rounds** (rows added each pass): a path of two passes pins the first pass's rows at the end.
- **Loops a person drives**: one path repeating a whole round exactly (every answer of it the same again, the send-back and its question included: an unchanged resubmission), which may also reach the loop's bound; for an asked-until-given loop, the same unusable answer twice, then a usable one.
- **Agent checks**: per check, one path where the stand-in gets it wrong once (checks of different states may share it, `visits` pinning each loop), keyed by its input (code.md, "Stand-in"; with no honest input to key on, the check is listed untested in `RESULT.md`); a check only a later visit can fail (a revision after a person sent the work back) gets its own, and a person's revision feedback a path that revises, then fails the check once. Checks that fail at once rather than sending back share one failing path per end they lead to, the others listed in `RESULT.md`. Every loop with no person in it gets a path whose check fails once and one reaching its bound, pinned with `visits`, even when it ends like another path. With more than three agent checks, write wrong-once paths (three at most) first for checks a later step or an outside effect depends on, and list the rest in `RESULT.md`.
- **A rule no honest input breaks** (every comment starts with the disclaimer): the stand-in takes its loop on one path, and `RESULT.md` lists it untested by the real agent, which may never take it.
- **Declines**: one per place declines lead to; forms whose declines reach the same end with the same variables set (whatever composite they leave) share one path, and each other form's decline is listed in `RESULT.md`.
- **`failed` and `childFailed`**: one path per place they lead to, not per state that can fail, the stand-in failing through inputs the real agent also reads (code.md, "Stand-in"). One path may serve two of these rules when it shows both (a child's check failing to its bound is also the `childFailed` path). A drawn `childFailed` route gets a path where the child's stand-in fails (a child with forms and code only cannot fail honestly: list the route untested in `RESULT.md`) for one fixture case (leaving a required output unwritten), even when no honest input makes the real agent fail. Any other state no honest input makes fail (pinning a commit of a readable repository) gets no `failed` path: list it in `RESULT.md`. An agent state's `timedOut` route needs no path; list it untested.
- **Parallel children**: one path where they end differently, one child per outcome kind (a child's agent `timedOut` routed to `failed`, so the join never reads a timed-out child as done).
- **An ordered search** among the source's alternatives (the issue, then a file under `docs/`): one path per alternative found, from one fake holding every case (a folder per case) chosen by a start parameter the real agent also reads.
- **Waits**: a short window through `params`.

A path fails when any instance failed on a code error (a trigger or handler that threw, outputs or events the chart does not allow), even if the path's end matches: a broken trigger in a child would otherwise look like `childFailed`.

## Fakes for outside systems

- A repository, a tracker, a folder of files, a linked document a step works from (`fixtures/docs/brief.md`, passed as a path parameter) go in `<work>/fixtures/`, with an optional `fixtures/setup.sh` building what cannot be committed as is (`git init` and commits). `check.sh` copies `fixtures/` fresh for every run, runs `setup.sh` in the copy (`$WORK` set to the work folder), and replaces `$FIXTURES` in the path file by the copy's absolute path: path files hold no absolute path, and runs leave `fixtures/` unchanged.
- A stand-in reads only its inputs and its own folder: it imports a JSON copy of the fake kept in `scripted/` (`import tracker from "./tracker.json"`), one per variant, chosen by a parameter the real agent also gets (when the resource itself is the variant, the parameter is its path `$FIXTURES/repos/<case>` and the stand-in keys on `<case>`). The JSON holds what the real agent reads in the fake (full commit messages, not only the subjects its inputs list), the stand-in's judgments in a table keyed by the fake's ids beside it. Stand-ins are bundled with their process (one copy per process, importing nothing from another's folder): keep the copy small and make it the fake's source, `setup.sh` writing the fake from the same JSON.
- What the real agent changes in a fake (a comment posted, a label added), the stand-in writes as an output file describing it (`posted.md`) and returns as variables (`posted`): scripted paths check those, the real path the fake itself (`fixtures/<path>`).
- A document the prompts name sits in the fake at exactly the path they name. A fake of a document the source links but does not give states every choice an agent takes from it, or real runs differ.
- A fake holds the cases the prompts must tell apart and the operations a rule forbids (a close command), so the check of that rule can fail.
- A fake shows only what the real system shows. The switch that makes a step fail (a publisher not trusted, a title the tracker rejects) is a case of the fake set up in `setup.sh` or under `$FIXTURES/.server/`, outside the agent's folder, read by the fake's scripts and named by no prompt, and listed in the stand-in's JSON, so stand-in and real path key on the same input. An agent that finds it anyway is noted in `RESULT.md`, and the real path takes no branch depending on it.
- A git host is cheap to fake: `fixtures/setup.sh` makes a bare repository the work repository pushes to as `origin`, and one small script in `fixtures/bin/` (first on the run's `PATH`) stands in for the host's command line (pull requests, CI status), each call appended to `fixtures/host/log.jsonl`.
- Try a fake's scripts in a fresh copy inside the work folder (a `package.json` above it decides how `.js` files load), and run every check it offers (its CI script, its tests) once, fixing the fake until they pass on its own `main`: an agent meeting a broken fake goes another way each run.

## Running

`check.sh` runs each path on a fresh home (`<work>/.home/<path>`), printing `PASS`, `FAIL (…)` with the failed check (`outputs`, `events`, `child`), `REFUSED` (an answer the form's schema refuses), or `NOT ENDED`; then any `AMBIGUOUS` lines. Outputs: `<work>/logs/check/<path>.txt` and `summary.txt` (`summary-<agent>.txt` with an agent). Set `FSM_CLI` to the CLI's path when running a copy of the script from elsewhere.

**NOT ENDED**: an answer named a request that never opened (the run went another way: compare with the route), or a trigger never returned an event. With a real agent it usually means the agent decided otherwise than the stand-in, and the answers no longer fit.

## The real agent (step 5b)

- Write the path as `paths/real-<name>.json` (a scripted run skips `real-*` files), run it once with the stand-ins (`check.sh <work> scripted real-<name>`: the answers and the run must go through, and only checks of what the real agent does to the fakes may fail), try each of those checks' strings against the fake's record of a call made by hand in a fresh copy, then run it with `check.sh <work> claude real-<name>`, allowing about five minutes per agent state it visits (`CHECK_LIMIT`); the previous log stays as `logs/check/<name>.prev.txt`. Rerun it after changing code it went through. A real agent stopped by the CLI's own limit (usage, rate) fails like any agent, its cause only in the job file: rerun later.
- The real paths together pass through every agent state that changes an outside system and check the fake's own record of it (`fixtures/tracker/log.jsonl`). With many such states (git, CI, publish), one real path through the main chain is enough, a spawned child's chain included (to reach the child's own loop, ask for a change that spawns it again); list the others in `RESULT.md`. `check.sh <work> claude …` ends with `not run by a real agent here:` and the agent states its paths missed.
- Prefer a path through an agent loop (review and fix), forced by real input the agent also reads as a reason (a draft missing a required part, a requester asking for a strict review), not a test setting. A revise round asks for a change the inputs do not suggest (merge two named tickets) and checks the second draft has it. A loop ends by the person's own way out (approve, `enough`) after the rounds the path pins, or the path carries an answer for each extra round the agent may ask for: the real agent decides when it is done.
- A branch the real agent decides (a priority choosing who confirms) is driven by input whose answer is plain, the classification pinned in `files`; `RESULT.md` says the other branches run with the stand-in only.
- Its checks are what a real agent meets: the end, the route, `files` by what the prompt fixes (a heading, a verdict line), and what the agent did to the fakes (`fixtures/<path>`); no `vars` holding the stand-in's values.
- Then read the agents' files against the outcomes in `MAPPING.md` (a review can end `reported` with the wrong content), and what a person is shown for the fake's mechanics leaking in (a spec file inside `docs/` when one prompt reads standards and another the spec).
- Record in `RESULT.md` the path, its end, the real agent's reason for each loop it drove (quoted from its files, or from `outcome.call.outputs` for variables, `outcome.call.events[].text` and `outcome.files` for a file-only agent, in `.home/<path>/runs/<run>/instances/<instance>/jobs/agent.<State>.<visit>.json`), what the files showed, and where it went another way than the stand-in. When it took no loop (it accepted the first draft), say so: the stand-in's paths test the loop.
