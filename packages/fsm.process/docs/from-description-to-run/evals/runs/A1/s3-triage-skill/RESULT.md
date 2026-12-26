# RESULT: triage skill → process `Triage`

One process, 22 leaves (9 agent states, 8 forms, 5 decisions or composed files), no code. The scripted runs pass. The real run passes on a copy of the process that adds one setting (see "Real agent").

## Runs

Last scripted check (`logs/check/summary.txt`, also `logs/08-check.txt`):

```
routes: ok (Triage 87 pairs, 43 covering routes)
cases: ok (22 table leaves, 19449 cases, 21 from cases.json)
dataflow: 5 finding(s), advisory     (contested below)
proof: Triage 13/13 ends reached by events the rules send
PASS  conflict-rejected (rejected)
PASS  override-unusual (alreadyImplemented)
PASS  smoke (readyForAgent)
```

Real agent, second attempt (`logs/09-check-claude-real.txt`; `real-run/logs/check/summary-claude-real-brief.txt`): `PASS real-brief (readyForAgent)`, all nine agent states run.

Runs: `validate` 1 directly (every full or static check runs it too); `check.sh` 9: 2 mapping, 2 static, 2 full, 1 dry run, 2 real.

The sequence diagram is `logs/check/sequence.md`, the proof lines `logs/check/proof.md`: every one of the 13 ends is marked proved. **Seven of those proofs do not hold as written** (see Contested), so what is really shown per end is:

| ends | evidence |
| --- | --- |
| `readyForAgent` | smoke run and real run |
| `rejected`, `alreadyImplemented` | scripted runs |
| `unconfigured`, `unmatched`, `shown`, `cancelled`, `checkFailed`, `failed` | static proof on a possible route |
| `readyForHuman`, `needsInfo`, `needsTriage`, `partlyApplied` | each rule has a case; no possible route was run or proved whole |

## Real agent

- Path `paths/real-brief.json`: list what needs attention, pick #42, direct ready-for-agent, verify, grill, settle, brief, apply. Its dry run took the right route and failed only on what a real agent does to the fake tracker, and on #43, then missing from the stand-in.
- **Attempt 1 stopped in `Grill`** (`logs/07-check-claude-real.txt`). `check.sh` ended it, not the process: its "waits on nothing" test does not know the job status `started`, so an agent silent for 6 seconds is taken for a stalled run.
- That attempt showed one real defect: the listing held #45 and #49, whose reporters have not replied, and no rule could notice. `Discover` now returns the dates of the last notes and the last reply, and its table compares them. Attempt 2 lists only #44.
- **Attempt 2 passed** from `real-run/`, a copy of the process whose only difference is `"timeout": "30m"` on the nine agent states, which switches that test off (`real-run/logs/diff-from-delivered.txt`). The delivered chart itself has not completed a real run.
- What the files showed: the bug was reproduced in a scratch copy with the code path; one round of questions, then `shaped`; seven decisions, each in the brief; `GLOSSARY.md` changed in the checkout by one line; one comment on #42, starting with the disclaimer; labels `type: bug` and `agent-ready` added, `triage` removed; nothing closed, no other item touched.
- Differences from the stand-in: no agent was sent back by its table (the stand-in's `Gather` is, once). `Grill` recorded a decision the maintainer had not given (punctuation stays significant), marked as following from ADR 1.
- Not exercised by a real agent: a pull request, a wontfix (closing, the knowledge-base file), needs-info notes, a direct move.

## Assumptions

| the source says | chosen | why |
| --- | --- | --- |
| "Interpret the request and act"; a request that fits nothing, or an item that does not exist | the end `unmatched` | nothing to act on |
| the mapping is missing: "tell the user to run" the setup | the end `unconfigured`, with `notice.md` | the source asks for the setup first |
| "Wait for direction", then verify | a direction to a wontfix or needs-triage is applied at once, without verification; the others are verified, then the maintainer decides again | verification prepares a brief or a grilling; "already implemented" jumps to step 5 |
| "Grill (if needed)" | the maintainer decides, with the verification in hand | the source names nobody; the maintainer directs every step |
| "flag transitions that look unusual" | usual: out of needs-triage; out of needs-info once the reporter replied; an unlabeled item to needs-triage, or anywhere at the end of a full session; no change of state. All others are flagged | the source's own list of transitions |
| "trust them" against "flag … and ask" | the flag first, then the trust | asking costs one answer; the source says "before proceeding" |
| the flagged move is refused | a session goes back to the direction, a direct move is cancelled | a session has a choice to go back to |
| `needs-info` "returns to `needs-triage` once the reporter replies" | the run ends on `needsInfo`; a new run takes the reply up | the source finds such items through its listing |
| direct move to `wontfix` without a reason | rejected, shown in the confirmation; "already exists" in the request gives already implemented | the comment depends on the reason |
| `needs-triage`: "optional comment if there's partial progress" | a comment when the claim was verified in this session | that is the progress worth keeping |
| one listing, one pick | one item per run | "Let the maintainer pick" |
| no limit for malformed agent work | three calls, two for `Apply`, then `checkFailed` or `partlyApplied` | agent loops must be bounded |
| forms declined | no brief; grilling stopped; listing only; otherwise `cancelled` | the tracker is left as it was |

Assumed roles: none beyond the source's. No owner was asked: the source's purpose decided each point.

## Outside resources and their fakes

| resource | parameter | fake |
| --- | --- | --- |
| issue tracker (`gh -R`) | `repo` | `fixtures/bin/gh`, `fixtures/.server/`: seven issues, two pull requests; no `--jq` |
| project code, glossary, ADRs, `.out-of-scope/` | `checkout` | `fixtures/repos/notes/`, not a git repository |
| issue-tracker config | `trackerConfig`, `prsInScope`, `labels` | `fixtures/docs/issue-tracker.md` |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md (not given with the source) | `briefGuide`, `outOfScopeGuide` | `fixtures/docs/`, written from what the source says of them; the brief's structure is my own |

`Apply`'s stand-in has a tracker that refuses labels (`repo` ending in `/locked`). The skills "grilling" and "domain-modeling" are named in `Grill`'s prompt, with a way to work without them.

## Departures and narrowings

- No table departure: every rule of the source is in a table or a prompt.
- Tracker: only one reached through `gh`.
- `Grill` changes the glossary and ADRs in the checkout during the run, as the source asks, so a later `cancelled` leaves those edits.
- Paths: `smoke.json` is my own version, and two scripted paths were added against the skill's "write no path files by hand", since the generated route and most proofs were impossible.

## Contested findings

- **`FLOW UNSET` ×5** (`Direct`, `Verify`, `Grill`). All follow a route where a direct move is flagged and sent back to `Direct`. `ConfirmUnusual`'s rule for `reconsidered` requires `mode == "session"`, and in a session `Gather` and `Recommend` have always run. A direct move takes `cancelled`.
- **The generated smoke route and seven proofs** (every end past `Apply`) go `Interpret:specific` → `CheckRoles:override`. `specific` sets the session mode, `override` needs the other one: no run can take it.
- **`unproved`: 53 of 87 pairs** no path takes: expected, as the skill asks for one run.
