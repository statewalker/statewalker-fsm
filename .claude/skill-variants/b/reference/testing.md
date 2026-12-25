# Testing every path

```json
{ "process": "Talk", "expect": "cancelled",
  "route": ["Chair:sendBack", "Propose", "!Committee", "!Chair:decline"],
  "visits": { "Chair": 1 }, "forms": { "abstract#2": "How long" },
  "answers": [
    { "request": "abstract", "value": { "title": "Rust in space", "abstract": "Flight software.", "minutes": 45 } },
    { "request": "review", "value": { "decision": "sendBack", "question": "How long exactly?" } },
    { "request": "abstract", "decline": "Withdrawn" } ] }
```

`process` is the root, `expect` the event it ends on (engine events count), `params` (optional) start parameters (`{ "repo": "$FIXTURES/repo" }`). Answers play in order, each to the next open request with that ask id; `decline` declines.

## Checks

All optional, checked after the end; the end of `logs/check/<path>.txt` prints `route:`, `visits:`, `children:`, `vars:` to copy from.

- `route`: steps in order, others may come between. `"Committee"`: entered (again after the previous item: a state sending work back to itself counts each time); `"Chair:sendBack"`: Chair active when `sendBack` left it; `"!Committee"`, `"!Chair:decline"`: never; `"root.1/Review:fix"`: in a child.
- `visits`: entries into a state at any depth of the root's chart (`0`: never; a child's: `root.1/Check`). Pin a looping state on every path ending like one where it loops.
- `children`: spawns per process.
- `files`: a root file, `shared/<path>`, `root.1/<path>`, `fixtures/<path>`, containing a text or each of several; `""`: written; `"!draft.md": ""`: never written. A text matches anywhere: anchor a heading on its line (`"!\n# Why"`; `"!# Why"` would match `## Why`); a text starting with `!` must be absent. Check what the outcome promises and the inputs drive, not the stand-in's wording, as the run left the file.
- `forms`: an opened form by ask id (`"abstract#2"`: the second), whose message or pre-filled value contains a text the chart's message does not hold; `"!text"`: opened without it. The `!` goes on the text, never the key.
- `vars`: a root variable at the end, by dotted path, equal as JSON.

**Tell paths apart.** Two paths ending on one event by different ways each need a check the other fails, or `check.sh` prints `AMBIGUOUS`: name the inner state making the difference; paths of one route with other data assert results with `vars` or `files` only they pass; a path whose route is part of a loop path's uses `visits` plus a refused step (`!Manager:sendBack`). Leave out what the end implies. A path reaching a state whose outcome names a file checks that file's required parts; every route into an end checks what the source requires of it.

## Paths to write

- Every end and every loop of `MAPPING.md`; every loop round twice on some path (`visits` ≥ 2 in one instance).
- Each branch of a "done when" with alternatives, by that branch's own mark; a variant the source treats differently shows the difference on one path.
- Data gathered across rounds: a two-round path pins the first round's rows.
- The branch files add theirs; one path may serve two rules when it shows both.

A path fails on any code error in any instance (a trigger or handler that threw, outputs or events the chart does not allow), even if its end matches.

`check.sh` runs each path on a fresh home (`.home/<path>`) and prints `PASS`, `FAIL (…)`, `REFUSED`, `NOT ENDED`, then `AMBIGUOUS` lines; logs in `logs/check/`. NOT ENDED: an answer named a request that never opened (compare with the route), or a trigger never fired. Set `FSM_CLI` when running a copy of the script from elsewhere.
