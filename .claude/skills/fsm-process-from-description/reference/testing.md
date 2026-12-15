# Testing every path

One file per path, in `<work>/paths/<path>.json`: what to answer, and what the run must show.

```json
{ "process": "Talk", "expect": "scheduled",
  "route": ["Chair:sendBack", "Propose", "Length:long", "Committee", "Schedule", "!Chair:decline"],
  "visits": { "Chair": 2 },
  "forms": { "abstract#2": "How long" },
  "params": { "repo": "$FIXTURES/repo", "ackWindowMs": 1000 },
  "answers": [
    { "request": "abstract", "value": { "title": "Rust in space", "abstract": "Flight software.", "minutes": 45 } },
    { "request": "review", "value": { "decision": "sendBack", "question": "How long exactly?" } },
    { "request": "abstract", "value": { "title": "Rust in space", "abstract": "Flight software.", "minutes": 40 } },
    { "request": "review", "value": { "decision": "accept" } },
    { "request": "committee", "value": { "decision": "accept" } } ] }
```

- `process` is the root; `expect` the event the root ends on (engine events count: `failed`, `childFailed`); `params` (optional) the start parameters.
- `request` is the ask id for the root instance, or `<instance>/<State>/<ask id>` for a child (children are `root.1`, `root.2`… in spawn order; a child of a child `root.1.1`). Answers are played in order, each to the next open request it names; `{ "request": "abstract", "decline": "Withdrawn" }` declines.
- **What the run must show** (all optional, checked after the end):
  - `route`: steps in order, others may come between. `"Committee"`: the root entered Committee (again after the previous step: a state that sends work back to itself counts each time); `"Chair:sendBack"`: Chair was active when `sendBack` left it; `"!Committee"`: never entered; `"!Chair:decline"`: Chair never sent `decline`; `"root.1/Review:fix"`, `"!root.2/Review:fix"`: the same inside a child instance (children are numbered in spawn order; each instance keeps its own order).
  - `visits` (pin a looping state on every path that ends like a path where it loops; `0` for a state the path never enters): how many times the root entered a state at any depth, by its key (`{ "Chair": 3 }`), or a child did (`{ "root.1/Check": 2 }`).
  - `children`: how many children of each process the run spawned (`{ "Section": 3 }`, `{ "SpecReview": 0 }`).
  - `files`: a root file, `shared/<path>`, or `fixtures/<path>` (the run's copy of the fakes, after the run: what an agent did to the repository or tracker), containing a text (`{ "report.md": "## Standards" }`); `"report.md": ""`: written; `"!draft.md": ""`: never written. For an agent's file, check what its outcome promises and what its inputs drive (after a send-back, the fact the reason asked for), not the stand-in's wording.
  - `forms`: a form that opened, by ask id (`"abstract"`: the first; `"abstract#2"`: the second; `"root.1/ask"` in a child), whose message or pre-filled value contains a text: the way to check what a person was shown (the reason sent back, the earlier answer).
  - `vars`: a root variable at the end, by a dotted path, equal as JSON (`{ "action.kind": "rejectBug" }`): the way to tell apart paths that go the same way with different results.
- **Tell paths apart.** Two paths that end on the same event and go different ways each need checks the other path fails: `check.sh` prints `AMBIGUOUS` otherwise. A `NOTE` line marks a `forms` or `vars` check every path with the same end passes: fine for the end's result, but it does not tell the path apart. A reject and a decline that take one route are told apart by a variable each trigger assigns (`reviewAnswer: "declined"`). Name the inner state that makes the path different (`Grill`, `AskConflict`), not only its composite. Paths that go the same way with other data assert their result with `vars` or `files`. Leave out steps the end already implies (`!Aggregate` on a path that ends `childFailed`); pin what only this path does. A path that reaches a state whose outcome names a file checks that file's required parts with `files`, and every route into an end checks what the source requires of that end.  What each run did is printed at the end of `logs/check/<path>.txt` (`route:`, `visits:`, `children:`, `vars:`): copy from it.
- **Paths to write:** every end and every loop of `MAPPING.md`; a loop repeated with unchanged data (the same question twice, an unchanged resubmission; one path may also reach the loop's bound); one decline per form; for parallel work, one child per outcome kind; for waits, a short window through `params`; for `failed` and `childFailed`, one path per place they lead to (not per state that can fail). An agent state's `timedOut` route needs no path; list it in `RESULT.md` as untested.
- A path fails when any instance failed on a code error (a trigger or handler that threw, outputs or events the chart does not allow), even if the path's end matches: a broken trigger in a child would otherwise look like `childFailed`.
- **Failures:** a path makes a stand-in throw through the inputs the real agent also reads (code.md, Agent states). A state no honest input makes fail (pinning a commit of a readable repository) gets no failure path: list it in `RESULT.md`.
- **Fakes for outside systems.** A repository, a tracker, a folder of files go in `<work>/fixtures/`, with an optional `fixtures/setup.sh` that builds what cannot be committed as is (`git init` and commits). `check.sh` copies `fixtures/` fresh for every run, runs `setup.sh` in the copy, and replaces `$FIXTURES` anywhere in the path file by the copy's absolute path: a path file never holds an absolute path, and a run (a real agent writing to the tracker) never changes `fixtures/`. A stand-in cannot read files outside the run: it reads what it needs from its inputs, or imports a JSON copy of the fake kept in `scripted/` (`import tracker from "./tracker.json"`), one JSON per variant of the fake, chosen by a parameter the real agent also gets, never by the spelling of a path; its judgments go in a table keyed by the fake's ids beside it. Stand-ins are bundled with the process (the scripted agent plays it on any host), so keep that copy small (one per process that needs it: a process imports nothing from another's folder), and make it the fake's source: `fixtures/setup.sh` writes the fake from the same JSON, so the two cannot drift (`setup.sh` runs in the fresh copy, with `$WORK` set to the work folder).
- **A rule no honest input breaks** (every comment starts with the disclaimer): the real agent may never take the loop; the stand-in takes it on one path, and `RESULT.md` says so.

## Running

```sh
<skill>/scripts/check.sh <work>                 # every path, scripted stand-ins
<skill>/scripts/check.sh <work> claude <path>   # one path (or several), with the real CLI agent
```

`check.sh` validates, builds, then runs each path on a fresh home (`<work>/.home/<path>`) and prints `PASS`, `FAIL (…)` with the check that failed, or `NOT ENDED`; after all paths, any `AMBIGUOUS` lines. Outputs: `<work>/logs/check/<path>.txt` and `summary.txt` (`summary-<agent>.txt` for a run with an agent). Set `FSM_CLI` to the CLI's path when running a copy of the script from elsewhere.

- A path that does not pass: `$FSM inspect <run> --home <work>/.home/<path> --history` (the run id is in the output) shows each step, the failed check (`outputs`, `events`, `child`) and its message.
- **NOT ENDED**: an answer named a request that never opened (the run went another way: compare with the route), or a trigger never returned an event. With a real agent, it usually means the agent decided otherwise than the stand-in, and the answers no longer fit.

## The real agent (step 5b)

Write the path as `paths/real-<name>.json` (a full scripted run skips `real-*` files) and run it with `check.sh <work> claude real-<name>`, the outside resources as fakes. Its checks are the ones a real agent meets: the end, the route, `files` by format, and what the agent did to the fakes (`fixtures/<path>`: a stand-in cannot reach them); never `vars` holding the stand-in's values. A loop through a real agent ends by the person's own way out (approve, `enough`) after the rounds the path pins, or the path carries an answer for each extra round the agent may ask for: the real agent decides when it is done, not the stand-in's rule. Prefer a path through an agent loop (review and fix), forced by real input a real agent also reads as a reason (a draft missing a required part, a requester asking for a strict review), never by a test setting. Check its `files` by what the prompt fixes (a heading, a verdict line), never by the stand-in's wording. Then read the files the agents wrote against the outcomes in `MAPPING.md`: an end is not enough (a review can end `reported` with the wrong content). Build the fakes with the cases the prompts must tell apart (a spec file inside `docs/` when one prompt reads standards and another the spec). Before it, run every check a fake offers (its CI script, its tests) once on a fresh copy and fix the fake until they pass on its own `main`: an agent meeting a broken fake goes another way each run. Run the real path again after changing code it went through. Record in `RESULT.md` the path, its end, the real agent's reason for each loop it took (quoted from `.home/<path>/runs/<run>/instances/<instance>/jobs/agent.<State>.<visit>.json`, which keeps the agent's whole result; `inspect --history` cuts it short), what the files showed, and where the real agent went another way than the stand-in.
