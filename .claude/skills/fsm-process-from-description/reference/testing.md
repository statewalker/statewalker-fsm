# Testing every path

One file per path, in `<work>/paths/<path>.json`: what to answer, and what the run must show.

```json
{ "process": "Purchase", "expect": "ordered",
  "route": ["Manager:sendBack", "Request", "Route:large", "Finance", "Order"],
  "visits": { "Manager": 2 },
  "params": { "repo": "$FIXTURES/repo", "ackWindowMs": 1000 },
  "answers": [
    { "request": "details", "value": { "item": "Laptop", "reason": "Old one broke", "amount": 1400 } },
    { "request": "decide", "value": { "decision": "sendBack", "question": "Which model?" } },
    { "request": "details", "value": { "item": "Laptop X1", "reason": "Old one broke", "amount": 1400 } },
    { "request": "decide", "value": { "decision": "approve" } },
    { "request": "finance", "value": { "decision": "approve" } } ] }
```

- `process` is the root; `expect` the event the root ends on (engine events count: `failed`, `childFailed`); `params` (optional) the start parameters.
- `request` is the ask id for the root instance, or `<instance>/<State>/<ask id>` for a child (children are `root.1`, `root.2`… in spawn order; a child of a child `root.1.1`). Answers are played in order, each to the next open request it names; `{ "request": "details", "decline": "Not needed" }` declines.
- **What the run must show** (all optional, checked after the end):
  - `route`: steps in order, others may come between. `"Finance"`: the root entered Finance (again after the previous step: a state that sends work back to itself counts each time); `"Manager:sendBack"`: Manager was active when `sendBack` left it; `"!Finance"`: never entered; `"root.1/Review:fix"`, `"!root.2/Review:fix"`: the same inside a child instance (children are numbered in spawn order; each instance keeps its own order).
  - `visits`: how many times the root entered a state (`{ "Manager": 3 }`).
  - `children`: how many children of each process the run spawned (`{ "Section": 3 }`, `{ "SpecReview": 0 }`).
  - `files`: a root file, or `shared/<path>`, containing a text (`{ "report.md": "## Standards" }`).
  - `vars`: a root variable at the end, by a dotted path, equal as JSON (`{ "action.kind": "rejectBug" }`): the way to tell apart paths that go the same way with different results.
- **Tell paths apart.** Two paths that end on the same event and go different ways each need checks the other path fails: `check.sh` prints `AMBIGUOUS` otherwise. Name the inner state that makes the path different (`Grill`, `AskConflict`), not only its composite. Paths that go the same way with other data assert their result with `vars` or `files`. What each run did is printed at the end of `logs/check/<path>.txt` (`route:`, `visits:`, `children:`, `vars:`): copy from it.
- **Paths to write:** every end and every loop of `MAPPING.md`; a loop repeated with unchanged data (the same question twice, an unchanged resubmission); one decline per form; for parallel work, one child per outcome kind; for waits, a short window through `params`; for `failed` and `childFailed`, one path per place they lead to (not per state that can fail).
- **Failures:** a path makes a stand-in throw through the inputs the real agent also reads (code.md, Agent states).
- **Fakes for outside systems.** A repository, a tracker, a folder of files go in `<work>/fixtures/`, with an optional `fixtures/setup.sh` that builds what cannot be committed as is (`git init` and commits). `check.sh` copies `fixtures/` fresh for every run, runs `setup.sh` in the copy, and replaces `$FIXTURES` anywhere in the path file by the copy's absolute path: a path file never holds an absolute path, and a run (a real agent writing to the tracker) never changes `fixtures/`. A stand-in cannot read files outside the run: it reads what it needs from its inputs, or imports a JSON copy of the fake kept in `scripted/` (`import tracker from "./tracker.json"`). Stand-ins are bundled with the process (the scripted agent plays it on any host), so keep that copy small, and make it the fake's source: `fixtures/setup.sh` writes the fake from the same JSON, so the two cannot drift (`setup.sh` runs in the fresh copy, with `$WORK` set to the work folder).
- **A rule no honest input breaks** (every comment starts with the disclaimer): the real agent may never take the loop; the stand-in takes it on one path, and `RESULT.md` says so.

## Running

```sh
<skill>/scripts/check.sh <work>                 # every path, scripted stand-ins
<skill>/scripts/check.sh <work> claude <path>   # one path (or several), with the real CLI agent
```

`check.sh` validates, builds, then runs each path on a fresh home (`<work>/.home/<path>`) and prints `PASS`, `FAIL (…)` with the check that failed, or `NOT ENDED`; after all paths, any `AMBIGUOUS` lines. Outputs: `<work>/logs/check/<path>.txt` and `summary.txt`. Set `FSM_CLI` to the CLI's path when running a copy of the script from elsewhere.

- A path that does not pass: `$FSM inspect <run> --home <work>/.home/<path> --history` (the run id is in the output) shows each step, the failed check (`outputs`, `events`, `child`) and its message.
- **NOT ENDED**: an answer named a request that never opened (the run went another way: compare with the route), or a trigger never returned an event. With a real agent, it usually means the agent decided otherwise than the stand-in, and the answers no longer fit.

## The real agent (step 5b)

Run one path through the agent states with `check.sh <work> claude <path>`, the outside resources as fakes. Prefer a path through an agent loop (review and fix), forced by real input a real agent also reads as a reason (a draft missing a required part, a requester asking for a strict review), never by a test setting. Then read the files the agents wrote against the outcomes in `MAPPING.md`: an end is not enough (a review can end `reported` with the wrong content). Build the fakes with the cases the prompts must tell apart (a spec file inside `docs/` when one prompt reads standards and another the spec). Record in `RESULT.md` the path, its end, what the files showed, and where the real agent went another way than the stand-in.
